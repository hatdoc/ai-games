// Trap Card Baseball rules engine: teams, pitches, swings, ball flight, fielding, the 50 trap cards and the CPU.
// Plain state in, state out (no DOM): the host runs it for both players, and the checks run it headless.
// World: home plate at the origin, center field toward -z, first base toward +x, y up, metres.
// Zone units: x in [-1, 1] spans the plate (±ZW m), y in [-1, 1] spans knees..letters (ZB..ZT m).
(() => {
'use strict';
const ZW = 0.22, ZB = 0.5, ZT = 1.05, ZH = (ZT - ZB) / 2, ZC = (ZT + ZB) / 2, BALL = 0.037, BASE = 27.43, WALL = 3.2;
const BASES = [[0, 0], [19.4, -19.4], [0, -38.8], [-19.4, -19.4]]; // home, 1B, 2B, 3B as [x, z]
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const gauss = (r) => (r() + r() + r() - 1.5) / 0.5; // ~N(0, 1)
const mul = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ---------- teams (all fictional) ----------
const TEAMS = [
  { en: 'Harbor Hawks', ko: '하버 호크스', ab: 'HAW', c1: '#1c5bd6', c2: '#ffd43b' },
  { en: 'Neon Tigers', ko: '네온 타이거즈', ab: 'NEO', c1: '#ff7a1a', c2: '#1a1a1a' },
  { en: 'Iron Bears', ko: '아이언 베어스', ab: 'IRN', c1: '#4a515c', c2: '#e03131' },
  { en: 'Sky Dolphins', ko: '스카이 돌핀스', ab: 'SKY', c1: '#0fa3b8', c2: '#ffffff' },
  { en: 'Ember Foxes', ko: '엠버 폭스', ab: 'EMB', c1: '#c3182a', c2: '#ffffff' },
  { en: 'Royal Owls', ko: '로열 아울스', ab: 'ROY', c1: '#5f3dc4', c2: '#fcc419' },
];
const FIRST = ['M', 'L', 'D', 'K', 'J', 'R', 'S', 'T', 'H', 'E', 'A', 'N', 'O', 'Y', 'B', 'C', 'G', 'P'];
const LAST = ['Park', 'Cruz', 'Kim', 'Silva', 'Tanaka', 'Ortiz', 'Lee', 'Moreno', 'Choi', 'Reyes', 'Kang', 'Walker', 'Han', 'Rivera', 'Yoon', 'Bennett', 'Jang', 'Ramos', 'Oh', 'Fuller', 'Shin', 'Vega', 'Lim', 'Hayes', 'Baek', 'Soto', 'Ito', 'Nakamura', 'Jeon', 'Price'];
const ROSTERS = TEAMS.map((_, ti) => {
  const r = mul(ti * 7919 + 17), used = new Set(), nos = new Set();
  const nm = () => { for (;;) { const n = `${FIRST[r() * FIRST.length | 0]}. ${LAST[r() * LAST.length | 0]}`; if (!used.has(n)) { used.add(n); return n; } } };
  const no = () => { for (;;) { const n = 1 + (r() * 79 | 0); if (!nos.has(n)) { nos.add(n); return n; } } };
  const shape = [[4, 8], [5, 8], [8, 7], [10, 5], [8, 6], [6, 6], [5, 6], [4, 5], [3, 5]]; // [power, contact] by lineup spot
  return {
    bat: shape.map(([p, c]) => ({ n: nm(), no: no(), pow: clamp(p + (r() * 3 | 0) - 1, 1, 10), con: clamp(c + (r() * 3 | 0) - 1, 1, 10) })),
    pit: { n: nm(), no: no(), velo: 147 + (r() * 8 | 0) },
  };
});

// ---------- pitches ----------
// bx/by: total break in zone units (+x = toward first base), arc: extra rise-and-fall in metres
const PITCHES = {
  FB: { v: 0, bx: -0.18, by: 0.15, arc: 0.12, en: 'Fastball', ko: '포심' },
  SL: { v: -13, bx: 1.0, by: -0.3, arc: 0.22, en: 'Slider', ko: '슬라이더' },
  CB: { v: -24, bx: 0.45, by: -1.3, arc: 0.5, en: 'Curveball', ko: '커브' },
  CH: { v: -16, bx: -0.55, by: -0.65, arc: 0.28, en: 'Changeup', ko: '체인지업' },
  SP: { v: -9, bx: 0, by: -1.05, arc: 0.22, en: 'Splitter', ko: '스플리터' },
};
const DIFF = {
  rookie: { slow: 2.15, q: 0.56, loc: 0.6, t: 0.078, chase: 0.24, card: 0.55, pci: 1.25, win: 1.3 },
  pro: { slow: 1.8, q: 0.72, loc: 0.42, t: 0.06, chase: 0.16, card: 0.7, pci: 1, win: 1 },
  ace: { slow: 1.55, q: 0.84, loc: 0.3, t: 0.048, chase: 0.12, card: 0.85, pci: 1, win: 1 },
};
const RELEASE = [-0.55, 1.85, -17.0];

// ---------- state helpers ----------
const batSide = (g) => g.half, fldSide = (g) => 1 - g.half;
const has = (g, k) => !!g.fx[k];
const setFx = (g, k, by, scope) => { g.fx[k] = { by, scope }; };
const clearFx = (g, scope) => { for (const k in g.fx) if (g.fx[k].scope === scope) delete g.fx[k]; };
const runners = (g) => g.bases[0] + g.bases[1] + g.bases[2];
const batter = (g) => { const b = batSide(g), p = ROSTERS[g.teams[b]].bat[g.ord[b]]; return has(g, 'pinch') ? { ...p, pow: 10, con: 10 } : p; };
const pitcher = (g) => ROSTERS[g.teams[fldSide(g)]].pit;
const snap = (g) => { const { prev, ...r } = g; return JSON.parse(JSON.stringify(r)); };

function newGame(o) {
  return {
    teams: [o.away, o.home], names: o.names || ['', ''], innings: o.innings || 3, diff: o.diff || 'pro',
    inn: 1, half: 0, outs: 0, balls: 0, strikes: 0, bases: [0, 0, 0], score: [0, 0], line: [[0], []], hits: [0, 0],
    ord: [0, 0], pc: [0, 0], stam: [100, 100], hands: o.hands || [deal(Math.random), deal(Math.random)], used: [0, 0], fx: {},
    scout: [0, 0], halfRuns: 0, over: 0, winner: -1, last: null, prev: null, ev: 0, log: [],
  };
}
function addRuns(g, n) {
  if (!n) return;
  const b = batSide(g); g.score[b] += n; g.line[b][g.inn - 1] = (g.line[b][g.inn - 1] || 0) + n; g.halfRuns += n;
  if (g.half === 1 && g.inn >= g.innings && g.score[1] > g.score[0]) { g.over = 1; g.winner = 1; } // walk-off
}
// every runner moves up n bases (batter not included); returns runs scored
function advanceAll(g, n) {
  let runs = 0; const nb = [0, 0, 0];
  for (let i = 2; i >= 0; i--) if (g.bases[i]) { const to = i + n; if (to >= 3) runs++; else nb[to] = 1; }
  g.bases = nb; return runs;
}
// a walk: only forced runners move
function walk(g) {
  let runs = 0;
  if (g.bases[0]) { if (g.bases[1]) { if (g.bases[2]) runs = 1; g.bases[2] = 1; } g.bases[1] = 1; }
  g.bases[0] = 1; addRuns(g, runs); return runs;
}
function endAB(g) {
  const b = batSide(g); g.ord[b] = (g.ord[b] + 1) % 9; g.balls = g.strikes = 0; g.used = [0, 0]; g.steal = 0; g.pk = 0; clearFx(g, 'ab');
  if (g.outs >= 3 && !g.over) endHalf(g);
}
function endHalf(g) {
  clearFx(g, 'ab'); clearFx(g, 'inn'); clearFx(g, 'pitch');
  g.outs = g.balls = g.strikes = 0; g.bases = [0, 0, 0]; g.halfRuns = 0; g.used = [0, 0]; g.steal = 0; g.pk = 0;
  if (g.half === 0) {
    if (g.inn >= g.innings && g.score[1] > g.score[0]) { g.over = 1; g.winner = 1; return; }
    g.half = 1; g.line[1][g.inn - 1] = 0;
  } else {
    if (g.inn >= g.innings && g.score[0] !== g.score[1]) { g.over = 1; g.winner = g.score[0] > g.score[1] ? 0 : 1; return; }
    if (g.inn >= g.innings + 3) { g.over = 1; g.winner = -1; return; } // a tie after three extra innings
    g.inn++; g.half = 0; g.line[0][g.inn - 1] = 0;
  }
  if (g.inn > g.innings) g.bases[1] = 1; // extra innings start with a runner on second
}

// ---------- the 50 trap cards ----------
// role: 'bat' = playable while your team bats, 'pit' = while you pitch, 'any'. scope of effects: pitch < ab < inn.
// ok(g, s): extra condition. use(g, s, choice). ai(g, s): how much the CPU wants it now (0..1).
const R = (g) => runners(g), isBat = (g, s) => batSide(g) === s;
const CARDS = [
  // ---- legendary ----
  { id: 'rewind', tier: 4, role: 'any', i: '⏪', en: ['Rewind', 'Undo the last pitch, as if it never happened.'], ko: ['되감기', '직전 투구를 없었던 일로 되돌립니다.'],
    ok: (g) => !!g.prev, use: null, // set below
    ai: (g, s) => { const l = g.last; if (!l) return 0; if (l.bat !== s && l.runs > 0) return l.runs > 1 ? 1 : 0.85; if (l.bat !== s && l.res === 'HR') return 1; if (l.bat === s && ['K', 'DP', 'TP'].includes(l.res) && (g.outs === 0 || l.res !== 'K')) return 0.7; return 0; } },
  { id: 'loaded', tier: 4, role: 'bat', i: '🔥', en: ['Bases Loaded', 'Put runners on all three bases.'], ko: ['만루 작전', '1·2·3루를 모두 주자로 채웁니다.'],
    ok: (g) => R(g) < 3, use: (g) => { g.bases = [1, 1, 1]; }, ai: (g) => (R(g) <= 1 ? (g.inn >= g.innings - 1 ? 0.9 : 0.55) : 0) },
  { id: 'clean', tier: 4, role: 'any', i: '🧼', en: ['Clean Slate', 'Batting: wipe out every strike. Pitching: wipe out every ball.'], ko: ['클린 슬레이트', '공격 중이면 스트라이크를, 수비 중이면 볼을 모두 지웁니다.'],
    ok: (g, s) => (isBat(g, s) ? g.strikes > 0 : g.balls > 0), use: (g, s) => { if (isBat(g, s)) g.strikes = 0; else g.balls = 0; },
    ai: (g, s) => (isBat(g, s) ? (g.strikes === 2 ? 0.75 : 0) : (g.balls === 3 ? 0.75 : 0)) },
  { id: 'empty', tier: 4, role: 'bat', i: '🫥', choice: 1, en: ['Empty Side', 'The defense has no fielders on the left or right side for this at-bat.'], ko: ['빈 수비', '이번 타석 동안 왼쪽 또는 오른쪽 수비수를 모두 없앱니다.'],
    use: (g, s, c) => setFx(g, c === 'R' ? 'emptyR' : 'emptyL', s, 'ab'), ai: (g) => (R(g) ? 0.6 : 0.35) },
  { id: 'moon', tier: 4, role: 'bat', i: '🌙', en: ['Moonshot', 'Your next solid contact this inning is a guaranteed home run.'], ko: ['문샷', '이번 이닝 다음 정타는 무조건 홈런!'],
    ok: (g) => !has(g, 'moon'), use: (g, s) => setFx(g, 'moon', s, 'inn'), ai: (g) => (R(g) >= 2 ? 0.95 : R(g) ? 0.6 : 0.3) },
  { id: 'tstop', tier: 4, role: 'bat', i: '⏸️', en: ['Time Stop', 'The next pitch freezes mid-flight and shows exactly where it will cross.'], ko: ['타임 스톱', '다음 투구가 공중에서 멈추고 도착 지점을 보여 줍니다.'],
    use: (g, s) => setFx(g, 'tstop', s, 'pitch'), ai: (g) => (R(g) ? 0.55 : 0.3) },
  { id: 'erase', tier: 4, role: 'pit', i: '🧽', en: ['Erase the Inning', "Wipe out every run your opponent has scored this inning."], ko: ['이닝 삭제', '이번 이닝 상대가 낸 점수를 모두 지웁니다.'],
    ok: (g) => g.halfRuns > 0, use: (g) => { const b = batSide(g); g.score[b] -= g.halfRuns; g.line[b][g.inn - 1] -= g.halfRuns; g.halfRuns = 0; },
    ai: (g) => (g.halfRuns >= 2 ? 1 : g.halfRuns === 1 ? 0.5 : 0) },
  { id: 'steal', tier: 4, role: 'any', i: '🦝', en: ['Pickpocket', "Steal a random card from your opponent's hand."], ko: ['소매치기', '상대 손패에서 카드 한 장을 훔쳐 옵니다.'],
    ok: (g, s) => g.hands[1 - s].length > 0, use: (g, s, c, r = Math.random) => { const h = g.hands[1 - s]; g.hands[s].push(h.splice(r() * h.length | 0, 1)[0]); }, ai: () => 0.45 },
  { id: 'fences', tier: 4, role: 'bat', i: '🧱', en: ['Fences In', 'The outfield wall moves 30% closer for this inning.'], ko: ['펜스 당기기', '이번 이닝 외야 펜스가 30% 가까워집니다.'],
    ok: (g) => !has(g, 'fences'), use: (g, s) => setFx(g, 'fences', s, 'inn'), ai: () => 0.4 },
  { id: 'triple', tier: 4, role: 'pit', i: '🪤', en: ['Triple Play Trap', 'The next ground ball this inning is a triple play (double play with fewer runners).'], ko: ['삼중살 함정', '이번 이닝 다음 땅볼은 삼중살! (주자가 적으면 병살)'],
    ok: (g) => !has(g, 'triple') && R(g) > 0, use: (g, s) => setFx(g, 'triple', s, 'inn'), ai: (g) => (R(g) >= 2 && g.outs === 0 ? 0.85 : R(g) && g.outs < 2 ? 0.55 : 0) },
  // ---- epic ----
  { id: 'walk', tier: 3, role: 'bat', i: '🚶', en: ['Four Balls', 'Instant walk.'], ko: ['볼넷 선언', '즉시 볼넷으로 출루합니다.'],
    use: (g) => { walk(g); g.log.push('BB'); endAB(g); }, ai: (g) => (g.strikes === 2 || g.bases[2] && g.bases[1] && g.bases[0] ? 0.6 : 0.25) },
  { id: 'ghost', tier: 3, role: 'bat', i: '👻', en: ['Ghost Runner', 'A free runner appears on second base.'], ko: ['유령 주자', '2루에 공짜 주자가 나타납니다.'],
    ok: (g) => !g.bases[1], use: (g) => { g.bases[1] = 1; }, ai: () => 0.5 },
  { id: 'blind', tier: 3, role: 'pit', i: '🙈', en: ['Blindfold', "The batter's hitting circle vanishes for the next pitch."], ko: ['눈가리개', '다음 투구 동안 타자의 타격 원이 사라집니다.'],
    use: (g, s) => setFx(g, 'blind', s, 'pitch'), ai: (g) => (R(g) >= 2 ? 0.6 : 0.3) },
  { id: 'peek', tier: 3, role: 'bat', i: '👀', en: ['Sneak Peek', 'See the next pitch type and where it will cross the plate.'], ko: ['몰래 보기', '다음 공의 구종과 도착 지점을 미리 봅니다.'],
    use: (g, s) => setFx(g, 'peek', s, 'pitch'), ai: (g) => (R(g) ? 0.55 : 0.3) },
  { id: 'second', tier: 3, role: 'bat', i: '💚', en: ['Second Life', 'Your next strikeout this at-bat becomes a foul.'], ko: ['두 번째 기회', '이번 타석 다음 삼진이 파울로 바뀝니다.'],
    ok: (g) => !has(g, 'second'), use: (g, s) => setFx(g, 'second', s, 'ab'), ai: (g) => (g.strikes === 2 ? 0.65 : 0) },
  { id: 'glove', tier: 3, role: 'pit', i: '🧤', en: ['Golden Glove', 'The next fly ball or line drive in the park this inning is caught.'], ko: ['골든 글러브', '이번 이닝 다음 뜬공·직선타는 무조건 잡힙니다.'],
    ok: (g) => !has(g, 'glove'), use: (g, s) => setFx(g, 'glove', s, 'inn'), ai: (g) => (R(g) >= 2 ? 0.65 : 0.25) },
  { id: 'wild', tier: 3, role: 'bat', i: '🌀', en: ['Wild Pitch', 'Every runner moves up a base.'], ko: ['폭투', '모든 주자가 한 베이스씩 진루합니다.'],
    ok: (g) => R(g) > 0, use: (g) => addRuns(g, advanceAll(g, 1)), ai: (g) => (g.bases[2] ? 0.8 : R(g) ? 0.35 : 0) },
  { id: 'reverse', tier: 3, role: 'any', i: '🔄', en: ['Reverse Count', 'Swap the balls and strikes.'], ko: ['카운트 뒤집기', '볼과 스트라이크 개수를 맞바꿉니다.'],
    ok: (g, s) => (isBat(g, s) ? g.strikes > g.balls : g.balls > g.strikes), use: (g) => { const b = g.balls; g.balls = Math.min(3, g.strikes); g.strikes = Math.min(2, b); },
    ai: (g, s) => (isBat(g, s) ? (g.strikes === 2 && g.balls === 0 ? 0.7 : 0) : (g.balls === 3 && g.strikes === 0 ? 0.7 : 0)) },
  { id: 'rally', tier: 3, role: 'bat', i: '🧢', en: ['Rally Cap', 'Hit the ball 25% harder for the rest of this inning.'], ko: ['랠리 캡', '이번 이닝 동안 타구 속도가 25% 빨라집니다.'],
    ok: (g) => !has(g, 'rally'), use: (g, s) => setFx(g, 'rally', s, 'inn'), ai: (g) => (R(g) ? 0.5 : 0.25) },
  { id: 'nodbl', tier: 3, role: 'pit', i: '🚧', en: ['Speed Bump', 'Extra-base hits become singles this inning (home runs still count).'], ko: ['과속 방지턱', '이번 이닝 장타는 모두 단타가 됩니다. (홈런 제외)'],
    ok: (g) => !has(g, 'nodbl'), use: (g, s) => setFx(g, 'nodbl', s, 'inn'), ai: (g) => (R(g) ? 0.4 : 0.2) },
  // ---- rare ----
  { id: 'bigbat', tier: 2, role: 'bat', i: '🏏', en: ['Big Bat', 'Your hitting circle is 40% bigger this at-bat.'], ko: ['빅 배트', '이번 타석 타격 원이 40% 커집니다.'], ok: (g) => !has(g, 'big'), use: (g, s) => setFx(g, 'big', s, 'ab'), ai: () => 0.4 },
  { id: 'slowmo', tier: 2, role: 'bat', i: '🐢', en: ['Slow Motion', 'Pitches come in at 70% speed this at-bat.'], ko: ['슬로 모션', '이번 타석 공이 70% 속도로 날아옵니다.'], ok: (g) => !has(g, 'slow'), use: (g, s) => setFx(g, 'slow', s, 'ab'), ai: () => 0.4 },
  { id: 'heater', tier: 2, role: 'pit', i: '☄️', en: ['Heater', '+13 km/h on every pitch this at-bat.'], ko: ['광속구', '이번 타석 모든 공의 구속 +13km/h.'], ok: (g) => !has(g, 'heat'), use: (g, s) => setFx(g, 'heat', s, 'ab'), ai: () => 0.4 },
  { id: 'wobble', tier: 2, role: 'pit', i: '🫨', en: ['Wobble Ball', 'Pitches get an unpredictable late wobble this at-bat.'], ko: ['흔들리는 공', '이번 타석 공이 예측할 수 없게 흔들립니다.'], ok: (g) => !has(g, 'wob'), use: (g, s) => setFx(g, 'wob', s, 'ab'), ai: () => 0.35 },
  { id: 'stealb', tier: 2, role: 'bat', i: '💨', en: ['Steal Base', 'Your lead runner steals the next base.'], ko: ['도루', '선두 주자가 다음 베이스를 훔칩니다.'],
    ok: (g) => (g.bases[1] && !g.bases[2]) || (g.bases[0] && !g.bases[1]), use: (g) => { if (g.bases[1] && !g.bases[2]) { g.bases[1] = 0; g.bases[2] = 1; } else { g.bases[0] = 0; g.bases[1] = 1; } }, ai: () => 0.55 },
  { id: 'pinch', tier: 2, role: 'bat', i: '⭐', en: ['Pinch Hitter', 'A superstar (10 power, 10 contact) takes this at-bat.'], ko: ['대타 작전', '이번 타석은 파워·컨택 10의 슈퍼스타가 칩니다.'], ok: (g) => !has(g, 'pinch'), use: (g, s) => setFx(g, 'pinch', s, 'ab'), ai: (g) => (R(g) >= 2 ? 0.65 : 0.25) },
  { id: 'bullpen', tier: 2, role: 'pit', i: '🔁', en: ['Bullpen', 'Your pitcher is fully rested.'], ko: ['불펜 투입', '투수의 체력이 가득 찹니다.'], ok: (g, s) => g.stam[s] < 70, use: (g, s) => { g.stam[s] = 100; }, ai: (g, s) => (g.stam[s] < 45 ? 0.9 : 0) },
  { id: 'shrink', tier: 2, role: 'bat', i: '🔍', en: ['Tiny Zone', 'The strike zone is 25% smaller this at-bat.'], ko: ['좁은 존', '이번 타석 스트라이크 존이 25% 작아집니다.'], ok: (g) => !has(g, 'shrink') && !has(g, 'wide'), use: (g, s) => setFx(g, 'shrink', s, 'ab'), ai: () => 0.35 },
  { id: 'wide', tier: 2, role: 'pit', i: '🖼️', en: ['Wide Zone', 'The strike zone is 25% bigger this at-bat.'], ko: ['넓은 존', '이번 타석 스트라이크 존이 25% 커집니다.'], ok: (g) => !has(g, 'shrink') && !has(g, 'wide'), use: (g, s) => setFx(g, 'wide', s, 'ab'), ai: () => 0.35 },
  { id: 'bunt', tier: 2, role: 'bat', i: '🎯', en: ['Perfect Bunt', 'Bunt for a sure single; every runner moves up.'], ko: ['완벽한 번트', '확실한 번트 안타! 모든 주자가 진루합니다.'],
    use: (g) => { const r = advanceAll(g, 1); g.bases[0] = 1; g.hits[batSide(g)]++; addRuns(g, r); g.log.push('1B'); endAB(g); }, ai: (g) => (g.bases[2] ? 0.55 : 0.25) },
  { id: 'fog', tier: 2, role: 'pit', i: '🌫️', en: ['Fog', 'No pitch trail, and the ball fades in and out this at-bat.'], ko: ['안개', '이번 타석 공 궤적이 안 보이고 공이 흐릿해집니다.'], ok: (g) => !has(g, 'fog'), use: (g, s) => setFx(g, 'fog', s, 'ab'), ai: () => 0.4 },
  { id: 'lucky', tier: 2, role: 'bat', i: '🍀', en: ['Lucky Bounce', 'Your next foul ball this at-bat lands fair.'], ko: ['행운의 바운드', '이번 타석 다음 파울 타구가 페어가 됩니다.'], ok: (g) => !has(g, 'lucky'), use: (g, s) => setFx(g, 'lucky', s, 'ab'), ai: () => 0.3 },
  { id: 'visit', tier: 2, role: 'any', i: '🗣️', en: ['Mound Visit', "Cancel every effect your opponent has active."], ko: ['마운드 방문', '상대가 걸어 둔 효과를 모두 취소합니다.'],
    ok: (g, s) => Object.values(g.fx).some((f) => f.by !== s), use: (g, s) => { for (const k in g.fx) if (g.fx[k].by !== s) delete g.fx[k]; }, ai: (g, s) => (Object.values(g.fx).filter((f) => f.by !== s).length ? 0.8 : 0) },
  { id: 'eagle', tier: 2, role: 'bat', i: '🦅', en: ['Eagle Eye', 'The ball glows green for a strike, red for a ball this at-bat.'], ko: ['매의 눈', '이번 타석 공이 스트라이크면 초록, 볼이면 빨강으로 빛납니다.'], ok: (g) => !has(g, 'eagle'), use: (g, s) => setFx(g, 'eagle', s, 'ab'), ai: () => 0.35 },
  { id: 'paint', tier: 2, role: 'pit', i: '🎨', en: ['Painter', 'Every pitch lands exactly where you aim this at-bat.'], ko: ['컨트롤 아티스트', '이번 타석 모든 공이 조준한 곳에 정확히 꽂힙니다.'], ok: (g) => !has(g, 'paint'), use: (g, s) => setFx(g, 'paint', s, 'ab'), ai: () => 0.4 },
  // ---- common ----
  { id: 'power', tier: 1, role: 'bat', i: '💪', en: ['Power Up', 'Hit the ball 10% harder this at-bat.'], ko: ['파워 업', '이번 타석 타구 속도 +10%.'], ok: (g) => !has(g, 'pow'), use: (g, s) => setFx(g, 'pow', s, 'ab'), ai: () => 0.3 },
  { id: 'contact', tier: 1, role: 'bat', i: '🎯', en: ['Contact Up', 'Your hitting circle is 15% bigger this at-bat.'], ko: ['컨택 업', '이번 타석 타격 원 +15%.'], ok: (g) => !has(g, 'con'), use: (g, s) => setFx(g, 'con', s, 'ab'), ai: () => 0.3 },
  { id: 'ball', tier: 1, role: 'bat', i: '⚪', en: ['Extra Ball', 'Add one ball to the count (ball four walks).'], ko: ['볼 추가', '볼 카운트 +1 (4볼이면 볼넷).'],
    use: (g) => { if (++g.balls >= 4) { walk(g); g.log.push('BB'); endAB(g); } }, ai: (g) => (g.balls === 3 ? 0.8 : 0.2) },
  { id: 'strike', tier: 1, role: 'pit', i: '🔴', en: ['Extra Strike', 'Add one strike to the count (it can\'t be strike three).'], ko: ['스트라이크 추가', '스트라이크 +1 (삼진은 안 됩니다).'], ok: (g) => g.strikes < 2, use: (g) => { g.strikes++; }, ai: (g) => (g.strikes === 1 ? 0.5 : 0.25) },
  { id: 'hint', tier: 1, role: 'bat', i: '💡', en: ['Pitch Hint', 'See each pitch type as it leaves the hand this at-bat.'], ko: ['구종 힌트', '이번 타석 공이 손을 떠날 때 구종을 알려 줍니다.'], ok: (g) => !has(g, 'hint'), use: (g, s) => setFx(g, 'hint', s, 'ab'), ai: () => 0.3 },
  { id: 'speedy', tier: 1, role: 'bat', i: '👟', en: ['Speed Shoes', 'Your runners are 15% faster this inning.'], ko: ['스피드 신발', '이번 이닝 주자 속도 +15%.'], ok: (g) => !has(g, 'speedy'), use: (g, s) => setFx(g, 'speedy', s, 'inn'), ai: (g) => (R(g) ? 0.35 : 0.15) },
  { id: 'arm', tier: 1, role: 'pit', i: '🦾', en: ['Strong Arm', 'Your fielders throw 20% faster this inning.'], ko: ['강견', '이번 이닝 수비수 송구 +20%.'], ok: (g) => !has(g, 'arm'), use: (g, s) => setFx(g, 'arm', s, 'inn'), ai: () => 0.3 },
  { id: 'velo', tier: 1, role: 'pit', i: '⚡', en: ['Velocity', '+6 km/h on every pitch this at-bat.'], ko: ['구속 업', '이번 타석 구속 +6km/h.'], ok: (g) => !has(g, 'velo') && !has(g, 'heat'), use: (g, s) => setFx(g, 'velo', s, 'ab'), ai: () => 0.3 },
  { id: 'sharp', tier: 1, role: 'pit', i: '↪️', en: ['Sharp Break', 'Breaking pitches break 30% more this at-bat.'], ko: ['날카로운 변화', '이번 타석 변화구 변화량 +30%.'], ok: (g) => !has(g, 'sharp'), use: (g, s) => setFx(g, 'sharp', s, 'ab'), ai: () => 0.3 },
  { id: 'snack', tier: 1, role: 'pit', i: '🍌', en: ['Stamina Snack', 'Your pitcher gets back 30 stamina.'], ko: ['체력 간식', '투수 체력 +30.'], ok: (g, s) => g.stam[s] < 90, use: (g, s) => { g.stam[s] = Math.min(100, g.stam[s] + 30); }, ai: (g, s) => (g.stam[s] < 60 ? 0.6 : 0) },
  { id: 'timing', tier: 1, role: 'bat', i: '⏱️', en: ['Quick Hands', 'Your timing window is 20% wider this at-bat.'], ko: ['빠른 손목', '이번 타석 타이밍 허용 범위 +20%.'], ok: (g) => !has(g, 'timing'), use: (g, s) => setFx(g, 'timing', s, 'ab'), ai: () => 0.3 },
  { id: 'deep', tier: 1, role: 'pit', i: '🏃', en: ['Play Deep', 'Your outfielders play 8 m deeper this inning.'], ko: ['외야 후진', '이번 이닝 외야수가 8m 뒤로 물러섭니다.'], ok: (g) => !has(g, 'deep'), use: (g, s) => setFx(g, 'deep', s, 'inn'), ai: () => 0.25 },
  { id: 'drawin', tier: 1, role: 'pit', i: '🛡️', en: ['Infield In', 'Your infielders play 4 m closer this inning.'], ko: ['내야 전진', '이번 이닝 내야수가 4m 앞으로 당겨 섭니다.'], ok: (g) => !has(g, 'drawin'), use: (g, s) => setFx(g, 'drawin', s, 'inn'), ai: (g) => (g.bases[2] ? 0.5 : 0.2) },
  { id: 'roar', tier: 1, role: 'bat', i: '📣', en: ['Crowd Roar', "The pitcher's accuracy drops 20% on the next pitch."], ko: ['함성', '다음 투구의 투수 제구력 -20%.'], use: (g, s) => setFx(g, 'roar', s, 'pitch'), ai: () => 0.3 },
  { id: 'scout', tier: 1, role: 'any', i: '🔭', en: ['Scout Report', "See your opponent's cards for the rest of the game."], ko: ['전력 분석', '남은 경기 동안 상대 카드를 볼 수 있습니다.'], ok: (g, s) => !g.scout[s], use: (g, s) => { g.scout[s] = 1; }, ai: () => 0.2 },
];
// Rewind restores the state saved just before the last pitch, but the hands, scouting and log stay as they are now
CARDS[0].use = (g) => { const keep = { hands: g.hands, scout: g.scout, log: g.log, ev: g.ev }, p = g.prev; for (const k of Object.keys(g)) delete g[k]; Object.assign(g, p, keep, { prev: null }); };
const CARD = Object.fromEntries(CARDS.map((c) => [c.id, c]));
const TIER_W = { 4: 0.07, 3: 0.17, 2: 0.33, 1: 0.43 };

function deal(r, n = 5) {
  const out = [];
  while (out.length < n) {
    let x = r(), t = 4; for (; t > 1; t--) { if (x < TIER_W[t]) break; x -= TIER_W[t]; }
    const pool = CARDS.filter((c) => c.tier === t && !out.includes(c.id));
    if (pool.length) out.push(pool[r() * pool.length | 0].id);
  }
  return out;
}
// '' when side s may play card id now, else a reason key
function canPlay(g, s, id) {
  const c = CARD[id];
  if (!c || g.over) return 'over';
  if (!g.hands[s].includes(id)) return 'gone';
  if (g.used[s]) return 'used';
  if (c.role === 'bat' && !isBat(g, s)) return 'bat';
  if (c.role === 'pit' && isBat(g, s)) return 'pit';
  if (c.ok && !c.ok(g, s)) return 'now';
  return '';
}
function playCard(g, s, id, choice, r = Math.random) {
  if (canPlay(g, s, id)) return false;
  const h = g.hands[s]; h.splice(h.indexOf(id), 1);
  const c = CARD[id]; c.use(g, s, choice, r);
  g.used[s] = 1; g.ev++; g.lastCard = { s, id, choice: choice || '' };
  return true;
}

// ---------- steals and pickoffs ----------
// the batting side secretly sends the runner on `from` (1 or 2) on the next pitch; the next base must be empty
const canSteal = (g, from) => (from === 1 || from === 2) && !!g.bases[from - 1] && !g.bases[from] && !g.steal && !g.pend && !g.over;
function setSteal(g, from) { if (!canSteal(g, from)) return false; g.steal = from; return true; }
// the pitcher throws over to `base` (1-3) instead of pitching, at most 3 times an at-bat. A runner who is going is
// usually caught leaning; one who isn't almost never is. A runner who beats the throw while going takes the base.
const canPickoff = (g, base) => base >= 1 && base <= 3 && !!g.bases[base - 1] && (g.pk || 0) < 3 && !g.pend && !g.over;
function pickoff(g, base, r = Math.random) {
  if (!canPickoff(g, base)) return null;
  g.pk = (g.pk || 0) + 1; g.ev++;
  const going = g.steal === base, out = r() < (going ? 0.75 : 0.04) * (has(g, 'speedy') ? 0.6 : 1);
  const res = { base, going: going ? 1 : 0, out: out ? 1 : 0, adv: 0 };
  if (going) g.steal = 0;
  if (out) { g.bases[base - 1] = 0; g.outs++; if (g.outs >= 3) endHalf(g); }
  else if (going && !g.bases[base]) { g.bases[base - 1] = 0; g.bases[base] = 1; res.adv = 1; }
  g.log.push(out ? 'PK' : 'pk');
  return res;
}
// the catcher's throw on a steal, after a pitch that wasn't put in play (a foul sends the runner back)
function runSteal(g, play, from, r) {
  if (!from || play.res === 'BB' || g.over || !g.bases[from - 1] || g.bases[from]) return;
  const p = play.p, safe = clamp(0.74 - (p.v - 135) * 0.007 - (from === 2 ? 0.1 : 0) + (Math.abs(p.ey) > 1.3 ? 0.08 : 0) + (has(g, 'speedy') ? 0.15 : 0) - (has(g, 'arm') ? 0.15 : 0), 0.3, 0.9);
  g.bases[from - 1] = 0;
  if (r() < safe) { g.bases[from] = 1; play.steal = { from, ok: 1 }; }
  else { g.outs++; play.outs++; play.steal = { from, ok: 0 }; if (g.outs >= 3 && !g.over) endHalf(g); }
}
// ---------- the pitch ----------
function pitch(g, inp, r = Math.random) {
  const f = fldSide(g), P = PITCHES[inp.type] ? inp.type : 'FB', T = PITCHES[P], pit = pitcher(g);
  let q = has(g, 'paint') ? 1 : clamp(+inp.q || 0, 0, 1);
  if (has(g, 'roar')) q *= 0.8;
  const tired = Math.max(0, (45 - g.stam[f]) / 45);
  const ax = clamp(+inp.ax || 0, -2.2, 2.2), ay = clamp(+inp.ay || 0, -2.2, 2.2);
  const err = has(g, 'paint') ? 0 : Math.pow(1 - q, 1.1) * 2.0 + tired * 0.35, a = r() * Math.PI * 2, rr = err * Math.sqrt(r());
  let ex = ax + Math.cos(a) * rr, ey = ay + Math.sin(a) * rr * 0.9;
  const hang = q < 0.25 && !has(g, 'paint');
  if (hang) { ex *= 0.45; ey = ey * 0.45 + 0.15; } // a mistake: it hangs over the middle
  ex = clamp(ex, -2.6, 2.6); ey = clamp(ey, -2.6, 2.4);
  let v = pit.velo + T.v - tired * 5 + (has(g, 'heat') ? 13 : 0) + (has(g, 'velo') ? 6 : 0) - (hang ? 3 : 0);
  let bx = T.bx, by = T.by;
  if (has(g, 'sharp') && P !== 'FB') { bx *= 1.3; by *= 1.3; }
  if (has(g, 'wob')) { bx += (r() - 0.5) * 1.2; by += (r() - 0.5) * 0.9; }
  if (hang) { bx *= 0.5; by *= 0.5; }
  const slow = has(g, 'slow') ? 0.7 : 1, zs = has(g, 'shrink') ? 0.75 : has(g, 'wide') ? 1.25 : 1;
  const strike = Math.abs(ex) <= zs + BALL / ZW && Math.abs(ey) <= zs + BALL / ZH;
  g.pc[f]++; g.stam[f] = Math.max(0, g.stam[f] - (P === 'FB' ? 1.5 : 1.8) - (q > 0.9 ? 0.3 : 0));
  const sp = Math.round(v * slow);
  return {
    type: P, ax, ay, q: Math.round(q * 100) / 100, ex, ey, bx, by, arc: T.arc, v: sp, T: (18.4 / (v * slow / 3.6)) * DIFF[g.diff].slow, strike, zs,
    fx: { tstop: has(g, 'tstop'), fog: has(g, 'fog'), peek: has(g, 'peek'), hint: has(g, 'hint'), eagle: has(g, 'eagle'), blind: has(g, 'blind') },
  };
}
// where the ball is at u (0 = release, 1 = front of the plate), in world metres
function pitchPos(p, u) {
  const k = Math.pow(clamp(u, 0, 1.2), 2.3);
  const ex = p.ex * ZW, ey = ZC + p.ey * ZH, bxm = p.bx * ZW, bym = p.by * ZH;
  const sx = ex - bxm, sy = ey - bym;
  return [RELEASE[0] + (sx - RELEASE[0]) * u + bxm * k, RELEASE[1] + (sy - RELEASE[1]) * u + bym * k + p.arc * 4 * u * (1 - u), RELEASE[2] + (0 - RELEASE[2]) * u];
}

// ---------- contact and ball flight ----------
function fenceR(deg, fx) { const a = Math.min(1, Math.abs(deg) / 45); return (99 + 23 * (1 - Math.pow(a, 1.7))) * (fx ? 0.7 : 1); }
function flight(evKmh, L, S, fencesIn, x0 = 0, y0 = 0.85) {
  const v = evKmh / 3.6, lr = L * Math.PI / 180, sr = S * Math.PI / 180, dt = 1 / 120;
  let x = x0, y = y0, z = -0.3, vx = v * Math.cos(lr) * Math.sin(sr), vy = v * Math.sin(lr), vz = -v * Math.cos(lr) * Math.cos(sr);
  const pts = [[x, y, z]]; let t = 0, land = null, hr = false, wall = false, rolling = false, n = 0, hrT = 0;
  while (t < 14) {
    t += dt; n++;
    if (!rolling) { const sp = Math.hypot(vx, vy, vz), k = 0.0031; vx -= k * sp * vx * dt; vy -= (9.8 + k * sp * vy) * dt; vz -= k * sp * vz * dt; }
    else { const hs = Math.hypot(vx, vz), d = Math.min(hs, 5.5 * dt); if (hs > 0) { vx -= vx / hs * d; vz -= vz / hs * d; } }
    x += vx * dt; y += vy * dt; z += vz * dt;
    if (y <= BALL && vy < 0 && !rolling) {
      if (!land) land = { t, x, z };
      y = BALL;
      if (-vy > 1.6) { vy = -vy * 0.36; vx *= 0.62; vz *= 0.62; } else { vy = 0; rolling = true; }
    }
    const rh = Math.hypot(x, z), deg = Math.atan2(x, -z) * 180 / Math.PI;
    if (!hr && Math.abs(deg) <= 46 && rh >= fenceR(deg, fencesIn)) {
      if (y > WALL && !land) { hr = true; hrT = t; }
      else if (!wall) { wall = true; const nx = x / rh, nz = z / rh, dot = vx * nx + vz * nz; if (dot > 0) { vx -= 1.3 * dot * nx; vz -= 1.3 * dot * nz; vx *= 0.5; vz *= 0.5; } }
    }
    if (n % 4 === 0) pts.push([+x.toFixed(2), +y.toFixed(2), +z.toFixed(2)]);
    if (hr && t > hrT + 1.6) break;
    if (rolling && Math.hypot(vx, vz) < 0.3) break;
  }
  return { pts, land, hr, T: t, dt: 4 * dt };
}

// fielder spots [x, z] for the team in the field, with Play Deep / Infield In / Empty Side applied
const POS = { P: [0, -17.4], C: [0, 1.4], '1B': [15.5, -25], '2B': [8, -35], SS: [-9, -34], '3B': [-16, -24], LF: [-31, -79], CF: [0, -91], RF: [31, -79] };
const OF = ['LF', 'CF', 'RF'], IF = ['1B', '2B', 'SS', '3B'];
function fielders(g) {
  const out = {};
  for (const [k, p] of Object.entries(POS)) {
    if (has(g, 'emptyL') && ['3B', 'SS', 'LF'].includes(k)) continue;
    if (has(g, 'emptyR') && ['1B', '2B', 'RF'].includes(k)) continue;
    let [x, z] = p; const rr = Math.hypot(x, z);
    if (has(g, 'deep') && OF.includes(k)) { x *= (rr + 8) / rr; z *= (rr + 8) / rr; }
    if (has(g, 'drawin') && IF.includes(k)) { x *= (rr - 4) / rr; z *= (rr - 4) / rr; }
    out[k] = [x, z];
  }
  return out;
}

// the batter's swing: sw = { sw, dt (s, + = late), cx, cy (hitting circle centre, zone units), h (human) }
function resolve(g, p, sw, r = Math.random) {
  g.prev = snap(g);
  const b = batSide(g), bt = batter(g), d = DIFF[g.diff], runs0 = g.score[b];
  const play = { res: '', kind: 'pitch', p, sw: !!(sw && sw.sw), runs: 0, outs: 0 }, st = g.steal || 0, half = g.inn * 2 + g.half;
  g.steal = 0;
  // a foul or a ball in play sends a stealing runner back
  const fin = () => { if (play.kind === 'pitch' && half === g.inn * 2 + g.half) runSteal(g, play, st, r); clearFx(g, 'pitch'); play.runs = g.score[b] - runs0; g.last = { bat: b, res: play.res, runs: play.runs }; g.ev++; g.log.push(play.res); return play; };
  const strike = (swinging) => {
    if (g.strikes < 2) { g.strikes++; play.res = swinging ? 'SW' : 'S'; return; }
    if (swinging && has(g, 'second')) { delete g.fx.second; play.res = 'F'; play.saved = 1; return; }
    g.outs++; play.res = 'K'; play.looking = !swinging; play.outs = 1; endAB(g);
  };
  if (!play.sw) {
    if (p.strike) strike(false);
    else if (++g.balls >= 4) { walk(g); play.res = 'BB'; endAB(g); } else play.res = 'B';
    return fin();
  }
  const R0 = 0.118 * (0.85 + bt.con * 0.03) * (has(g, 'big') ? 1.4 : 1) * (has(g, 'con') ? 1.15 : 1) * (sw.h ? d.pci : 1) * (sw.h && p.fx.blind ? 0.85 : 1);
  const W = 0.085 * (0.85 + bt.con * 0.03) * (has(g, 'timing') ? 1.2 : 1) * (sw.h ? d.win : 1);
  const dxm = (p.ex - sw.cx) * ZW, dym = (p.ey - sw.cy) * ZH, dm = Math.hypot(dxm, dym), reach = R0 + BALL, dt = +sw.dt || 0;
  play.miss = { dm: +(dm / reach).toFixed(2), dt: +(dt / W).toFixed(2) };
  if (dm > reach || Math.abs(dt) > W) { strike(true); return fin(); }
  const q = 1 - dm / reach, tq = 1 - Math.abs(dt) / W;
  let L = 10 + 44 * (dym / reach) + gauss(r) * 7 - (tq < 0.3 ? 6 : 0);
  let ev = (75 + 105 * Math.pow(q, 0.5) * (0.6 + 0.4 * tq)) * (0.82 + bt.pow * 0.035) * (has(g, 'rally') ? 1.25 : 1) * (has(g, 'pow') ? 1.1 : 1);
  let S = (dt / W) * 46 + gauss(r) * 7 + p.ex * 5;
  ev = Math.min(ev, 185);
  let foul = Math.abs(S) > 45 || L > 80 || L < -22;
  const moon = has(g, 'moon') && q >= 0.3 && !foul;
  if (moon) { delete g.fx.moon; ev = 178; L = 31; S = clamp(S, -30, 30); }
  if (foul && has(g, 'lucky')) { delete g.fx.lucky; foul = false; S = clamp(S, -38, 38); L = clamp(L, -5, 40); play.lucky = 1; }
  play.ev = Math.round(ev); play.L = Math.round(L); play.S = Math.round(S);
  const fl = flight(ev, L, S, has(g, 'fences'), sw.cx * ZW * 0.5);
  play.dt = fl.dt;
  if (foul) {
    play.kind = 'foul'; play.pts = fl.pts.slice(0, Math.min(fl.pts.length, 75));
    if (g.strikes < 2) g.strikes++;
    play.res = 'F'; return fin();
  }
  play.kind = 'inplay';
  inPlay(g, play, fl, L, moon);
  if (play.pend) { g.pend.runs0 = runs0; return play; } // fielded on the ground: the throw and the running are decided next (decide())
  return fin();
}

function inPlay(g, play, fl, L, moon) {
  const b = batSide(g), F = fielders(g), outs0 = g.outs, sp = has(g, 'speedy') ? 1 / 0.87 : 1;
  const thr = 31 * (has(g, 'arm') ? 1.2 : 1);
  play.pts = fl.pts; play.run = []; play.thr = []; play.fp = Object.fromEntries(Object.entries(F).map(([k, v]) => [k, v.map((n) => +n.toFixed(1))]));
  const hits = (n, label) => {
    if (has(g, 'nodbl') && n > 1 && n < 4) n = 1;
    const extra = g.outs === 2 && n < 4 ? 1 : 0; // two outs: everyone runs on contact
    let runs = 0; const nb = [0, 0, 0];
    for (let i = 2; i >= 0; i--) if (g.bases[i]) { const to = i + 1 + n + extra; play.run.push({ from: i + 1, to: Math.min(4, to) }); if (to >= 4) runs++; else nb[to - 1] = 1; }
    if (n >= 4) runs++; else nb[n - 1] = 1;
    play.run.push({ from: 0, to: Math.min(4, n) });
    g.bases = nb; g.hits[b]++; addRuns(g, runs);
    play.res = label || ['', '1B', '2B', '3B', 'HR'][n]; endAB(g);
  };
  if (fl.hr || moon) { play.hr = 1; play.res = 'HR'; hits(4); return; }
  // who gets to the ball first
  let best = null;
  const glove = has(g, 'glove') && L > 10;
  if (glove && fl.land) {
    let k0 = null, d0 = 1e9; for (const [k, p] of Object.entries(F)) { const dd = dist(p, [fl.land.x, fl.land.z]); if (dd < d0) { d0 = dd; k0 = k; } }
    if (k0) { best = { k: k0, t: fl.land.t, at: [fl.land.x, fl.land.z], air: true }; delete g.fx.glove; play.glove = 1; }
  }
  if (!best) {
    for (let i = 1; i < fl.pts.length && !best; i++) {
      const t = i * fl.dt, [x, y, z] = fl.pts[i];
      if (y > 2.7) continue;
      for (const [k, p] of Object.entries(F)) {
        if (k === 'C' && Math.hypot(x, z) > 10) continue;
        const of = OF.includes(k), react = k === 'P' ? 0.5 : of ? 0.45 : 0.35, spd = of ? 6.7 : 5.6;
        if (y <= (of ? 2.6 : 2.3) && dist(p, [x, z]) <= Math.max(0, t - react) * spd + 1.0) { best = { k, t, at: [x, z], air: !fl.land || t < fl.land.t }; break; }
      }
    }
  }
  if (!best) { // nobody reaches it before it stops (shouldn't happen): whoever is closest picks it up at the end
    const e = fl.pts[fl.pts.length - 1]; let k0 = 'CF', d0 = 1e9;
    for (const [k, p] of Object.entries(F)) { const dd = dist(p, [e[0], e[2]]); if (dd < d0) { d0 = dd; k0 = k; } }
    best = { k: k0, t: Math.max(fl.T, d0 / 7), at: [e[0], e[2]], air: false };
  }
  play.f = { k: best.k, t: +best.t.toFixed(2), at: best.at.map((n) => +n.toFixed(1)), air: best.air };
  const far = Math.hypot(...best.at);
  if (best.air) { // caught on the fly
    g.outs++; play.outs = 1;
    play.res = L >= 42 && far < 45 ? 'PO' : L < 18 ? 'LO' : 'FO';
    if (g.outs < 3 && g.bases[2] && OF.includes(best.k) && far > 62) { g.bases[2] = 0; addRuns(g, 1); play.res = 'SF'; play.run.push({ from: 3, to: 4, t0: best.t }); }
    play.run.push({ from: 0, to: 1, out: 1 });
    endAB(g); return;
  }
  const inf = far < 46 && !OF.includes(best.k);
  if (inf && has(g, 'triple') && L <= 12) { // the trap springs
    delete g.fx.triple; play.trap = 1;
    const n = Math.min(3 - g.outs, 1 + runners(g) >= 3 ? 3 : 1 + runners(g));
    const outsMade = Math.max(1, Math.min(n, 3 - g.outs));
    g.outs += outsMade; play.outs = outsMade;
    play.res = outsMade >= 3 ? 'TP' : outsMade === 2 ? 'DP' : 'GO';
    // lead runners are erased first
    let left = outsMade - 1; for (let i = 2; i >= 0 && left > 0; i--) if (g.bases[i]) { g.bases[i] = 0; left--; play.run.push({ from: i + 1, to: i + 2, out: 1 }); }
    play.run.push({ from: 0, to: 1, out: 1 }); play.thr.push({ to: 1, t0: best.t + 0.45, t1: best.t + 0.45 + dist(best.at, BX[0]) / thr }); endAB(g); return;
  }
  // on the ground and fielded: the fielder picks a base, the runners pick run or hold
  g.pend = { k: best.k, t: +best.t.toFixed(3), at: best.at.map((n) => +n.toFixed(2)), of: OF.includes(best.k), inf, sp, thr };
  play.pend = 1; play.run0 = plan(g, 0).map((r) => ({ from: r.from, to: r.to }));
}

// ---------- the play after a ball is fielded: throw choice vs. run/hold ----------
const BX = [BASES[1], BASES[2], BASES[3], BASES[0]]; // base n (1..4) as [x, z]
// seconds after contact for whoever starts on base `from` (0 = batter) to reach base `to`
function runnerT(P, from, to) {
  const n = to - from;
  return from === 0 ? 1.0 + (n * BASE) / (8 * P.sp) + 0.2 * (n - 1) : (n * BASE - 4) / (8 * P.sp) + 0.1 * (n - 1); // runners take a lead
}
function throwT(P, base) { return P.t + (P.of ? 1.0 : 0.45) + dist(P.at, BX[base - 1]) / P.thr; }
// the odds of making one base more than the safe one when the throw goes there: the closer the race, the better
function stretch(P, from, to) { return clamp(0.85 + (throwT(P, to) - runnerT(P, from, to)) * 0.33, 0, 0.9); }
const MIN_RUN = 0.2; // below this nobody tries it, so RUN is only offered when it's a real choice
// where everyone heads: hold = the base you can safely make, go = one more (x) if there's a chance. Lead runner first, batter last.
function plan(g, go) {
  const P = g.pend, occ = [1, ...g.bases], rs = [];
  let ahead = 5;
  for (let b = 3; b >= 0; b--) {
    if (!occ[b]) continue;
    let forced = true; for (let i = 0; i < b; i++) if (!occ[i]) forced = false;
    const min = b === 0 ? 1 : forced ? b + 1 : b;
    let safe = min;
    if (P.inf) safe = b === 0 || forced || g.outs === 2 ? Math.max(min, b + 1) : b; // grounders: only forced runners (or anyone with two outs) move
    else for (let to = b + 1; to <= 4; to++) { if (runnerT(P, b, to) + 0.1 < throwT(P, to)) safe = Math.max(safe, to); else break; }
    let to = go ? Math.min(4, safe + 1) : safe;
    if (b === 0 && (has(g, 'nodbl') || P.inf)) to = 1; // no stretching a grounder
    if (ahead < 5) to = Math.min(to, ahead - 1);
    if (to > safe && stretch(P, b, to) < MIN_RUN) to = safe;
    to = Math.max(to, min);
    rs.push({ from: b, to, forced, x: to > safe && to > min });
    ahead = to === 4 ? 5 : to;
  }
  return rs;
}
// the chance that a throw to `base` gets runner r: certain either way, except for a runner stretching for that base
function risk(P, r, base) {
  if (r.from >= base || r.to < base) return 0;
  if (r.x && r.to === base) return 1 - stretch(P, r.from, base);
  return runnerT(P, r.from, base) > throwT(P, base) ? 1 : 0;
}
// what a throw to `base` does to the runners in plan rs (no state change); roll 0..1 settles a close race (0: out if it can be)
function outcome(g, rs, base, roll) {
  const P = g.pend, tb = throwT(P, base), o = { base, tb, p: 0, out: null, relay: null, outs: 0, runs: 0, adv: 0 };
  let hit = null; for (const r of rs) { const p = risk(P, r, base); if (p > o.p) { o.p = p; hit = r; } } // the runner the throw is most likely to get
  if (o.p > roll) { o.out = hit; o.outs = 1; }
  const force = o.out && (o.out.from === 0 || (o.out.forced && o.out.from + 1 === base));
  if (o.out && force && P.inf && o.out.from !== 0 && g.outs < 2) { // turn two
    const t1 = tb + 0.65 + dist(BX[base - 1], BX[0]) / P.thr;
    if (t1 < runnerT(P, 0, 1)) { o.relay = { t0: tb + 0.65, t1 }; o.outs = 2; }
  }
  const third = g.outs + o.outs >= 3, outT = o.relay ? o.relay.t1 : tb;
  for (const r of rs) {
    if (r === o.out || (o.relay && r.from === 0)) continue;
    o.adv += r.to - r.from;
    if (r.to === 4 && !(third && (force || o.relay || runnerT(P, r.from, 4) > outT))) o.runs++;
  }
  return o;
}
const SURE = 0.9999; // a roll that only certain outs beat
const expect = (g, rs, base, val) => { const a = outcome(g, rs, base, 0); return a.p * val(a) + (1 - a.p) * val(outcome(g, rs, base, SURE)); };
// what the choice screen shows. run: who can try for one more base and the odds if the throw goes there;
// out[base]: outs a throw there gets for sure, and the chance of one if they run
function choices(g) {
  const P = g.pend, h = plan(g, 0), q = plan(g, 1);
  return {
    run: q.map((r, i) => ({ from: r.from, hold: h[i].to, to: r.to, safe: 1 - risk(P, r, r.to) })).filter((r) => r.to > r.hold),
    out: [1, 2, 3, 4].reduce((o, b) => { o[b] = { sure: outcome(g, h, b, SURE).outs, run: outcome(g, q, b, 0).p }; return o; }, {}),
  };
}
function decide(g, play, d = {}, rnd = Math.random) {
  const P = g.pend; if (!P) return play;
  const b = batSide(g), rs = plan(g, !!d.go), base = d.to >= 1 && d.to <= 4 ? d.to | 0 : cpuThrow(g), o = outcome(g, rs, base, rnd());
  play.pend = 0; play.dec = { go: d.go ? 1 : 0, to: base };
  play.thr = [{ to: base, t0: +(P.t + (P.of ? 1.0 : 0.45)).toFixed(2), t1: +o.tb.toFixed(2) }];
  const race = rs.find((r) => r.x && r.to === base);
  if (race) { // make the picture agree with the call: the ball gets there just before a runner who's out, just after one who's safe
    const th = play.thr[0], arr = (race.from ? 0.05 : 0.25) + ((race.to - race.from) * BASE) / 8;
    th.t1 = +(race === o.out ? Math.max(th.t0 + 0.35, Math.min(o.tb, arr - 0.15)) : Math.max(o.tb, arr + 0.2)).toFixed(2);
    if (race !== o.out) play.safe = base;
  }
  if (o.relay) play.thr.push({ to: 1, from: BX[base - 1], t0: +o.relay.t0.toFixed(2), t1: +o.relay.t1.toFixed(2) });
  const nb = [0, 0, 0], bat = rs[rs.length - 1], batOut = o.out === bat || !!o.relay;
  play.run = rs.map((r) => {
    const out = r === o.out || (o.relay && r.from === 0);
    if (!out && r.to < 4) nb[r.to - 1] = 1;
    return { from: r.from, to: r === o.out ? base : out ? 1 : r.to, out: out ? 1 : 0 };
  });
  g.outs += o.outs; play.outs = o.outs; g.bases = nb;
  const hit = ['', '1B', '2B', '3B', 'IPHR'][bat.to];
  if (o.outs === 2) play.res = 'DP';
  else if (batOut) play.res = P.inf ? 'GO' : 'TO';
  else if (P.inf && (o.out || (base !== 1 && rs.length > 1))) play.res = 'FC'; // the throw went after another runner: no hit for the batter
  else play.res = hit;
  if (o.out && !batOut) play.xout = base;
  if ((!batOut && play.res !== 'FC') || (batOut && !P.inf && base >= 2)) g.hits[b]++;
  addRuns(g, o.runs);
  endAB(g); clearFx(g, 'pitch');
  play.runs = g.score[b] - P.runs0; delete g.pend;
  g.last = { bat: b, res: play.res, runs: play.runs }; g.ev++; g.log.push(play.res);
  return play;
}

// ---------- CPU ----------
function cpuPitch(g, r = Math.random) {
  const d = DIFF[g.diff], two = g.strikes === 2, three = g.balls === 3;
  const w = three ? { FB: 0.62, SL: 0.14, CB: 0.06, CH: 0.12, SP: 0.06 } : two ? { FB: 0.3, SL: 0.22, CB: 0.18, CH: 0.12, SP: 0.18 } : { FB: 0.44, SL: 0.18, CB: 0.13, CH: 0.14, SP: 0.11 };
  let x = r(), type = 'FB'; for (const [k, v] of Object.entries(w)) { if (x < v) { type = k; break; } x -= v; }
  const sg = r() < 0.5 ? -1 : 1; let ax, ay;
  if (three) { ax = (r() - 0.5) * 1.2; ay = (r() - 0.5) * 1.2; }
  else if (two && r() < 0.42) { ax = sg * (1.15 + r() * 0.45); ay = ['CB', 'SP', 'CH'].includes(type) ? -1.2 - r() * 0.5 : (r() - 0.5) * 2; }
  else { ax = sg * (0.55 + r() * 0.9); ay = -1.3 + r() * 2.5; }
  return { type, ax, ay, q: clamp(d.q + gauss(r) * 0.12, 0.05, 1) };
}
// CPU baserunning: now and then it sends the runner on 1st (rarely the one on 2nd); with two outs less often
function cpuSteal(g, r = Math.random) {
  const k = g.outs === 2 ? 0.5 : 1;
  if (canSteal(g, 1) && r() < 0.13 * k) return 1;
  if (canSteal(g, 2) && r() < 0.05 * k) return 2;
  return 0;
}
// CPU pitcher: sometimes checks the lead runner before pitching (it can't see whether the runner is going)
function cpuPickoff(g, r = Math.random) {
  const base = g.bases[1] && !g.bases[2] ? 2 : g.bases[0] && !g.bases[1] ? 1 : 0;
  return base && canPickoff(g, base) && r() < 0.14 ? base : 0;
}
function cpuSwing(g, p, r = Math.random) {
  const d = DIFF[g.diff], f = p.fx, read = f.peek || f.eagle;
  const sl = d.loc * (f.fog ? 1.5 : 1) * (f.blind ? 1.6 : 1) * (read ? 0.35 : 1) * (f.tstop ? 0.4 : 1);
  const px = p.ex + gauss(r) * sl, py = p.ey + gauss(r) * sl * 0.9;
  const inZ = Math.abs(px) <= p.zs + 0.08 && Math.abs(py) <= p.zs + 0.08;
  let pr = inZ ? 0.68 : d.chase;
  if (g.strikes === 2) pr += inZ ? 0.2 : 0.14;
  if (g.balls === 3 && g.strikes < 2) pr *= inZ ? 0.85 : 0.3;
  if (read && !p.strike) pr *= 0.2;
  if (r() >= pr) return { sw: false };
  let bias = 0; const sitFB = r() < 0.55;
  if (!(f.peek || f.hint || f.tstop)) { if (sitFB && p.type !== 'FB') bias = -0.032; if (!sitFB && p.type === 'FB') bias = 0.028; }
  return { sw: true, dt: bias + gauss(r) * d.t * (f.fog ? 1.4 : 1) * (f.tstop ? 0.5 : 1), cx: clamp(px, -1.6, 1.6), cy: clamp(py, -1.6, 1.6) };
}
// the CPU in the field: the throw that does best against both run and hold (it can't see the runners' choice)
function cpuThrow(g, r = Math.random) {
  if (!g.pend) return 1;
  const noise = (1 - DIFF[g.diff].q) * 1.6, plans = [plan(g, 0), plan(g, 1)];
  let best = 1, bv = -1e9;
  for (let base = 1; base <= 4; base++) {
    let v = 0; for (const rs of plans) v += expect(g, rs, base, (o) => o.outs - o.runs * 1.2);
    v += (r() - 0.5) * noise; if (v > bv) { bv = v; best = base; }
  }
  return best;
}
// the CPU on the bases: run for it when it pays off against a mostly smart throw
function cpuGo(g, r = Math.random) {
  if (!g.pend) return 0;
  const val = (go) => { const rs = plan(g, go), vs = [1, 2, 3, 4].map((base) => expect(g, rs, base, (o) => o.runs - o.outs * 0.9 + o.adv * 0.12)); return 0.6 * Math.min(...vs) + 0.4 * vs.reduce((a, b) => a + b) / 4; };
  return val(1) + (r() - 0.5) * 0.3 > val(0) ? 1 : 0;
}
// the CPU's card for this moment (or null); call once per pitch while it's waiting
function cpuCard(g, s, r = Math.random) {
  if (g.used[s] || g.over) return null;
  let bestC = null, bv = 0;
  for (const id of g.hands[s]) { if (canPlay(g, s, id)) continue; const v = CARD[id].ai(g, s); if (v > bv) { bv = v; bestC = id; } }
  if (!bestC || r() >= bv * DIFF[g.diff].card * 0.45) return null;
  return { id: bestC, choice: r() < 0.6 ? 'L' : 'R' };
}

const WB = { ZW, ZB, ZT, ZH, ZC, BALL, BASE, WALL, BASES, TEAMS, ROSTERS, PITCHES, DIFF, CARDS, CARD, RELEASE, POS, OF, IF,
  clamp, mul, gauss, newGame, deal, canPlay, playCard, pitch, pitchPos, resolve, flight, fenceR, fielders, cpuPitch, cpuSwing, cpuCard,
  batSide, fldSide, batter, pitcher, has, runners, endHalf, snap, decide, plan, outcome, choices, cpuThrow, cpuGo, canSteal, setSteal, canPickoff, pickoff, cpuSteal, cpuPickoff };
if (typeof module !== 'undefined') module.exports = WB; else window.WB = WB;
})();
