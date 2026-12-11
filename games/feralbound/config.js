// PROTOTYPE - NOT FOR PRODUCTION
// Question: does the transform moment make you want one more match?
// Date: 2026-12-10
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// Frames are 1/60 s simulation steps. Distances are metres (a fighter is about 1.8 m tall).
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- Match ----
  roundTime: { value: 60, min: 20, max: 99, step: 1 },          // seconds per round
  roundsToWin: { value: 2, min: 1, max: 3, step: 1 },           // best of 3
  arenaHalf: { value: 7.5, min: 5, max: 12, step: 0.5 },        // m from centre to each wall

  // ---- Movement ----
  gravity: { value: 24, min: 10, max: 40, step: 1 },            // m/s²
  jumpSpeed: { value: 8.2, min: 5, max: 12, step: 0.1 },        // m/s up
  jumpForward: { value: 3.2, min: 0, max: 6, step: 0.1 },       // m/s sideways on a diagonal jump
  backWalkMul: { value: 0.8, min: 0.4, max: 1, step: 0.05 },    // back-walk speed vs forward
  dashSpeed: { value: 9, min: 4, max: 16, step: 0.5 },          // m/s, double-tap a direction
  dashFrames: { value: 12, min: 6, max: 24, step: 1 },
  inputBuffer: { value: 8, min: 0, max: 16, step: 1 },          // frames a press waits for the move to end

  // ---- Damage, combos, juggles ----
  comboScaleStep: { value: 0.1, min: 0, max: 0.25, step: 0.01 },// each combo hit does this much less
  comboScaleMin: { value: 0.4, min: 0.1, max: 1, step: 0.05 },
  juggleLimit: { value: 5, min: 1, max: 10, step: 1 },          // air hits before the target falls out
  juggleBounce: { value: 5.6, min: 2, max: 9, step: 0.1 },      // m/s up when a juggled target is hit
  juggleGravityGain: { value: 0.12, min: 0, max: 0.5, step: 0.01 }, // more fall per juggle hit
  downFrames: { value: 42, min: 10, max: 90, step: 1 },         // lying after a knockdown
  wakeInvuln: { value: 12, min: 0, max: 30, step: 1 },
  throwTechWindow: { value: 10, min: 0, max: 20, step: 1 },     // frames to press throw and break free

  // ---- Beast ----
  meterOnHit: { value: 0.16, min: 0, max: 0.5, step: 0.01 },    // meter per damage dealt
  meterOnHurt: { value: 0.12, min: 0, max: 0.5, step: 0.01 },    // meter per damage taken
  meterOnBlock: { value: 2.5, min: 0, max: 10, step: 0.5 },     // meter for each blocked hit
  transformFrames: { value: 54, min: 20, max: 120, step: 1 },   // invulnerable transform
  transformHeal: { value: 0.08, min: 0, max: 0.3, step: 0.01 }, // share of max health restored
  transformPush: { value: 7, min: 0, max: 14, step: 0.5 },      // m/s shove on a nearby rival
  beastSpeedMul: { value: 1.3, min: 1, max: 2, step: 0.05 },
  beastDamageMul: { value: 1.4, min: 1, max: 2.5, step: 0.05 },
  beastReachMul: { value: 1.25, min: 1, max: 1.8, step: 0.05 },
  beastDrainPerDamage: { value: 0.24, min: 0.05, max: 1, step: 0.01 }, // form lost per damage taken
  beastDrainPerSecond: { value: 1.6, min: 0, max: 6, step: 0.1 },      // form fades on its own
  beastSpecialCost: { value: 12, min: 0, max: 40, step: 1 },    // form spent on the beast special

  // ---- Juice ----
  hitstopLight: { value: 4, min: 0, max: 12, step: 1 },          // frames frozen on contact
  hitstopHeavy: { value: 8, min: 0, max: 20, step: 1 },
  hitstopKO: { value: 30, min: 0, max: 60, step: 1 },
  shakeLight: { value: 0.05, min: 0, max: 0.4, step: 0.01 },     // m of camera shake
  shakeHeavy: { value: 0.16, min: 0, max: 0.6, step: 0.01 },
  transformSlowmo: { value: 0.3, min: 0.1, max: 1, step: 0.05 },// game speed during the transform
  koSlowmo: { value: 0.25, min: 0.1, max: 1, step: 0.05 },

  // ---- CPU rival, by level 1 / 2 / 3 ----
  cpuReact1: { value: 22, min: 4, max: 40, step: 1 },           // frames before it sees your move
  cpuReact2: { value: 15, min: 4, max: 40, step: 1 },
  cpuReact3: { value: 9, min: 4, max: 40, step: 1 },
  cpuBlock1: { value: 0.22, min: 0, max: 1, step: 0.01 },       // chance it blocks a move it saw
  cpuBlock2: { value: 0.45, min: 0, max: 1, step: 0.01 },
  cpuBlock3: { value: 0.7, min: 0, max: 1, step: 0.01 },
  cpuAggro1: { value: 0.35, min: 0, max: 1, step: 0.01 },       // how often it starts an attack
  cpuAggro2: { value: 0.55, min: 0, max: 1, step: 0.01 },
  cpuAggro3: { value: 0.75, min: 0, max: 1, step: 0.01 },
  cpuTech: { value: 0.35, min: 0, max: 1, step: 0.01 },         // chance to break a throw (levels 2+)

  // ---- Score (Arcade and Survival) ----
  scoreWin: { value: 1000, min: 0, max: 5000, step: 50 },
  scoreComboHit: { value: 15, min: 0, max: 100, step: 1 },      // × hits² per combo
  scoreBeastKO: { value: 500, min: 0, max: 2000, step: 50 },
  scorePerfect: { value: 1500, min: 0, max: 5000, step: 50 },
  survivalHeal: { value: 0.35, min: 0, max: 1, step: 0.05 },    // health back between survival fights
};

// Move frame data. dmg in health points (fighters have about 1000); reach and hy/hh in metres
// in front of / above the fighter's feet; push and launch in m/s; level: mid, low or high.
window.MOVES = {
  jab:     { startup: 5,  active: 3, recovery: 9,  dmg: 32, hitstun: 15, blockstun: 10, push: 1.6, reach: 0.95, hy: 1.45, hh: 0.3, level: 'mid', pose: 'jab', sfx: 'light' },
  jab2:    { startup: 5,  active: 3, recovery: 10, dmg: 30, hitstun: 16, blockstun: 10, push: 1.8, reach: 0.95, hy: 1.4, hh: 0.3, level: 'mid', pose: 'jab2', sfx: 'light' },
  rush:    { startup: 8,  active: 4, recovery: 17, dmg: 58, hitstun: 22, blockstun: 14, push: 5.0, reach: 1.15, hy: 1.3, hh: 0.35, level: 'mid', pose: 'rush', sfx: 'heavy', lunge: 3 },
  heavy:   { startup: 12, active: 4, recovery: 20, dmg: 78, hitstun: 22, blockstun: 16, push: 3.2, reach: 1.3, hy: 1.15, hh: 0.4, level: 'mid', pose: 'heavy', sfx: 'heavy' },
  launcher:{ startup: 9,  active: 4, recovery: 22, dmg: 55, hitstun: 30, blockstun: 14, push: 0.8, reach: 1.0, hy: 1.4, hh: 0.5, level: 'mid', pose: 'launcher', sfx: 'heavy', launch: 9.5 },
  lowjab:  { startup: 5,  active: 3, recovery: 9,  dmg: 22, hitstun: 14, blockstun: 9, push: 1.4, reach: 0.95, hy: 0.4, hh: 0.3, level: 'low', pose: 'lowjab', sfx: 'light' },
  sweep:   { startup: 11, active: 4, recovery: 23, dmg: 62, hitstun: 26, blockstun: 16, push: 1.5, reach: 1.4, hy: 0.25, hh: 0.25, level: 'low', pose: 'sweep', sfx: 'heavy', knockdown: true },
  airJ:    { startup: 4,  active: 9, recovery: 6,  dmg: 36, hitstun: 18, blockstun: 12, push: 1.6, reach: 0.9, hy: 0.7, hh: 0.45, level: 'high', pose: 'airJ', sfx: 'light', air: true },
  airK:    { startup: 8,  active: 6, recovery: 10, dmg: 62, hitstun: 22, blockstun: 16, push: 2.0, reach: 1.05, hy: 0.6, hh: 0.5, level: 'high', pose: 'airK', sfx: 'heavy', air: true, spike: true },
  throw:   { startup: 4,  active: 3, recovery: 24, dmg: 100, reach: 0.9, hy: 1.1, hh: 0.6, level: 'throw', pose: 'throw', sfx: 'heavy' },
};

// The roster. Every name, look and move here is original to this game.
// hp: health · walk: m/s · dmgMul: damage dealt · special: forward+K · beastSpecial: I in beast form.
window.FIGHTERS = [
  { id: 'brann', name: 'Brann Holt', beast: 'Ironhorn', kind: 'rhino', color: 0xd9622b, alt: 0x7fae3a,
    hp: 1100, walk: 2.9, dmgMul: 1.1, jumpMul: 0.92,
    blurb: 'Rooftop bruiser. Slow, sturdy, hits like a truck.',
    special: { name: 'Shoulder Bash', startup: 14, active: 8, recovery: 18, dmg: 85, hitstun: 26, blockstun: 16, push: 6, reach: 1.1, hy: 1.3, hh: 0.5, level: 'mid', pose: 'bash', sfx: 'heavy', lunge: 7, armor: 1, knockdown: true },
    beastSpecial: { name: 'Horn Rush', startup: 10, active: 26, recovery: 18, dmg: 120, hitstun: 30, blockstun: 18, push: 2, reach: 1.3, hy: 1.2, hh: 0.6, level: 'mid', pose: 'charge', sfx: 'heavy', lunge: 11, armor: 2, launch: 8.5 } },
  { id: 'coralie', name: 'Coralie Moss', beast: 'Riptide', kind: 'shark', color: 0x23b5a8, alt: 0x3f6fe0,
    hp: 950, walk: 3.5, dmgMul: 0.95, jumpMul: 1,
    blurb: 'Harbour rusher. Fast hands, never lets up.',
    special: { name: 'Tide Spin', startup: 11, active: 5, recovery: 18, dmg: 70, hitstun: 30, blockstun: 14, push: 1.2, reach: 1.25, hy: 1.3, hh: 0.45, level: 'mid', pose: 'spin', sfx: 'heavy', lunge: 2.5, launch: 8 },
    beastSpecial: { name: 'Frenzy Bite', startup: 8, active: 22, recovery: 16, dmg: 34, hitstun: 20, blockstun: 10, push: 0.6, reach: 1.25, hy: 1.3, hh: 0.5, level: 'mid', pose: 'bite', sfx: 'bite', lunge: 6, hits: 4, hitEvery: 6, launchLast: 8.5 } },
  { id: 'sable', name: 'Sable Ito', beast: 'Nightsting', kind: 'scorpion', color: 0x8a4fd8, alt: 0xd8b13a,
    hp: 1000, walk: 3.1, dmgMul: 1, jumpMul: 1,
    blurb: 'Patient duellist. Low slides and long reach.',
    special: { name: 'Low Slide', startup: 10, active: 10, recovery: 20, dmg: 66, hitstun: 26, blockstun: 16, push: 1.5, reach: 1.1, hy: 0.25, hh: 0.3, level: 'low', pose: 'slide', sfx: 'heavy', lunge: 7.5, knockdown: true },
    beastSpecial: { name: 'Tail Lance', startup: 12, active: 5, recovery: 18, dmg: 90, hitstun: 30, blockstun: 16, push: -3.5, reach: 2.7, hy: 1.4, hh: 0.5, level: 'mid', pose: 'sting', sfx: 'sting', venom: 4 } },
  { id: 'wren', name: 'Wren Halloway', beast: 'Hollowgale', kind: 'owl', color: 0xe8f2ff, alt: 0xff7ab0,
    hp: 900, walk: 3.4, dmgMul: 1, jumpMul: 1.15,
    blurb: 'Acrobat. Strikes from above, juggles for days.',
    special: { name: 'Hop Kick', startup: 13, active: 6, recovery: 14, dmg: 64, hitstun: 22, blockstun: 14, push: 2.2, reach: 1.1, hy: 1.4, hh: 0.5, level: 'high', pose: 'hop', sfx: 'heavy', lunge: 3.5, hop: 5.5 },
    beastSpecial: { name: 'Talon Dive', startup: 16, active: 20, recovery: 16, dmg: 110, hitstun: 30, blockstun: 18, push: 2.5, reach: 1.0, hy: 0.5, hh: 0.8, level: 'high', pose: 'dive', sfx: 'heavy', dive: true, knockdown: true } },
];
