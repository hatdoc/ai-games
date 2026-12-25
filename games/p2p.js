// The connection between two players in a room (Crater Clash, Dojo Duel, Doodle Brawl, Memory Duel, Trap Card Baseball). Direct (WebRTC) when their
// networks allow it. Phone data, offices and schools often don't, so after a few seconds the same messages go through Firebase's live database
// instead (free plan: it stops at its limit, it never bills). Jampede has its own version of this for eight players.
//   const peer = { pc, r, u }; link(peer, { app, host, code, two, ask, onmsg, onopen, onclose })
// two: the game also uses the lossy channel "u". ask(key): the guest writes sig[me].w = key in the room doc. onclose(wasOpen): the other player is gone.
// The game calls peer.bind() when a channel arrives, peer.heed(room.sig) on every room change, and peer.pc.close() to leave.
const SDK = 'https://www.gstatic.com/firebasejs/12.19.0/firebase-database.js', BASE = 'https://hatdoc-blog-1048-default-rtdb.asia-southeast1.firebasedatabase.app';
const DIRECT = 7000, GIVE_UP = 60000, BLIP = 7000; // ms: try a direct line, wait for the friend (their phone may be asleep in another app), ride out a Wi-Fi hiccup
let using = 0; // relays in use, so the database line is only open while one is needed

export function link(peer, o) {
  const pc = peer.pc; let open = false, over = false, relay = false, fall, blip, stop = null;
  const end = () => { over = true; clearTimeout(fall); clearTimeout(limit); clearTimeout(blip); stop?.(); stop = null; try { pc.close(); } catch { /* already closed */ } };
  const lost = () => { if (over) return; end(); o.onclose(open); };
  const limit = setTimeout(() => !open && lost(), GIVE_UP);
  const up = () => { if (open || over) return; open = true; clearTimeout(fall); clearTimeout(limit); o.onopen(); };
  const direct = () => { if (!relay && peer.r?.readyState === 'open' && (!o.two || peer.u?.readyState === 'open')) up(); };
  peer.pc = { close: end };
  peer.bind = () => {
    for (const c of [peer.r, peer.u]) if (c && !c.onmessage) { c.onmessage = (e) => { if (!relay && !over) o.onmsg(e.data); }; c.onopen = direct; c.onclose = () => !relay && open && lost(); }
    direct();
  };
  const goRelay = () => { if (relay || open || over) return; const key = Array.from(crypto.getRandomValues(new Uint8Array(10)), (x) => 'abcdefghijklmnopqrstuvwxyz234567'[x & 31]).join(''); o.ask(key); via(key); };
  pc.addEventListener('connectionstatechange', () => {
    const s = pc.connectionState; clearTimeout(blip); if (relay || over) return;
    if (!open) { if (s === 'failed' && !o.host) goRelay(); return; } // the host waits: the guest asks for the relay
    if (s === 'failed' || s === 'closed') lost(); else if (s === 'disconnected') blip = setTimeout(lost, BLIP);
  });
  peer.heed = (sig) => {
    if (over || relay) return;
    if (o.host) { const w = Object.values(sig || {}).find((s) => s.w)?.w; if (w) via(w); }
    else if (!fall && Object.values(sig || {}).some((s) => s.a)) fall = setTimeout(goRelay, DIRECT); // the host has answered, so a direct line should be up soon
  };

  // relay/jampede/<code>/<key> (the path the database rules allow) holds, for h(ost) and g(uest): "on" (still here), "r" (a queue; the reader
  // deletes) and "u" (the latest state, overwritten).
  async function via(key) {
    relay = true; open = false; clearTimeout(fall); try { pc.close(); } catch { /* already closed */ }
    const [my, their] = o.host ? ['h', 'g'] : ['g', 'h'], quiet = () => {};
    try {
      const D = await import(SDK); if (over) return;
      const base = D.getDatabase(o.app, BASE), root = D.ref(base, `relay/jampede/${o.code}/${key}`), at = (k) => D.child(root, k), off = []; let seen = false, last = 0, next = null, timer = 0;
      using++; D.goOnline(base);
      stop = () => { clearTimeout(timer); off.forEach((f) => f()); D.remove(root).catch(quiet).finally(() => { if (!--using) D.goOffline(base); }); };
      const chan = (send) => ({ get readyState() { return open && !over ? 'open' : 'closed'; }, send });
      peer.r = chan((s) => { D.set(D.push(at(my + 'r')), s).catch((e) => console.warn('relay', e)); });
      const flush = () => { timer = 0; last = performance.now(); D.set(at(my + 'u'), next).catch(quiet); };
      if (o.two) peer.u = chan((s) => { next = s; if (!timer) timer = setTimeout(flush, Math.max(0, 40 - (performance.now() - last))); }); // the newest state, 25 times a second
      await D.onDisconnect(root).remove(); if (over) return; await D.set(at(my + 'on'), true); if (over) return;
      const take = (s) => typeof s === 'string' && !over && o.onmsg(s);
      off.push(D.onValue(at(their + 'on'), (s) => { if (!s.val()) return seen && lost(); seen = true; up(); }, quiet));
      off.push(D.onChildAdded(at(their + 'r'), (s) => { D.remove(s.ref).catch(quiet); take(s.val()); }, quiet), D.onValue(at(their + 'u'), (s) => take(s.val()), quiet));
    } catch (e) { console.warn('relay', e); lost(); }
  }
  peer.bind();
}
