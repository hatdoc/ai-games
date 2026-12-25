// Jampede rooms. A Firestore doc lists the room and carries the WebRTC handshake; everything else goes straight between the players, or through a free relay when their networks won't allow that.
// The host talks to each guest (a star): channel "r" is reliable (lobby, events), "u" is not (inputs, snapshots).
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js';
import { getFirestore, doc, onSnapshot, runTransaction, collection, query, where, orderBy, limit } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] };
const app = initializeApp({ apiKey: 'AIzaSyDz5J34ahi7fP48CU2cPrp1FNmqK-20D5E', authDomain: 'hatdoc-blog-1048.firebaseapp.com', projectId: 'hatdoc-blog-1048' }), db = getFirestore(app);
const ROOMS = 'jampede', ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', MAX = 8, FRESH = 180e3;
const rid = (n, a = ALPHA) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (x) => a[x % a.length]).join('');
const me = rid(10, 'abcdefghijklmnopqrstuvwxyz23456789'); // fresh per tab, so two tabs can meet
const st = { on: false, host: false, code: '', me }, peers = new Map(), answering = new Set(), gone = new Set(); let unsub = null, beat = 0;
const N = (window.NET = { st });
const gathered = (pc) => new Promise((res) => { if (pc.iceGatheringState === 'complete') return res(); const t = setTimeout(res, 2500); pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && (clearTimeout(t), res())); });
async function mutate(code, fn) { try { await runTransaction(db, async (t) => { const ref = doc(db, ROOMS, code), s = await t.get(ref); if (!s.exists()) return; const r = fn(s.data()); if (r) t.set(ref, r); }); return true; } catch (e) { console.warn('room', e); return false; } }
function drop(pid) { const p = peers.get(pid); if (!p) return; peers.delete(pid); gone.add(pid); clearTimeout(p.limit); clearTimeout(p.fall); p.end?.(); try { p.pc?.close(); } catch { /* already closed */ } if (!st.on) return; if (st.host) { mutate(st.code, (r) => { delete r.players[pid]; delete r.sig[pid]; return r; }); if (p.open) N.ondrop?.(pid); } else { N.onclose?.(p.open ? 'The host left the room.' : "Couldn't connect to that host. Try again in a moment."); N.leave(); } }
const take = (pid, d) => { if (typeof d !== 'string' || d.length > 60000) return; let m; try { m = JSON.parse(d); } catch { return; } if (m && typeof m === 'object') N.onmsg?.(pid, m); };

// Some networks refuse direct connections. Then the same messages go through Firebase's live database (free plan: it stops at its limit, it never
// bills). The guest asks for it by setting sig.w in the room doc. relay/jampede/<code>/<guest> holds, for h(ost) and g(uest): "on" (still here),
// "r" (a queue; the reader deletes) and "u" (the latest input or snapshot, overwritten).
let live = null; // the database code, loaded the first time it is needed
function askRelay(host) { if (peers.get(host)?.relay) return; mutate(st.code, (r) => { if (!r.sig[me]) return null; r.sig[me].w = 1; return r; }); viaRelay(host); }
async function viaRelay(pid) {
  if (!peers.has(pid) && peers.size >= MAX - 1) return;
  const p = peers.get(pid) || {}, code = st.code, [my, their] = st.host ? ['h', 'g'] : ['g', 'h']; if (p.open || p.relay) return; p.relay = true; peers.set(pid, p);
  try { p.pc?.close(); } catch { /* already closed */ } clearTimeout(p.limit); clearTimeout(p.fall); p.limit = setTimeout(() => !p.open && drop(pid), 20000);
  try {
    const D = await (live ||= import('https://www.gstatic.com/firebasejs/12.19.0/firebase-database.js')); if (peers.get(pid) !== p) return;
    const base = D.getDatabase(app, 'https://hatdoc-blog-1048-default-rtdb.asia-southeast1.firebasedatabase.app'), root = D.ref(base, `relay/jampede/${code}/${st.host ? pid : me}`), at = (k) => D.child(root, k), quiet = () => {}, off = []; let seen = false;
    const chan = (send) => ({ get readyState() { return p.open && peers.get(pid) === p ? 'open' : 'closed'; }, bufferedAmount: 0, send });
    D.goOnline(base); p.end = () => { off.forEach((f) => f()); D.remove(root).catch(quiet).finally(() => { if (![...peers.values()].some((q) => q.relay)) D.goOffline(base); }); };
    let last = 0, waiting = 0; p.r = chan((s) => { D.set(D.push(at(my + 'r')), s).catch(quiet); });
    p.u = chan((s) => { const now = performance.now(); if (now - last < 25 || waiting > 16) return; last = now; waiting++; D.set(at(my + 'u'), s).catch(quiet).finally(() => { waiting--; }); }); // up to 30 a second; skips when the line is slow
    await D.onDisconnect(root).remove(); if (peers.get(pid) !== p) return; await D.set(at(my + 'on'), true); if (peers.get(pid) !== p) return p.end();
    off.push(D.onValue(at(their + 'on'), (s) => { if (!s.val()) return seen && drop(pid); seen = true; if (!p.open) { p.open = true; clearTimeout(p.limit); N.onjoin?.(pid); } }, quiet));
    off.push(D.onChildAdded(at(their + 'r'), (s) => { D.remove(s.ref).catch(quiet); take(pid, s.val()); }, quiet), D.onValue(at(their + 'u'), (s) => s.val() && take(pid, s.val()), quiet));
  } catch (e) { console.warn('relay', e); live = null; if (peers.get(pid) === p) drop(pid); }
}
function wire(pid, p) {
  const ready = () => { if (p.r?.readyState === 'open' && p.u?.readyState === 'open' && !p.open) { p.open = true; clearTimeout(p.limit); clearTimeout(p.fall); N.onjoin?.(pid); } };
  for (const c of [p.r, p.u]) { if (!c || c.wired) continue; c.wired = true; c.onmessage = (e) => take(pid, e.data); c.onopen = ready; c.onclose = () => p.open && !p.relay && drop(pid); }
  p.pc.onconnectionstatechange = () => { const s = p.pc.connectionState; if (p.relay) return; if (!p.open) { if (s === 'failed' && !st.host) askRelay(pid); return; } if (s === 'failed' || s === 'closed') drop(pid); else if (s === 'disconnected') setTimeout(() => p.pc.connectionState === 'disconnected' && drop(pid), 5000); };
  p.limit = p.limit || setTimeout(() => !p.open && drop(pid), 20000); ready();
}
N.send = (m, un, to) => { const s = JSON.stringify(m); for (const [id, p] of peers) if (p.open && (!to || to === id)) { const c = un ? p.u : p.r; if (c.readyState === 'open' && (!un || c.bufferedAmount < 60000)) c.send(s); } };
N.kick = drop; N.viaRelay = () => [...peers.values()].some((p) => p.relay);
N.create = async (info) => { // info: { name, pub, map, mode }
  await N.leave();
  for (let i = 0; i < 5; i++) {
    const code = rid(5), ref = doc(db, ROOMS, code), now = Date.now(); let ok = false;
    try { await runTransaction(db, async (t) => { const s = await t.get(ref); if (s.exists() && now - s.data().created < 7200e3) return; t.set(ref, { code, name: info.name, pub: info.pub, map: info.map, mode: info.mode, created: now, live: now, host: me, phase: 'lobby', players: { [me]: 1 }, sig: {} }); ok = true; }); } catch (e) { console.warn(e); return ''; }
    if (!ok) continue;
    Object.assign(st, { on: true, host: true, code }); location.hash = code;
    unsub = onSnapshot(ref, (s) => { const r = s.data(); if (r) for (const [pid, g] of Object.entries(r.sig)) { if (!g.w) gone.delete(pid); if (g.w && !gone.has(pid)) viaRelay(pid); else if (g.o && !g.a) answer(pid, g.o); } });
    beat = setInterval(() => N.update({}), 60e3); return code;
  }
  return '';
};
N.update = (o) => { if (st.on && st.host) mutate(st.code, (r) => Object.assign(r, o, { live: Date.now() })); };
async function answer(pid, sdp) {
  if (answering.has(pid) || peers.has(pid) || peers.size >= MAX - 1) return; answering.add(pid); let p;
  try {
    const code = st.code, pc = new RTCPeerConnection(ICE); p = { pc }; peers.set(pid, p);
    pc.ondatachannel = (e) => { if (e.channel.label === 'r' || e.channel.label === 'u') { p[e.channel.label] = e.channel; wire(pid, p); } }; wire(pid, p);
    await pc.setRemoteDescription({ type: 'offer', sdp }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
    await mutate(code, (r) => { if (!r.sig[pid]) return null; r.sig[pid] = { a: pc.localDescription.sdp, w: r.sig[pid].w || 0 }; return r; });
  } catch (e) { if (!p?.relay) { console.warn(e); drop(pid); } }
  answering.delete(pid);
}
N.join = async (code) => { // '' when the handshake is under way, otherwise why not
  await N.leave();
  const ref = doc(db, ROOMS, code), pc = new RTCPeerConnection(ICE), p = { pc, r: pc.createDataChannel('r'), u: pc.createDataChannel('u', { ordered: false, maxRetransmits: 0 }) };
  let why = 'No room with that code.', host = '';
  try {
    await pc.setLocalDescription(await pc.createOffer()); await gathered(pc);
    await runTransaction(db, async (t) => {
      const s = await t.get(ref), r = s.exists() ? s.data() : null; host = ''; if (!r || Date.now() - r.live > FRESH * 2 || !r.players[r.host]) return;
      if (r.phase !== 'lobby') { why = 'That match has already started. Try again when it ends.'; return; }
      if (Object.keys(r.players).length >= MAX) { why = 'That room is full.'; return; }
      r.players[me] = 1; r.sig[me] = { o: pc.localDescription.sdp }; t.set(ref, r); host = r.host;
    });
  } catch (e) { console.warn(e); why = "Couldn't reach the room list. Check your connection."; host = ''; }
  if (!host) { pc.close(); return why; }
  Object.assign(st, { on: true, host: false, code }); location.hash = code; peers.set(host, p); wire(host, p); p.fall = setTimeout(() => !p.open && peers.get(host) === p && askRelay(host), 7000);
  unsub = onSnapshot(ref, async (s) => { const a = s.data()?.sig?.[me]?.a; if (a && !pc.remoteDescription && pc.signalingState === 'have-local-offer') try { await pc.setRemoteDescription({ type: 'answer', sdp: a }); } catch (e) { console.warn(e); } });
  return '';
};
N.list = (cb, err) => onSnapshot(query(collection(db, ROOMS), where('live', '>', Date.now() - FRESH), orderBy('live', 'desc'), limit(40)), (s) => cb(s.docs.map((d) => d.data()).filter((r) => r.pub && r.players?.[r.host] && Date.now() - r.live < FRESH).map((r) => ({ code: String(r.code), name: String(r.name).slice(0, 24), map: r.map | 0, mode: String(r.mode), phase: r.phase, n: Object.keys(r.players).length }))), (e) => { console.warn(e); err?.(); });
N.leave = async () => {
  if (!st.on) return; const { code, host } = st; st.on = false; st.host = false; st.code = ''; clearInterval(beat); unsub?.(); unsub = null;
  for (const p of peers.values()) { clearTimeout(p.limit); clearTimeout(p.fall); p.end?.(); try { p.pc?.close(); } catch { /* already closed */ } } peers.clear(); answering.clear(); gone.clear();
  history.replaceState(null, '', location.pathname + location.search);
  await mutate(code, (r) => { delete r.players[me]; delete r.sig[me]; if (host) { r.live = 0; r.sig = {}; } return r; });
};
addEventListener('pagehide', () => { N.leave(); });
dispatchEvent(new Event('net-ready'));
