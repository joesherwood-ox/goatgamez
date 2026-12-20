// Ant Warz direct matches. No matchmaking endpoint, camera or microphone.
// During setup only, exchange the two complete descriptions by hand.
// Both transports use an ordered hello / accept / ready handshake.
(() => {
  'use strict';
  let session = null;
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const token = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => alphabet[b % 32]).join('');
  const current = r => !!r && session?.room === r;
  const connected = () => !!session?.room?.live;
  const ui = id => session.dialog.querySelector('[data-duel="' + id + '"]');
  const visible = (r) => current(r) && !r.live;

  function wire(r, type, data) {
    if (!current(r)) return false;
    try {
      const packet = JSON.stringify({ type, from:r.id, to:r.peer, data });
      if (packet.length > 61000) return false;
      if (r.bc) r.bc.postMessage(packet);
      else {
        if (r.dc?.readyState !== 'open' || r.dc.bufferedAmount > 220000) return false;
        if (new TextEncoder().encode(packet).length > Math.min(r.pc.sctp?.maxMessageSize || 64000, 64000)) return false;
        r.dc.send(packet);
      }
      return true;
    } catch { return false; }
  }

  function resetRoom() {
    const r = session?.room;
    if (!r) return;
    if (r.peer) wire(r, 'bye');
    session.room = null;
    clearInterval(r.clock);
    clearTimeout(r.iceTimeout);
    r.finishGather?.();
    r.bc?.close();
    r.dc?.close();
    r.pc?.close();
  }

  function close() {
    const s = session;
    if (!s) return;
    const live = connected();
    resetRoom();
    session = null;
    window.removeEventListener('pagehide', close);
    if (s.dialog.open) s.dialog.close();
    s.dialog.remove();
    if (live) s.hooks.onClose?.();
    else s.hooks.onCancel?.();
  }
  function failed(r, message) {
    if (!current(r)) return;
    if (r.live) return close();
    lobby();
    note(message, true);
  }

  function start(r) {
    r.live = true;
    r.last = Date.now();
    const s = session;
    s.dialog.close();
    s.dialog.remove();
    s.hooks.onConnect?.(r.host);
  }

  function receive(r, text) {
    if (!current(r) || typeof text !== 'string' || text.length > 61000) return;
    let p;
    try { p = JSON.parse(text); } catch { return; }
    if (!p || !/^[A-Z2-9]{12}$/.test(p.from) || p.from === r.id ||
        (p.to !== r.id && !(p.type === 'hello' && p.to === null)) ||
        (r.peer && p.from !== r.peer)) return;
    if (!r.live && p.type === 'hello' && r.host) {
      r.peer = p.from;
      r.last = Date.now();
      wire(r, 'accept');
      return;
    }
    if (!r.live && p.type === 'accept' && !r.host) {
      r.peer = p.from;
      if (wire(r, 'ready')) start(r);
      return;
    }
    if (p.from !== r.peer) return;
    if (p.type === 'bye') return failed(r, 'Your opponent left the room. Start a new duel to reconnect.');
    if (!r.live && p.type === 'ready' && r.host) return start(r);
    if (!r.live) return;
    r.last = Date.now();
    if (p.type === 'game' && p.data && typeof p.data === 'object') session.hooks.onMessage?.(p.data);
  }

  function begin(host) {
    resetRoom();
    const r = { host, id:token(12), peer:null, live:false, last:0, sent:0 };
    session.room = r;
    r.clock = setInterval(() => {
      if (!current(r)) return;
      const now = Date.now();
      if (r.live) {
        if (now - r.last > 90000) return close();
        if (now - r.sent > 5000) { r.sent = now; wire(r, 'ping'); }
      } else {
        if (r.last && now - r.last > (r.bc ? 18000 : 35000)) {
          return failed(r, r.bc ? 'Room unavailable. Check the code and use two windows of the same browser profile.'
            : 'Could not connect. Try a new invitation on the same Wi-Fi.');
        }
        if (!r.host && (r.bc || r.dc?.readyState === 'open')) wire(r, 'hello');
      }
    }, 1250);
    return r;
  }

  function local(host, code) {
    const r = begin(host);
    try {
      r.bc = new BroadcastChannel('aw-duel1-' + code);
      r.bc.onmessage = e => receive(r, e.data);
      if (host) {
        output('Room code', code, true);
        note('Waiting for the second window to join…');
      } else {
        r.last = Date.now();
        note('Looking for your opponent…');
        wire(r, 'hello');
      }
    } catch { failed(r, 'This window cannot share a room. Try the two-device option.'); }
  }

  function decode(code, type) {
    const clean = code.replace(/\s/g, '');
    const lead = type === 'offer' ? 'AW1I-' : 'AW1R-';
    if (clean.length > 48000 || !clean.startsWith(lead)) throw Error();
    const sdp = new TextDecoder().decode(Uint8Array.from(atob(clean.slice(5)), v => v.charCodeAt(0)));
    if (!sdp.startsWith('v=0') || !/^m=application .*webrtc-datachannel/m.test(sdp) ||
        (sdp.match(/^m=/gm) || []).length !== 1 || !/^a=candidate:/m.test(sdp)) throw Error();
    return { type, sdp };
  }

  async function gather(r) {
    if (r.pc.iceGatheringState !== 'complete') {
      await new Promise(resolve => {
        r.finishGather = resolve;
        r.iceTimeout = setTimeout(resolve, 6500);
        r.pc.onicegatheringstatechange = () => { if (r.pc.iceGatheringState === 'complete') resolve(); };
      });
      clearTimeout(r.iceTimeout);
    }
    if (!visible(r)) return;
    const sdp = r.pc.localDescription.sdp;
    if (!/^a=candidate:/m.test(sdp)) {
      failed(r, 'No local network route found. Try another browser or the same-browser option.');
      return;
    }
    const code = (r.host ? 'AW1I-' : 'AW1R-') + btoa(String.fromCharCode(...new TextEncoder().encode(sdp)));
    output(r.host ? 'Your invite' : 'Your reply', code);
    if (r.host) {
      input('Opponent’s reply', 'Paste reply code', 'Connect', complete);
      note('Send your invite, then enter the reply you receive.');
    } else note('Send your reply code to the host. The match starts once they connect.');
  }

  function attach(r, channel) {
    if (!current(r) || r.dc || channel.label !== 'aw-duel1') { channel.close(); return; }
    r.dc = channel;
    channel.onmessage = e => receive(r, e.data);
    channel.onopen = () => {
      if (!visible(r)) return;
      r.last = Date.now();
      if (!r.host) wire(r, 'hello');
    };
    channel.onclose = channel.onerror = () => failed(r, 'Connection closed. Start a new duel to try again.');
  }

  async function direct(host, offer) {
    const r = begin(host);
    note('Preparing your ' + (host ? 'invite' : 'reply') + '…');
    try {
      const pc = r.pc = new RTCPeerConnection({ iceServers: [] });
      pc.onconnectionstatechange = pc.oniceconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.iceConnectionState === 'failed') {
          failed(r, 'Connection blocked. Try a new invitation on the same Wi-Fi.');
        }
      };
      if (host) {
        attach(r, pc.createDataChannel('aw-duel1', { ordered:true }));
        await pc.setLocalDescription(await pc.createOffer());
      } else {
        pc.ondatachannel = e => attach(r, e.channel);
        await pc.setRemoteDescription(offer);
        await pc.setLocalDescription(await pc.createAnswer());
      }
      await gather(r);
    } catch { failed(r, 'Could not set up the direct connection. Try the same-browser option.'); }
  }

  async function complete(text, button) {
    const r = session.room;
    let answer;
    try { answer = decode(text, 'answer'); }
    catch { note('Paste the entire reply code, starting with AW1R-.', true); return; }
    button.disabled = true;
    note('Connecting to your opponent…');
    try {
      await r.pc.setRemoteDescription(answer);
      if (visible(r)) r.last = Date.now();
    } catch { failed(r, 'That reply did not match this invitation. Try again with new codes.'); }
  }

  // No network or user-provided data is inserted as HTML.
  function note(text, error = false) {
    const status = ui('status');
    status.textContent = text;
    status.classList.toggle('awduel-error', error);
  }
  function output(label, value, short = false) {
    const panel = ui('controls');
    panel.innerHTML = '<label for="awduel-out"></label><div class="awduel-line"><input id="awduel-out" readonly spellcheck="false"><button type="button">Copy</button></div>';
    panel.querySelector('label').textContent = label;
    const field = panel.querySelector('input'), button = panel.querySelector('button');
    field.value = value;
    if (short) field.className = 'awduel-short';
    field.onclick = () => field.select();
    button.onclick = async () => {
      field.select();
      try { await navigator.clipboard.writeText(value); button.textContent = 'Copied'; }
      catch {
        if (document.execCommand?.('copy')) button.textContent = 'Copied';
        else if (button.isConnected) note('Select and copy the complete code manually.');
      }
    };
  }
  function input(label, hint, action, callback) {
    const form = document.createElement('form');
    form.innerHTML = '<label for="awduel-in"></label><div class="awduel-line"><input id="awduel-in" autocomplete="off" autocorrect="off" spellcheck="false" required maxlength="48000"><button class="awduel-gold" type="submit"></button></div>';
    const field = form.querySelector('input'), button = form.querySelector('button');
    form.querySelector('label').textContent = label;
    field.placeholder = hint;
    button.textContent = action;
    form.onsubmit = e => { e.preventDefault(); if (!button.disabled) callback(field.value, button); };
    ui('controls').appendChild(form);
    if (session.local) field.autocapitalize = 'characters';
    if (form.previousElementSibling === null) field.focus();
  }
  function choose(host) {
    const here = session.local;
    ui('modes').hidden = true;
    ui('back').hidden = false;
    ui('controls').replaceChildren();
    ui('intro').textContent = here ? (host ? 'In another window, open Duel, choose Same browser and join with this code.' : 'Enter the room code from the host window.')
      : (host ? 'Send the invite to your opponent. Keep this window open for their reply.' : 'Paste the invite from your opponent to create a reply.');
    note('');
    if (host) return here ? local(true, token(6)) : direct(true);
    input(here ? 'Room code' : 'Host invite', here ? 'Six characters' : 'Paste invite code',
      here ? 'Join room' : 'Create reply', (text, button) => {
        if (here) {
          const code = text.replace(/\s/g, '').toUpperCase();
          if (code.length !== 6 || ![...code].every(c => alphabet.includes(c))) return note('Enter a six-character room code.', true);
          button.disabled = true;
          local(false, code);
        } else {
          let offer;
          try { offer = decode(text, 'offer'); }
          catch { return note('Paste the entire invite code, starting with AW1I-.', true); }
          button.disabled = true;
          direct(false, offer);
        }
      });
  }
  function lobby() {
    resetRoom();
    const here = session.local;
    ui('modes').hidden = false;
    ui('back').hidden = true;
    ui('device').setAttribute('aria-pressed', !here);
    ui('local').setAttribute('aria-pressed', here);
    ui('intro').textContent = here ? 'Play in two windows of the same browser profile. Keep both windows visible side by side.'
      : 'Invite a friend to take command of the rival colony. Works best on the same Wi-Fi.';
    ui('disclosure').hidden = here;
    ui('controls').innerHTML = '<div class="awduel-line"><button type="button" class="awduel-gold" data-duel="host">Host duel</button><button type="button" data-duel="join">Join duel</button></div>';
    const available = here ? !!window.BroadcastChannel : !!window.RTCPeerConnection;
    ui('host').disabled = ui('join').disabled = !available;
    ui('host').onclick = () => choose(true);
    ui('join').onclick = () => choose(false);
    note(available ? '' : 'This mode is unavailable here. Try the other connection type.', !available);
  }

  function open(hooks = {}) {
    if (session) return;
    const dialog = document.createElement('dialog');
    session = { hooks, dialog, local:!window.RTCPeerConnection };
    dialog.id = 'aw-duel';
    dialog.setAttribute('aria-labelledby', 'awduel-title');
    dialog.innerHTML = `
      <div class="awduel-head">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round">
          <path d="m15 17 6-6M3 21l4-4m-4-6 6 6m-3-3L17 3l4-1-1 4-11 11M5 19l-1-1m16 0-1 1m-2-2 4 4M9 6 6 3 2 2l1 4 3 3m9 8-2-2m5-1-2-2"/>
        </svg>
        <h2 id="awduel-title">Colony duel</h2>
        <button type="button" data-duel="close" aria-label="Close duel lobby">×</button>
      </div>
      <div data-duel="modes" class="awduel-line" role="group" aria-label="Connection type">
        <button type="button" data-duel="device">Two devices</button>
        <button type="button" data-duel="local">Same browser</button>
      </div>
      <p data-duel="intro"></p>
      <div data-duel="controls"></div>
      <p data-duel="status" role="status" aria-live="polite"></p>
      <p data-duel="disclosure">Direct matches can reveal network addresses to your opponent. Share codes only with someone you trust. Some networks block direct play.</p>
      <button type="button" data-duel="back">Back to lobby</button>`;
    dialog.oncancel = e => { e.preventDefault(); close(); };
    dialog.onclose = () => { if (session?.dialog === dialog && !connected()) close(); };
    for (const name of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'click', 'wheel']) {
      dialog.addEventListener(name, e => e.stopPropagation());
    }
    ui('device').onclick = () => { session.local = false; lobby(); };
    ui('local').onclick = () => { session.local = true; lobby(); };
    ui('close').onclick = close;
    ui('back').onclick = lobby;
    lobby();
    document.body.appendChild(dialog);
    dialog.showModal();
    window.addEventListener('pagehide', close);
  }
  window.Duel = Object.freeze({
    open, close, connected,
    send: data => connected() && wire(session.room, 'game', data),
  });
})();
