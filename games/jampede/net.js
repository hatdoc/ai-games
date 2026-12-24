// Jampede rooms. A Firestore doc lists the room and carries the WebRTC handshake; everything else goes straight between the players.
// The host talks to each guest (a star): channel "r" is reliable (lobby, events), "u" is not (inputs, snapshots).
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js';
import { getFirestore, doc, onSnapshot, runTransaction, collection, query, where, orderBy, limit } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] };
// Adds a relay for players whose networks block direct connections. Logins last six hours; if the site can't be reached, connect directly.
let relay = null, relayAt = 0;
const ice = async () => {
  if (!relay || Date.now() - relayAt > 3600e3) try { const r = await fetch('https://rank-game.com/api/ice', { signal: AbortSignal.timeout(3000) }), s = (await r.json()).iceServers; if (r.ok && Array.isArray(s) && s.length) { relay = s; relayAt = Date.now(); } } catch (e) { console.warn('relay', e); }
  return { iceServers: [...ICE.iceServers, ...(relay || [])] };
};
const db = getFirestore(initializeApp({ apiKey: 'AIzaSyDz5J34ahi7fP48CU2cPrp1FNmqK-20D5E', authDomain: 'hatdoc-blog-1048.firebaseapp.com', projectId: 'hatdoc-blog-1048' }));
const ROOMS = 'jampede', ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', MAX = 8, FRESH = 180e3;
const rid = (n, a = ALPHA) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (x) => a[x % a.length]).join('');
const me = rid(10, 'abcdefghijklmnopqrstuvwxyz23456789'); // fresh per tab, so two tabs can meet
const st = { on: false, host: false, code: '', me }, peers = new Map(), answering = new Set(); let unsub = null, beat = 0;
const N = (window.NET = { st });
const gathered = (pc) => new Promise((res) => { if (pc.iceGatheringState === 'complete') return res(); const t = setTimeout(res, 2500); pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && (clearTimeout(t), res())); });
async function mutate(code, fn) { try { await runTransaction(db, async (t) => { const ref = doc(db, ROOMS, code), s = await t.get(ref); if (!s.exists()) return; const r = fn(s.data()); if (r) t.set(ref, r); }); return true; } catch (e) { console.warn('room', e); return false; } }
function drop(pid) { const p = peers.get(pid); if (!p) return; peers.delete(pid); try { p.pc.close(); } catch { /* already closed */ } if (!st.on) return; if (st.host) { mutate(st.code, (r) => { delete r.players[pid]; delete r.sig[pid]; return r; }); if (p.open) N.ondrop?.(pid); } else { N.onclose?.(p.open ? 'The host left the room.' : "Couldn't connect to that host. Try again, or switch one of you to another network, like a phone hotspot."); N.leave(); } }
function wire(pid, p) {
  const ready = () => { if (p.r?.readyState === 'open' && p.u?.readyState === 'open' && !p.open) { p.open = true; clearTimeout(p.limit); N.onjoin?.(pid); } };
  for (const c of [p.r, p.u]) { if (!c || c.wired) continue; c.wired = true; c.onmessage = (e) => { if (e.data.length > 60000) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m && typeof m === 'object') N.onmsg?.(pid, m); }; c.onopen = ready; c.onclose = () => drop(pid); }
  p.pc.onconnectionstatechange = () => { const s = p.pc.connectionState; if (s === 'failed' || s === 'closed') drop(pid); else if (s === 'disconnected') setTimeout(() => p.pc.connectionState === 'disconnected' && drop(pid), 5000); };
  p.limit = p.limit || setTimeout(() => !p.open && drop(pid), 20000); ready();
}
N.send = (m, un, to) => { const s = JSON.stringify(m); for (const [id, p] of peers) if (p.open && (!to || to === id)) { const c = un ? p.u : p.r; if (c.readyState === 'open' && (!un || c.bufferedAmount < 60000)) c.send(s); } };
N.kick = drop;
N.create = async (info) => { // info: { name, pub, map, mode }
  await N.leave();
  for (let i = 0; i < 5; i++) {
    const code = rid(5), ref = doc(db, ROOMS, code), now = Date.now(); let ok = false;
    try { await runTransaction(db, async (t) => { const s = await t.get(ref); if (s.exists() && now - s.data().created < 7200e3) return; t.set(ref, { code, name: info.name, pub: info.pub, map: info.map, mode: info.mode, created: now, live: now, host: me, phase: 'lobby', players: { [me]: 1 }, sig: {} }); ok = true; }); } catch (e) { console.warn(e); return ''; }
    if (!ok) continue;
    Object.assign(st, { on: true, host: true, code }); location.hash = code;
    unsub = onSnapshot(ref, (s) => { const r = s.data(); if (r) for (const [pid, g] of Object.entries(r.sig)) if (g.o && !g.a) answer(pid, g.o); });
    beat = setInterval(() => N.update({}), 60e3); return code;
  }
  return '';
};
N.update = (o) => { if (st.on && st.host) mutate(st.code, (r) => Object.assign(r, o, { live: Date.now() })); };
async function answer(pid, sdp) {
  if (answering.has(pid) || peers.has(pid) || peers.size >= MAX - 1) return; answering.add(pid);
  try {
    const code = st.code, cfg = await ice(); if (st.code !== code) return answering.delete(pid); // left the room meanwhile
    const pc = new RTCPeerConnection(cfg), p = { pc }; peers.set(pid, p);
    pc.ondatachannel = (e) => { if (e.channel.label === 'r' || e.channel.label === 'u') { p[e.channel.label] = e.channel; wire(pid, p); } }; wire(pid, p);
    await pc.setRemoteDescription({ type: 'offer', sdp }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
    await mutate(code, (r) => { if (!r.sig[pid]) return null; r.sig[pid] = { a: pc.localDescription.sdp }; return r; });
  } catch (e) { console.warn(e); drop(pid); }
  answering.delete(pid);
}
N.join = async (code) => { // '' when the handshake is under way, otherwise why not
  await N.leave();
  const ref = doc(db, ROOMS, code), pc = new RTCPeerConnection(await ice()), p = { pc, r: pc.createDataChannel('r'), u: pc.createDataChannel('u', { ordered: false, maxRetransmits: 0 }) };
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
  Object.assign(st, { on: true, host: false, code }); location.hash = code; peers.set(host, p); wire(host, p);
  unsub = onSnapshot(ref, async (s) => { const a = s.data()?.sig?.[me]?.a; if (a && !pc.remoteDescription && pc.signalingState === 'have-local-offer') try { await pc.setRemoteDescription({ type: 'answer', sdp: a }); } catch (e) { console.warn(e); } });
  return '';
};
N.list = (cb, err) => onSnapshot(query(collection(db, ROOMS), where('live', '>', Date.now() - FRESH), orderBy('live', 'desc'), limit(40)), (s) => cb(s.docs.map((d) => d.data()).filter((r) => r.pub && r.players?.[r.host] && Date.now() - r.live < FRESH).map((r) => ({ code: String(r.code), name: String(r.name).slice(0, 24), map: r.map | 0, mode: String(r.mode), phase: r.phase, n: Object.keys(r.players).length }))), (e) => { console.warn(e); err?.(); });
N.leave = async () => {
  if (!st.on) return; const { code, host } = st; st.on = false; st.host = false; st.code = ''; clearInterval(beat); unsub?.(); unsub = null;
  for (const p of peers.values()) { clearTimeout(p.limit); try { p.pc.close(); } catch { /* already closed */ } } peers.clear(); answering.clear();
  history.replaceState(null, '', location.pathname + location.search);
  await mutate(code, (r) => { delete r.players[me]; delete r.sig[me]; if (host) { r.live = 0; r.sig = {}; } return r; });
};
addEventListener('pagehide', () => { N.leave(); });
dispatchEvent(new Event('net-ready'));
