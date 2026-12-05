/* Reproductor navideño discreto: villancicos clásicos de dominio público,
   interpretados en vivo en el navegador (caja musical + acordes suaves). */
(function () {
  var bar = document.getElementById("mplayer");
  if (!bar) return;
  var $ = function (s) { return bar.querySelector(s); };
  var C4 = 60, D4 = 62, E4 = 64, F4 = 65, Fs4 = 66, G4 = 67, A4 = 69, B4 = 71, C5 = 72, D5 = 74, E5 = 76, F5 = 77, B3 = 59, D4s = 62;

  // [midi, duración en semicorcheas]
  var TRACKS = [
    { t: "Jingle Bells", bar: 16, sd: 0.08, bells: true, loops: 2, seq: [
      [E4,4],[E4,4],[E4,8],[E4,4],[E4,4],[E4,8],[E4,4],[G4,4],[C4,6],[D4,2],[E4,16],
      [F4,4],[F4,4],[F4,6],[F4,2],[F4,4],[E4,4],[E4,4],[E4,2],[E4,2],[E4,4],[D4,4],[D4,4],[E4,4],[D4,8],[G4,8],
      [E4,4],[E4,4],[E4,8],[E4,4],[E4,4],[E4,8],[E4,4],[G4,4],[C4,6],[D4,2],[E4,16],
      [F4,4],[F4,4],[F4,6],[F4,2],[F4,4],[E4,4],[E4,4],[E4,2],[E4,2],[G4,4],[G4,4],[F4,4],[D4,4],[C4,16]] },
    { t: "Campana sobre campana", bar: 16, sd: 0.096, bells: true, loops: 2, seq: [[0,12],[71,4],[74,4],[0,8],[74,4],[76,4],[74,4],[72,4],[76,4],[74,4],[0,8],[74,4],[76,4],[74,4],[76,4],[78,4],[79,4],[74,4],[71,4],[76,4],[74,4],[72,4],[71,4],[69,4],[67,16],[67,8],[0,4],[71,4],[74,4],[0,8],[74,4],[76,4],[74,4],[72,4],[76,4],[74,4],[0,8],[74,4],[76,4],[74,4],[76,4],[78,4],[79,4],[74,4],[71,4],[76,4],[74,4],[72,4],[71,4],[69,4],[67,16],[67,8],[0,8],[67,8],[67,2],[0,2],[67,2],[0,2],[67,8],[66,2],[0,2],[67,2],[0,2],[69,12],[66,4],[62,8],[0,8],[69,8],[69,2],[0,2],[71,2],[0,2],[72,8],[71,2],[0,2],[69,2],[0,2],[71,12],[69,4],[67,8],[0,8],[67,8],[67,2],[0,2],[67,2],[0,2],[67,8],[66,2],[0,2],[67,2],[0,2],[69,12],[66,4],[62,8],[0,8],[69,8],[69,2],[0,2],[71,2],[0,2],[72,8],[71,2],[0,2],[69,2],[0,2],[71,12],[69,4],[67,8],[0,8]] },
    { t: "Los peces en el río", bar: 8, sd: 0.12, loops: 2, seq: [[65,2],[65,2],[65,2],[65,2],[65,4],[65,2],[65,2],[67,2],[65,2],[67,2],[65,2],[64,6],[64,1],[65,1],[67,2],[67,2],[67,2],[65,2],[64,4],[64,2],[62,2],[61,2],[62,2],[64,2],[65,2],[62,2],[62,6],[65,4],[65,2],[65,2],[65,4],[65,2],[65,2],[67,2],[65,2],[67,2],[65,2],[64,6],[64,1],[65,1],[67,2],[67,2],[67,2],[65,2],[64,4],[64,2],[62,2],[61,2],[62,2],[64,2],[65,2],[62,2],[62,6],[65,4],[65,2],[65,2],[65,4],[64,2],[62,2],[64,2],[62,2],[64,2],[62,2],[57,8],[67,4],[67,2],[67,2],[67,4],[65,2],[64,2],[65,6],[64,2],[62,8],[65,4],[65,2],[65,2],[65,4],[64,2],[62,2],[64,2],[62,2],[64,2],[62,2],[57,8],[67,4],[67,2],[67,2],[67,4],[65,2],[64,2],[65,6],[64,2],[62,4],[0,2],[62,1],[64,1]] },
    { t: "Noche de paz", bar: 12, sd: 0.15, loops: 2, seq: [
      [G4,3],[A4,1],[G4,2],[E4,6],[G4,3],[A4,1],[G4,2],[E4,6],[D5,4],[D5,2],[B4,6],[C5,4],[C5,2],[G4,6],
      [A4,4],[A4,2],[C5,3],[B4,1],[A4,2],[G4,3],[A4,1],[G4,2],[E4,6],[A4,4],[A4,2],[C5,3],[B4,1],[A4,2],[G4,3],[A4,1],[G4,2],[E4,6],
      [D5,4],[D5,2],[F5,3],[D5,1],[B4,2],[C5,6],[E5,6],[C5,3],[G4,1],[E4,2],[G4,3],[F4,1],[D4,2],[C4,12]] },
    { t: "We Wish You a Merry Christmas", bar: 12, sd: 0.1, bells: true, loops: 3, seq: [
      [G4,4],[G4,2],[A4,2],[G4,2],[Fs4,2],[E4,4],[E4,4],[E4,4],[A4,4],[A4,2],[B4,2],[A4,2],[G4,2],[Fs4,4],[D4,4],[D4,4],
      [B4,4],[B4,2],[C5,2],[B4,2],[A4,2],[G4,4],[E4,4],[D4,2],[D4,2],[E4,4],[A4,4],[Fs4,4],[G4,8],[D4,4]] },
    { t: "Deck the Halls", bar: 16, sd: 0.1, loops: 2, seq: [
      [G4,6],[F4,2],[E4,4],[D4,4],[C4,4],[D4,4],[E4,4],[C4,4],[D4,2],[E4,2],[F4,2],[D4,2],[E4,6],[D4,2],[C4,4],[B3,4],[C4,8],
      [G4,6],[F4,2],[E4,4],[D4,4],[C4,4],[D4,4],[E4,4],[C4,4],[D4,2],[E4,2],[F4,2],[D4,2],[E4,6],[D4,2],[C4,4],[B3,4],[C4,8],
      [D4,6],[E4,2],[F4,4],[D4,4],[E4,6],[F4,2],[G4,4],[D4,4],[E4,2],[Fs4,2],[G4,4],[A4,2],[B4,2],[C5,4],[B4,4],[A4,4],[G4,8],
      [G4,6],[F4,2],[E4,4],[D4,4],[C4,4],[D4,4],[E4,4],[C4,4],[A4,2],[A4,2],[A4,2],[A4,2],[G4,6],[F4,2],[E4,4],[D4,4],[C4,8]] },
    { t: "Joy to the World", bar: 16, sd: 0.107, loops: 2, seq: [
      [C5,4],[B4,3],[A4,1],[G4,6],[F4,2],[E4,4],[D4,4],[C4,6],[G4,2],[A4,6],[A4,2],[B4,6],[B4,2],[C5,14],[C5,2],
      [C5,2],[B4,2],[A4,2],[G4,2],[G4,3],[F4,1],[E4,2],[C5,2],[C5,2],[B4,2],[A4,2],[G4,2],[G4,3],[F4,1],[E4,4],
      [E4,2],[E4,2],[E4,2],[E4,2],[E4,1],[F4,1],[G4,6],[F4,1],[E4,1],[D4,2],[D4,2],[D4,2],[D4,1],[E4,1],[F4,6],[E4,1],[D4,1],
      [C4,2],[C5,4],[A4,2],[G4,3],[F4,1],[E4,2],[F4,2],[E4,4],[D4,4],[C4,12]] }
  ];
  var CH = { C: [48, 52, 55], F: [53, 57, 60], G: [55, 59, 62], Am: [57, 60, 64], Dm: [50, 53, 57], Em: [52, 55, 59], D: [50, 54, 57], A: [57, 61, 64] };
  TRACKS.forEach(function (tr) {
    var p = 0; tr.ev = {}; tr.seq.forEach(function (n) { tr.ev[p] = n; p += n[1]; }); tr.len = p;
    tr.bars = Math.ceil(p / tr.bar); tr.ch = [];
    for (var b = 0; b < tr.bars; b++) { // armonización automática por compás
      var notes = []; for (var s = b * tr.bar; s < (b + 1) * tr.bar; s++) { var n = tr.ev[s]; if (n && n[0]) for (var k = 0; k < n[1]; k++) notes.push(n[0] % 12); }
      var best = "C", bs = -1; for (var c in CH) { var pcs = CH[c].map(function (x) { return x % 12; }), sc = 0; notes.forEach(function (x) { if (pcs.indexOf(x) >= 0) sc++; }); if (c === "C" || c === "G" || c === "F") sc += 0.5; if (sc > bs) { bs = sc; best = c; } }
      tr.ch.push(CH[best]);
    }
    tr.total = tr.len * tr.loops;
  });

  // ===== Motor de audio: modo ⚡ techno/nightcore (por defecto) o 🎼 clásico =====
  var ctx = null, out = null, duck = null, noiseBuf = null, playing = false, cur = 0, step = 0, nextT = 0, timer = null, vol = 0.5, mode = "nc";
  try { var sv = localStorage.getItem("wl_mvol"); if (sv != null) vol = Number(sv); var sm = localStorage.getItem("wl_mmode"); if (sm) mode = sm; } catch (e) {}
  var mtof = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
  var NC = function () { return mode === "nc"; };
  var SPEED = function () { return NC() ? 1 : 1.3; };      // cada canción tiene su tempo techno; el clásico es más lento
  var TR = function () { return NC() ? 3 : 0; };            // nightcore: +3 semitonos
  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); out.gain.value = vol;
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6;
    duck = ctx.createGain(); duck.connect(out);             // bus con "sidechain" (bombeo con el bombo)
    var rv = ctx.createConvolver(), L = ctx.sampleRate * 1.6, ir = ctx.createBuffer(2, L, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) { var d = ir.getChannelData(ch); for (var i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3); }
    rv.buffer = ir; var wet = ctx.createGain(); wet.gain.value = 0.22;
    out.connect(comp); out.connect(rv); rv.connect(wet); wet.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate); var nd = noiseBuf.getChannelData(0); for (var j = 0; j < nd.length; j++) nd[j] = Math.random() * 2 - 1;
  }
  function env(g, t, a, peak, rel) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + rel); }
  function box(t, m, dur, dest) {
    [[1, 0.14, 1.2], [2, 0.045, 0.5], [3.01, 0.02, 0.25]].forEach(function (h) {
      var o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.value = mtof(m + 12) * h[0];
      var r = Math.max(h[2], dur); env(g, t, 0.006, h[1], r); o.connect(g); g.connect(dest || out); o.start(t); o.stop(t + r + 0.05);
    });
  }
  function lead(t, m, dur) { // supersaw corto y brillante
    var f = ctx.createBiquadFilter(), g = ctx.createGain(), len = Math.min(dur, 0.35) + 0.12;
    f.type = "lowpass"; f.Q.value = 6; f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(900, t + len);
    env(g, t, 0.005, 0.07, len); f.connect(g); g.connect(duck);
    [-9, 0, 9].forEach(function (dt) { var o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = mtof(m + 12); o.detune.value = dt; o.connect(f); o.start(t); o.stop(t + len + 0.05); });
  }
  function pad(t, chord, dur, dest, lvl) {
    chord.forEach(function (m, i) {
      var o = ctx.createOscillator(), g = ctx.createGain(), a = (i ? 0.025 : 0.05) * (lvl || 1);
      o.type = NC() ? "sawtooth" : "triangle"; o.frequency.value = mtof(m - (i ? 0 : 12)); o.detune.value = (i - 1) * 6;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a, t + 0.08); g.gain.setValueAtTime(a, t + dur - 0.1); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.05);
      var f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = NC() ? 1800 : 4000;
      o.connect(f); f.connect(g); g.connect(dest || out); o.start(t); o.stop(t + dur + 0.1);
    });
  }
  function noise(t, hp, peak, rel, dest) { var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; f.type = "highpass"; f.frequency.value = hp;
    env(g, t, 0.002, peak, rel); s.connect(f); f.connect(g); g.connect(dest || out); s.start(t, Math.random() * 0.3); s.stop(t + rel + 0.03); }
  function kick(t) {
    var o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine";
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.35);
    duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(0.25, t); duck.gain.linearRampToValueAtTime(1, t + 0.2); // bombeo
  }
  function bass(t, m, dur) {
    var o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = "sawtooth"; o.frequency.value = mtof(m - 12);
    f.type = "lowpass"; f.Q.value = 8; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(220, t + dur);
    env(g, t, 0.004, 0.16, dur); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  function beat(t, down) { var ms = Math.max(0, (t - ctx.currentTime) * 1000); setTimeout(function () { if (playing) dispatchEvent(new CustomEvent("wl:beat", { detail: { down: down } })); }, ms); }
  function sd() { return TRACKS[cur].sd * SPEED(); }
  function schedule(s, t) {
    var tr = TRACKS[cur], p = s % tr.len, d = sd(), tp = TR(), n = tr.ev[p]; if (n && !n[0]) n = null;
    var chord = tr.ch[Math.floor(p / tr.bar)].map(function (x) { return x + tp; });
    if (NC()) {
      var intro = s < tr.bar;                                  // primer compás: sin bombo (entrada)
      if (n) { lead(t, n[0] + tp, n[1] * d); box(t, n[0] + tp, n[1] * d, duck); }
      if (p % tr.bar === 0) pad(t, chord, tr.bar * d, duck, 0.8);
      if (!intro && p % 4 === 0) kick(t);
      if (p % 4 === 0) beat(t, p % tr.bar === 0);
      if (p % 4 === 2) { noise(t, 7000, 0.06, 0.05); bass(t, chord[0], 2 * d); }
      if (!intro && p % 8 === 4) noise(t, 1500, 0.12, 0.14);    // clap
      if (p % 2 === 1) noise(t, 9000, 0.018, 0.03);
      if (tr.bells && p % 4 === 0) noise(t, 8000, 0.03, 0.08);
    } else {
      if (n) box(t, n[0], n[1] * d);
      if (p % tr.bar === 0) pad(t, chord, tr.bar * d);
      if (p % 4 === 0) beat(t, p % tr.bar === 0);
      if (tr.bells && p % 2 === 0) noise(t, 8000, p % tr.bar === 0 ? 0.05 : 0.025, 0.09);
    }
  }
  function tick() {
    var tr = TRACKS[cur];
    while (nextT < ctx.currentTime + 0.15) {
      if (step >= tr.total) { load(cur + 1, true); return; }
      schedule(step, nextT); step++; nextT += sd();
    }
  }
  function load(i, keep) {
    cur = (i + TRACKS.length) % TRACKS.length; step = 0; if (ctx) nextT = ctx.currentTime + (keep ? 0.6 : 0.1);
    $(".mtitle").textContent = TRACKS[cur].t; $(".mnum").textContent = (cur + 1) + "/" + TRACKS.length; paint();
  }
  function fmt(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  function paint() {
    var tr = TRACKS[cur], tot = tr.total * sd(), el = Math.min(tot, step * sd());
    $(".mprog i").style.transform = "scaleX(" + (el / tot).toFixed(3) + ")"; $(".mtime").textContent = fmt(el) + " / " + fmt(tot);
  }
  // iPhone: con el switch de silencio activado, Web Audio no suena. Un <audio> silencioso en loop lo destraba.
  var unmute = null;
  function unlockIOS() {
    try {
      if (!unmute) {
        var sr = 8000, n = 800, b = new ArrayBuffer(44 + n), v = new DataView(b), w = function (o, s) { for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
        w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
        v.setUint32(24, sr, true); v.setUint32(28, sr, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, "data"); v.setUint32(40, n, true);
        for (var i = 0; i < n; i++) v.setUint8(44 + i, 128);
        unmute = document.createElement("audio"); unmute.setAttribute("x-webkit-airplay", "deny"); unmute.preload = "auto"; unmute.loop = true;
        unmute.src = URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
      }
      var pr = unmute.play(); if (pr && pr.catch) pr.catch(function () {});
    } catch (e) {}
  }
  function play() {
    if (playing) return; if (!ctx) init(); unlockIOS(); ctx.resume();
    playing = true; nextT = ctx.currentTime + 0.1; timer = setInterval(function () { tick(); paint(); }, 40); tick();
    bar.classList.add("on"); $(".mplay").textContent = "⏸"; $(".mplay").setAttribute("aria-label", "Pausar");
  }
  function pause() { playing = false; dispatchEvent(new CustomEvent("wl:stop")); clearInterval(timer); if (ctx) ctx.suspend(); if (unmute) unmute.pause(); bar.classList.remove("on"); $(".mplay").textContent = "▶"; $(".mplay").setAttribute("aria-label", "Reproducir"); }
  var userPaused = false; try { userPaused = sessionStorage.getItem("wl_mpaused") === "1"; } catch (e) {}
  var pending = false;
  function setPaused(v) { userPaused = v; try { sessionStorage.setItem("wl_mpaused", v ? "1" : "0"); } catch (e) {} }
  function clearWait() { pending = false; bar.classList.remove("wait"); EVTS.forEach(function (e) { removeEventListener(e, onGesture, true); }); }
  $(".mplay").onclick = function () { clearWait(); if (playing) { pause(); setPaused(true); } else { play(); setPaused(false); } };
  $(".mnext").onclick = function () { load(cur + 1); if (playing && ctx) nextT = ctx.currentTime + 0.1; else if (pending) { clearWait(); play(); } };
  $(".mprev").onclick = function () { load(step * sd() > 3 ? cur : cur - 1); if (playing && ctx) nextT = ctx.currentTime + 0.1; else if (pending) { clearWait(); play(); } };
  var mb = $(".mmode");
  function paintMode() { if (!mb) return; mb.textContent = NC() ? "⚡" : "🎼"; mb.title = NC() ? "Modo techno (toca para clásico)" : "Modo clásico (toca para techno)"; }
  if (mb) mb.onclick = function () { mode = NC() ? "cl" : "nc"; try { localStorage.setItem("wl_mmode", mode); } catch (e) {} paintMode(); paint(); if (playing && ctx) nextT = ctx.currentTime + 0.05; };
  // Autoplay: intenta sonar al cargar. Si el navegador lo bloquea, el ▶ parpadea y la música parte con el primer toque
  // real (los navegadores solo dejan activar el audio con click / fin de toque / tecla; deslizar no cuenta).
  var EVTS = ["touchend", "click", "keydown", "pointerup", "mousedown"];
  function onGesture(ev) {
    if (ev.target && ev.target.closest && ev.target.closest("#mplayer")) return;
    if (!pending || userPaused) return;
    if (!ctx) init();
    unlockIOS();
    ctx.resume().then(function () { if (ctx.state === "running" && pending) { clearWait(); play(); } }).catch(function () {});
  }
  function autoStart() {
    if (userPaused) return;
    try { init(); ctx.resume().then(function () { if (ctx.state === "running" && !playing && !userPaused) { clearWait(); play(); } }).catch(function () {}); } catch (e) {}
    setTimeout(function () {
      if (playing || userPaused) return;
      pending = true; bar.classList.add("wait");
      EVTS.forEach(function (e) { addEventListener(e, onGesture, { capture: true, passive: true }); });
    }, 300);
  }
  var vb = $(".mvol"); function paintVol() { vb.textContent = vol === 0 ? "🔇" : vol < 0.4 ? "🔉" : "🔊"; }
  vb.onclick = function () { vol = vol === 0 ? 0.5 : vol === 0.5 ? 0.25 : vol === 0.25 ? 0.9 : 0; if (out) out.gain.setTargetAtTime(vol, ctx.currentTime, 0.05); try { localStorage.setItem("wl_mvol", vol); } catch (e) {} paintVol(); };
  var autoPaused = false;
  function hideStop() { if (playing) { autoPaused = true; pause(); } else if (ctx && ctx.state === "running") ctx.suspend(); }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) hideStop();
    else if (autoPaused && !userPaused) { autoPaused = false; play(); }
  });
  addEventListener("pagehide", hideStop);
  addEventListener("blur", function () { if (document.hidden) hideStop(); });
  window.wlMusic = { playTrack: function (i) { load(i); if (playing && ctx) nextT = ctx.currentTime + 0.1; },
    setMode: function (m) { if (mode === m) return; mode = m; try { localStorage.setItem("wl_mmode", mode); } catch (e) {} paintMode(); paint(); if (playing && ctx) nextT = ctx.currentTime + 0.05; } };
  paintVol(); paintMode(); load(0); autoStart();
})();
