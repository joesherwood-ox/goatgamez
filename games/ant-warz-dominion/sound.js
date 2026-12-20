// Ant Warz: Dominion | Synthesized woodland ambience and command cues.
(() => {
  'use strict';
  let ctx, bus, beds, enabled = false, paused = false, night = 0, rain = false;
  let wildlifeTimer, idleTimer, last = new Map();
  const random = (lo, hi) => lo + Math.random() * (hi - lo);
  const cooldown = { deposit: .24, hurt: .23, danger: 2, hatch: .16, attack: .14 };

  // Bake two seamless, independent stereo beds once. No audio work on game ticks.
  function makeBed(wet) {
    const hz = 22050, size = Math.round(hz * (wet ? 5.3 : 8.9));
    const buf = ctx.createBuffer(2, size, hz);
    for (let channel = 0; channel < 2; channel++) {
      const samples = buf.getChannelData(channel);
      let lo = 0, mid = 0, high = 0, gust = 0;
      for (let i = 0; i < size; i++) {
        const noise = random(-1, 1);
        lo += .016 * (noise - lo);
        mid += .085 * (noise - mid);
        high += .48 * (noise - high);
        gust += .00012 * noise;
        gust *= .99996;
        const fade = Math.min(1, i / 800, (size - i - 1) / 800);
        samples[i] = fade * (wet ? (high - lo) * .45 + (noise - high) * .14 :
          (mid - lo + .17 * (high - mid)) * (.72 + Math.min(.28, Math.max(-.28, 38 * gust))));
      }
      if (wet) {
        // Individual drops on leaf litter amidst the continuous patter.
        for (let k = 0; k < 210; k++) {
          const start = Math.floor(random(60, size - 1100)), w = random(.2, 1.2);
          const level = random(.025, .21);
          for (let i = 0; i < 1000; i++) {
            samples[start + i] += level * Math.sin(w * i) * Math.exp(-i / 140);
          }
        }
      }
    }
    return buf;
  }

  function tone(start, from, to, length, volume, wave = 'sine', attack = .004, pan = 0) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(.00005, start + length);
    osc.connect(gain);
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      gain.connect(p).connect(bus.out);
    } else gain.connect(bus.out);
    osc.start(start);
    osc.stop(start + length + .006);
  }

  function songbird() {
    if (!bus) return;
    const t = ctx.currentTime + .01, pan = random(-.85, .85);
    if (ctx.state === 'running' && !rain) {
      if (Math.random() < night) {
        const f = random(3190, 3920);
        for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++)
          tone(t + i * .34 + j * .042, f, f * .97, .04, .0045, 'sine', .009, pan);
      } else {
        const f = random(1540, 2230);
        tone(t, f, f * 1.32, .14, .012, 'sine', .045, pan);
        tone(t + .125, f * 1.26, f * .91, .19, .009, 'sine', .03, pan);
        if (Math.random() < .58) tone(t + .48, f * .98, f * 1.23, .2, .006, 'sine', .04, pan);
      }
    }
    wildlifeTimer = setTimeout(songbird, random(4500, 12000));
  }

  function mix() {
    if (!bus) return;
    bus.air.gain.setTargetAtTime(.14 - night * .057, ctx.currentTime, .65);
    bus.drops.gain.setTargetAtTime(rain ? .19 : 0, ctx.currentTime, .55);
  }

  function start() {
    if (!enabled || paused || bus || !ctx) return;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, ctx.currentTime);
    out.gain.linearRampToValueAtTime(.76, ctx.currentTime + .03);
    out.connect(ctx.destination);
    const sources = [];
    function loop(buffer) {
      const gain = ctx.createGain(), src = ctx.createBufferSource();
      gain.gain.value = 0;
      src.buffer = buffer;
      src.loop = true;
      src.connect(gain).connect(out);
      src.start(0, Math.random() * buffer.duration);
      sources.push(src);
      return gain;
    }
    bus = { out, sources, air: loop(beds[0]), drops: loop(beds[1]) };
    mix();
    wildlifeTimer = setTimeout(songbird, 2200);
  }

  function stop() {
    clearTimeout(wildlifeTimer);
    last.clear();
    if (!bus) return;
    const { out, sources } = bus;
    bus = null;
    const t = ctx.currentTime;
    out.gain.cancelScheduledValues(t);
    out.gain.setTargetAtTime(0, t, .007);
    sources[0].onended = () => out.disconnect();
    for (const src of sources) src.stop(t + .05);
  }

  // Called directly by the sound button. No context or timers before opt-in.
  function enable(on) {
    clearTimeout(idleTimer);
    enabled = !!on;
    if (!enabled) {
      stop();
      if (ctx) idleTimer = setTimeout(() => {
        if (!enabled && ctx.state === 'running') ctx.suspend().catch(() => {});
      }, 80);
      return false;
    }
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return enabled = false;
      if (!ctx) ctx = new Audio();
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      if (!beds) beds = [makeBed(false), makeBed(true)];
      start();
      return true;
    } catch {
      enabled = false;
      stop();
      return false;
    }
  }

  function event(key) {
    if (!bus || !enabled || paused) return;
    const t = ctx.currentTime + .006;
    if (t - (last.get(key) ?? -1e3) < (cooldown[key] || .055)) return;
    last.set(key, t);
    // A woody tap and its much shorter, bright overtone.
    function tap(f, dt = 0, amp = .14) {
      tone(t + dt, f * 1.14, f * .79, .092, amp, 'triangle', .001);
      tone(t + dt, f * 2.56, f * 1.85, .039, amp * .39, 'sine', .001);
    }
    function chime(f, dt = 0, amp = .095, len = .41) {
      tone(t + dt, f, f * .999, len, amp, 'sine', .006);
      tone(t + dt, f * 2.01, f * 2, len * .35, amp * .22);
    }
    switch (key) {
      case 'select': tap(random(560, 610)); break;
      case 'order': tap(353); tap(532, .054, .1); break;
      case 'forage': tap(656); chime(988, .06, .073, .26); break;
      case 'guard': tap(218); chime(330, .038, .14, .38); break;
      case 'attack': tone(t, 231, 57, .22, .25, 'triangle'); tap(372, .068); tap(680, .093, .079); break;
      case 'build': tap(190, 0, .18); tap(310, .082); tap(405, .16); break;
      case 'hatch': chime(660); chime(988, .081); chime(1320, .163, .057); break;
      case 'deposit': tone(t, 618, 1150, .085, .041); break;
      case 'danger':
        for (const dt of [0, .24]) {
          tone(t + dt, 369, 315, .42, .119, 'triangle', .036);
          tone(t + dt, 185, 158, .44, .15, 'sine', .024);
        }
        break;
      case 'hurt': tap(random(105, 155), 0, .138); tap(427, .02, .037); break;
      case 'win': case 'loss': {
        const victory = key === 'win';
        const notes = victory ? [294, 370, 440, 587, 880] : [392, 330, 294, 247, 196];
        notes.forEach((f, i) => chime(f, i * (victory ? .141 : .235), .155, 1.65));
        tone(t, victory ? 147 : 98, victory ? 147 : 98, 2.4, .173, 'triangle', .19);
        break;
      }
      case 'open': tap(423); chime(634, .05, .065, .28); break;
      case 'cancel': tap(459, 0, .11); tap(298, .048, .085); break;
    }
  }
  function ambience(n, wet) {
    const next = Math.round(Math.min(1, Math.max(0, Number(n) || 0)) * 50) / 50;
    if (night === next && rain === !!wet) return;
    night = next;
    rain = !!wet;
    mix();
  }
  function suspend(on) {
    paused = !!on;
    if (paused) stop();
    else start();
  }
  window.AntSound = { enable, event, ambience, suspend };
})();
