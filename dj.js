/* Tornamesa DJ navideña: música sintetizada en vivo con Web Audio.
   Melodías de dominio público: "Jingle Bells" (1857) y "Deck the Halls" (tradicional). */
(function () {
  var root = document.getElementById("dj");
  if (!root) return;
  var $ = function (id) { return document.getElementById(id); };
  try { if (localStorage.getItem("wl_dj_hidden") === "1") { root.classList.add("min"); } } catch (e) {}

  var BPM = 124, STEP = 60 / BPM / 4, LOOK = 0.12;
  var ctx = null, playing = false, step = 0, nextT = 0, timer = null, noiseBuf = null;
  var N = {}, auto = true, fx = { filter: false, echo: false, bells: false, drop: -1 }, firstBar = 8;

  // ---- notas: [midi, duración en semicorcheas] ----
  var C4 = 60, D4 = 62, E4 = 64, F4 = 65, Fs4 = 66, G4 = 67, A4 = 69, B3 = 59, B4 = 71, C5 = 72;
  var JB = [ // Jingle Bells (estribillo, 16 compases)
    [E4,4],[E4,4],[E4,8],[E4,4],[E4,4],[E4,8],[E4,4],[G4,4],[C4,6],[D4,2],[E4,16],
    [F4,4],[F4,4],[F4,6],[F4,2],[F4,4],[E4,4],[E4,4],[E4,2],[E4,2],[E4,4],[D4,4],[D4,4],[E4,4],[D4,8],[G4,8],
    [E4,4],[E4,4],[E4,8],[E4,4],[E4,4],[E4,8],[E4,4],[G4,4],[C4,6],[D4,2],[E4,16],
    [F4,4],[F4,4],[F4,6],[F4,2],[F4,4],[E4,4],[E4,4],[E4,2],[E4,2],[G4,4],[G4,4],[F4,4],[D4,4],[C4,16]];
  var DH = [ // Deck the Halls (16 compases)
    [G4,6],[F4,2],[E4,4],[D4,4],[C4,4],[D4,4],[E4,4],[C4,4],[D4,2],[E4,2],[F4,2],[D4,2],[E4,6],[D4,2],[C4,4],[B3,4],[C4,8],
    [G4,6],[F4,2],[E4,4],[D4,4],[C4,4],[D4,4],[E4,4],[C4,4],[D4,2],[E4,2],[F4,2],[D4,2],[E4,6],[D4,2],[C4,4],[B3,4],[C4,8],
    [D4,6],[E4,2],[F4,4],[D4,4],[E4,6],[F4,2],[G4,4],[D4,4],[E4,2],[Fs4,2],[G4,4],[A4,2],[B4,2],[C5,4],[B4,4],[A4,4],[G4,8],
    [G4,6],[F4,2],[E4,4],[D4,4],[C4,4],[D4,4],[E4,4],[C4,4],[A4,2],[A4,2],[A4,2],[A4,2],[G4,6],[F4,2],[E4,4],[D4,4],[C4,8]];
  function compile(seq) { var m = {}, p = 0; seq.forEach(function (n) { m[p] = n; p += n[1]; }); return m; }
  var MA = compile(JB), MB = compile(DH);
  var RA = [48,48,48,48,53,48,50,43,48,48,48,48,53,48,43,48]; // raíces del bajo por compás
  var RB = [48,43,48,48,48,43,48,48,50,48,43,50,48,43,48,48];
  var mtof = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };

  // ---- audio ----
  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    var len = ctx.sampleRate; noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    N.out = ctx.createGain(); N.out.gain.value = 0.75;
    N.comp = ctx.createDynamicsCompressor(); N.comp.threshold.value = -14; N.comp.ratio.value = 4;
    N.lpf = ctx.createBiquadFilter(); N.lpf.type = "lowpass"; N.lpf.frequency.value = 18000; N.lpf.Q.value = 6;
    N.viz = ctx.createAnalyser(); N.viz.fftSize = 128; N.viz.smoothingTimeConstant = 0.75;
    N.delay = ctx.createDelay(1); N.delay.delayTime.value = STEP * 3; N.fb = ctx.createGain(); N.fb.gain.value = 0.35; N.send = ctx.createGain(); N.send.gain.value = 0;
    N.mix = ctx.createGain();
    ["A", "B"].forEach(function (k) {
      N["bus" + k] = ctx.createGain(); N["xf" + k] = ctx.createGain(); N["an" + k] = ctx.createAnalyser(); N["an" + k].fftSize = 256;
      N["bus" + k].connect(N["an" + k]); N["bus" + k].connect(N["xf" + k]); N["xf" + k].connect(N.mix);
    });
    N.mix.connect(N.lpf); N.mix.connect(N.send); N.send.connect(N.delay); N.delay.connect(N.fb); N.fb.connect(N.delay); N.delay.connect(N.lpf);
    N.lpf.connect(N.comp); N.comp.connect(N.out); N.out.connect(N.viz); N.viz.connect(ctx.destination);
    setXF(Number($("xf").value) / 100, 0);
  }
  function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  function kick(t, bus) { var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.13); env(g, t, 0.002, 1, 0.32); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.4); }
  function noise(t, bus, type, f, q, peak, dec) { var s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; fl.type = type; fl.frequency.value = f; fl.Q.value = q || 1; env(g, t, 0.001, peak, dec); s.connect(fl); fl.connect(g); g.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dec + 0.05); }
  function hat(t, bus, open) { noise(t, bus, "highpass", 7500, 1, open ? 0.16 : 0.12, open ? 0.18 : 0.04); }
  function clap(t, bus) { [0, 0.012, 0.025].forEach(function (o, i) { noise(t + o, bus, "bandpass", 1600, 0.9, i == 2 ? 0.5 : 0.3, i == 2 ? 0.16 : 0.02); }); }
  function bass(t, bus, m, dur) { var o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = "sawtooth"; o.frequency.value = mtof(m - 12); f.type = "lowpass"; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(180, t + dur); env(g, t, 0.004, 0.42, dur); o.connect(f); f.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05); }
  function lead(t, bus, m, dur, bright) {
    var g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = bright ? 3200 : 2200; f.Q.value = 3;
    [0, 7].forEach(function (det, i) { var o = ctx.createOscillator(); o.type = i ? "sawtooth" : "square"; o.frequency.value = mtof(m + 12); o.detune.value = i ? det : -det; o.connect(f); o.start(t); o.stop(t + dur + 0.1); });
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.11, t + 0.01); g.gain.setTargetAtTime(0.07, t + 0.05, 0.08); g.gain.setTargetAtTime(0.0001, t + dur * 0.92, 0.04);
    f.connect(g); g.connect(bus);
  }
  function bell(t, bus, m) { [1, 2.76].forEach(function (r, i) { var o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.value = mtof(m + 24) * r; env(g, t, 0.002, i ? 0.03 : 0.08, i ? 0.4 : 1.1); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 1.3); }); }
  function riser(t, len) { var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = "bandpass"; f.Q.value = 2; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(9000, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + len); g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.05); s.connect(f); f.connect(g); g.connect(N.mix); s.start(t); s.stop(t + len + 0.1); }
  function crash(t) { noise(t, N.mix, "highpass", 4000, 0.5, 0.22, 1.4); }

  // ---- secuenciador: ciclo de 48 compases: B→A (8) · A (16) · A→B (8) · B (16) ----
  function sect(cb) { return cb < 8 ? "BA" : cb < 24 ? "A" : cb < 32 ? "AB" : "B"; }
  function scheduleStep(s, t) {
    var bar = Math.floor(s / 16), pos = s % 16, cb = bar % 48, sec = sect(cb), intro = bar < firstBar + 4;
    var dropBar = fx.drop === bar, beat = pos % 4 === 0;
    var ia = ((cb - 8 + 48) % 16) * 16 + pos, ib = ((cb - 32 + 48) % 16) * 16 + pos;
    // Deck A: four on the floor + bajo en contratiempo
    if (!dropBar) {
      if (beat) { kick(t, N.busA); kick(t, N.busB); }
      if (pos % 4 === 2) { hat(t, N.busA, true); bass(t, N.busA, RA[Math.floor(ia / 16)], STEP * 1.8); }
      if (pos % 2 === 1 || pos % 4 === 2) hat(t, N.busB, pos % 4 === 2);
      if (pos % 2 === 1 || pos % 4 === 2) bass(t, N.busB, RB[Math.floor(ib / 16)] + (pos % 8 === 7 ? 12 : 0), STEP * 0.9);
    }
    if (!intro && (pos === 4 || pos === 12)) { clap(t, N.busA); clap(t, N.busB); }
    if (!intro) {
      var na = MA[ia], nb = MB[ib];
      if (na) { lead(t, N.busA, na[0], na[1] * STEP, false); if (fx.bells) bell(t, N.busA, na[0]); }
      if (nb) { lead(t, N.busB, nb[0], nb[1] * STEP, true); if (fx.bells) bell(t, N.busB, nb[0]); }
    }
    // automatización del crossfader y efectos de transición
    if (pos === 0) {
      if (auto) { var x = sec === "A" ? 0 : sec === "B" ? 1 : sec === "AB" ? (cb - 24) / 8 : 1 - cb / 8; rampXF(x, t, STEP * 16); }
      if (cb === 23 || cb === 47) riser(t, STEP * 16);
      if (cb === 24 || cb === 0 || cb === 8 || cb === 32 || bar === firstBar + 4) { crash(t); ui(t, "boom"); }
      if (dropBar) ui(t, "drop");
      ui(t, "bar", { bar: bar, sec: sec });
    }
    if (beat) ui(t, "beat", { pos: pos });
  }
  function ui(t, type, d) { var ms = Math.max(0, (t - ctx.currentTime) * 1000); setTimeout(function () { onUI(type, d || {}); }, ms); }
  function tick() { while (nextT < ctx.currentTime + LOOK) { scheduleStep(step, nextT); step++; nextT += STEP; } }

  // ---- crossfader ----
  var xfVal = 0;
  function setXF(x, at) { xfVal = x; if (!ctx) return; var t = at || ctx.currentTime; N.xfA.gain.setTargetAtTime(Math.cos(x * Math.PI / 2), t, 0.03); N.xfB.gain.setTargetAtTime(Math.sin(x * Math.PI / 2), t, 0.03); }
  function rampXF(x, t, len) { N.xfA.gain.setTargetAtTime(Math.cos(x * Math.PI / 2), t, len / 3); N.xfB.gain.setTargetAtTime(Math.sin(x * Math.PI / 2), t, len / 3); xfTarget = { from: xfVal, to: x, t0: t, len: len }; xfVal = x; }
  var xfTarget = null;
  $("xf").addEventListener("input", function () { auto = false; $("djAuto").checked = false; setXF(this.value / 100); paintXF(this.value / 100); });
  $("djAuto").addEventListener("change", function () { auto = this.checked; });
  function paintXF(x) { root.style.setProperty("--xa", (1 - x).toFixed(2)); root.style.setProperty("--xb", x.toFixed(2)); }

  // ---- UI y visuales ----
  var deckA = $("deckA"), deckB = $("deckB"), barEl = $("djBar"), secName = { A: "Deck A · Jingle Bells", B: "Deck B · Deck the Halls", AB: "Mezclando A → B", BA: "Mezclando B → A" };
  function onUI(type, d) {
    if (!playing) return;
    if (type === "beat") { root.classList.remove("beat"); void root.offsetWidth; root.classList.add("beat"); }
    if (type === "bar") barEl.textContent = "Compás " + (d.bar - firstBar + 1) + " · " + secName[d.sec];
    if (type === "boom" || type === "drop") { root.classList.remove("boom"); void root.offsetWidth; root.classList.add("boom"); if (window.wlBurst) { var r = $("djViz").getBoundingClientRect(); window.wlBurst(r.left + r.width / 2, r.top + r.height / 2, type === "drop" ? 90 : 50); } }
  }
  var vz = $("djViz"), vc = vz.getContext("2d"), freq = new Uint8Array(64), td = new Uint8Array(256), visible = true, raf = 0;
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible && playing && !raf) raf = requestAnimationFrame(draw); }).observe(root);
  function level(an) { an.getByteTimeDomainData(td); var s = 0; for (var i = 0; i < td.length; i += 4) { var v = (td[i] - 128) / 128; s += v * v; } return Math.min(1, Math.sqrt(s / (td.length / 4)) * 3.2); }
  function draw() {
    raf = 0; if (!playing || !visible || document.hidden) return;
    var w = vz.width, h = vz.height; vc.clearRect(0, 0, w, h); N.viz.getByteFrequencyData(freq);
    var bw = w / 48;
    for (var i = 0; i < 48; i++) { var v = freq[i] / 255, bh = Math.max(2, v * h); vc.fillStyle = i < 16 ? "#ff2bd6" : i < 32 ? "#a52bff" : "#22e6ff"; vc.globalAlpha = 0.35 + v * 0.65; vc.fillRect(i * bw + 1, h - bh, bw - 2, bh); }
    vc.globalAlpha = 1;
    deckA.style.setProperty("--lv", level(N.anA).toFixed(2)); deckB.style.setProperty("--lv", level(N.anB).toFixed(2));
    if (xfTarget && auto) { var p = Math.min(1, Math.max(0, (ctx.currentTime - xfTarget.t0) / xfTarget.len)), x = xfTarget.from + (xfTarget.to - xfTarget.from) * (1 - Math.pow(1 - p, 2)); $("xf").value = Math.round(x * 100); paintXF(x); }
    raf = requestAnimationFrame(draw);
  }
  function fit() { var r = vz.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); vz.width = Math.max(1, r.width * dpr); vz.height = Math.max(1, r.height * dpr); }
  addEventListener("resize", fit); fit();

  // ---- controles ----
  $("djPlay").onclick = function () {
    if (!ctx) init();
    if (!playing) {
      ctx.resume(); playing = true; root.classList.add("on");
      if (!timer) { step = firstBar * 16; nextT = ctx.currentTime + 0.08; }
      timer = setInterval(tick, 25); tick(); this.innerHTML = "⏸ Pausar"; if (!raf) raf = requestAnimationFrame(draw);
    } else { playing = false; clearInterval(timer); timer = 1; ctx.suspend(); root.classList.remove("on"); this.innerHTML = "▶ Seguir mezcla"; }
  };
  document.querySelectorAll("#dj [data-fx]").forEach(function (b) {
    b.onclick = function () {
      var k = b.getAttribute("data-fx"); if (!ctx || !playing) { $("djPlay").click(); }
      if (k === "drop") { fx.drop = Math.floor(step / 16) + 1; b.classList.add("hit"); setTimeout(function () { b.classList.remove("hit"); }, 600); return; }
      fx[k] = !fx[k]; b.classList.toggle("act", fx[k]);
      if (k === "filter") { N.lpf.frequency.setTargetAtTime(fx.filter ? 700 : 18000, ctx.currentTime, 0.25); }
      if (k === "echo") { N.send.gain.setTargetAtTime(fx.echo ? 0.45 : 0, ctx.currentTime, 0.05); }
    };
  });
  // scratch: arrastrar el vinilo
  [deckA, deckB].forEach(function (dk) {
    var v = dk.querySelector(".vinyl"), last = null;
    v.addEventListener("pointerdown", function (e) { if (!ctx) return; v.setPointerCapture(e.pointerId); last = e.clientY; dk.classList.add("scr"); });
    v.addEventListener("pointermove", function (e) {
      if (last == null || !playing) return; var dy = e.clientY - last; if (Math.abs(dy) < 6) return; last = e.clientY;
      var t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; f.type = "bandpass"; f.Q.value = 6;
      f.frequency.setValueAtTime(dy > 0 ? 2500 : 600, t); f.frequency.exponentialRampToValueAtTime(dy > 0 ? 600 : 2500, t + 0.07); env(g, t, 0.003, 0.35, 0.07); s.connect(f); f.connect(g); g.connect(N.mix); s.start(t); s.stop(t + 0.1);
    });
    var end = function () { last = null; dk.classList.remove("scr"); }; v.addEventListener("pointerup", end); v.addEventListener("pointercancel", end);
  });
  $("djHide").onclick = function () { var m = root.classList.toggle("min"); this.textContent = m ? "Mostrar" : "Ocultar"; try { localStorage.setItem("wl_dj_hidden", m ? "1" : "0"); } catch (e) {} if (m && playing) $("djPlay").click(); if (!m) setTimeout(fit, 50); };
  if (root.classList.contains("min")) $("djHide").textContent = "Mostrar";
  document.addEventListener("visibilitychange", function () { if (document.hidden && playing) $("djPlay").click(); });
  paintXF(0);
})();
