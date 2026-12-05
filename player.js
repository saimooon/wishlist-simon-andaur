/* Reproductor navideño discreto: villancicos clásicos de dominio público,
   interpretados en vivo en el navegador (caja musical + acordes suaves). */
(function () {
  var bar = document.getElementById("mplayer");
  if (!bar) return;
  var $ = function (s) { return bar.querySelector(s); };
  var C4 = 60, D4 = 62, E4 = 64, F4 = 65, Fs4 = 66, G4 = 67, A4 = 69, B4 = 71, C5 = 72, D5 = 74, E5 = 76, F5 = 77, B3 = 59, D4s = 62;

  // [midi, duración en semicorcheas]
  var TRACKS = [
    { t: "Jingle Bells", bar: 16, sd: 0.095, bells: true, loops: 2, seq: [
      [E4,4],[E4,4],[E4,8],[E4,4],[E4,4],[E4,8],[E4,4],[G4,4],[C4,6],[D4,2],[E4,16],
      [F4,4],[F4,4],[F4,6],[F4,2],[F4,4],[E4,4],[E4,4],[E4,2],[E4,2],[E4,4],[D4,4],[D4,4],[E4,4],[D4,8],[G4,8],
      [E4,4],[E4,4],[E4,8],[E4,4],[E4,4],[E4,8],[E4,4],[G4,4],[C4,6],[D4,2],[E4,16],
      [F4,4],[F4,4],[F4,6],[F4,2],[F4,4],[E4,4],[E4,4],[E4,2],[E4,2],[G4,4],[G4,4],[F4,4],[D4,4],[C4,16]] },
    { t: "Noche de paz", bar: 12, sd: 0.15, loops: 2, seq: [
      [G4,3],[A4,1],[G4,2],[E4,6],[G4,3],[A4,1],[G4,2],[E4,6],[D5,4],[D5,2],[B4,6],[C5,4],[C5,2],[G4,6],
      [A4,4],[A4,2],[C5,3],[B4,1],[A4,2],[G4,3],[A4,1],[G4,2],[E4,6],[A4,4],[A4,2],[C5,3],[B4,1],[A4,2],[G4,3],[A4,1],[G4,2],[E4,6],
      [D5,4],[D5,2],[F5,3],[D5,1],[B4,2],[C5,6],[E5,6],[C5,3],[G4,1],[E4,2],[G4,3],[F4,1],[D4,2],[C4,12]] },
    { t: "We Wish You a Merry Christmas", bar: 12, sd: 0.09, bells: true, loops: 3, seq: [
      [G4,4],[G4,2],[A4,2],[G4,2],[Fs4,2],[E4,4],[E4,4],[E4,4],[A4,4],[A4,2],[B4,2],[A4,2],[G4,2],[Fs4,4],[D4,4],[D4,4],
      [B4,4],[B4,2],[C5,2],[B4,2],[A4,2],[G4,4],[E4,4],[D4,2],[D4,2],[E4,4],[A4,4],[Fs4,4],[G4,8],[D4,4]] },
    { t: "Deck the Halls", bar: 16, sd: 0.088, loops: 2, seq: [
      [G4,6],[F4,2],[E4,4],[D4,4],[C4,4],[D4,4],[E4,4],[C4,4],[D4,2],[E4,2],[F4,2],[D4,2],[E4,6],[D4,2],[C4,4],[B3,4],[C4,8],
      [G4,6],[F4,2],[E4,4],[D4,4],[C4,4],[D4,4],[E4,4],[C4,4],[D4,2],[E4,2],[F4,2],[D4,2],[E4,6],[D4,2],[C4,4],[B3,4],[C4,8],
      [D4,6],[E4,2],[F4,4],[D4,4],[E4,6],[F4,2],[G4,4],[D4,4],[E4,2],[Fs4,2],[G4,4],[A4,2],[B4,2],[C5,4],[B4,4],[A4,4],[G4,8],
      [G4,6],[F4,2],[E4,4],[D4,4],[C4,4],[D4,4],[E4,4],[C4,4],[A4,2],[A4,2],[A4,2],[A4,2],[G4,6],[F4,2],[E4,4],[D4,4],[C4,8]] },
    { t: "Joy to the World", bar: 16, sd: 0.1, loops: 2, seq: [
      [C5,4],[B4,3],[A4,1],[G4,6],[F4,2],[E4,4],[D4,4],[C4,6],[G4,2],[A4,6],[A4,2],[B4,6],[B4,2],[C5,14],[C5,2],
      [C5,2],[B4,2],[A4,2],[G4,2],[G4,3],[F4,1],[E4,2],[C5,2],[C5,2],[B4,2],[A4,2],[G4,2],[G4,3],[F4,1],[E4,4],
      [E4,2],[E4,2],[E4,2],[E4,2],[E4,1],[F4,1],[G4,6],[F4,1],[E4,1],[D4,2],[D4,2],[D4,2],[D4,1],[E4,1],[F4,6],[E4,1],[D4,1],
      [C4,2],[C5,4],[A4,2],[G4,3],[F4,1],[E4,2],[F4,2],[E4,4],[D4,4],[C4,12]] }
  ];
  var CH = { C: [48, 52, 55], F: [53, 57, 60], G: [55, 59, 62], Am: [57, 60, 64], Dm: [50, 53, 57], Em: [52, 55, 59], D: [50, 54, 57] };
  TRACKS.forEach(function (tr) {
    var p = 0; tr.ev = {}; tr.seq.forEach(function (n) { tr.ev[p] = n; p += n[1]; }); tr.len = p;
    tr.bars = Math.ceil(p / tr.bar); tr.ch = [];
    for (var b = 0; b < tr.bars; b++) { // armonización automática por compás
      var notes = []; for (var s = b * tr.bar; s < (b + 1) * tr.bar; s++) { var n = tr.ev[s]; if (n) for (var k = 0; k < n[1]; k++) notes.push(n[0] % 12); }
      var best = "C", bs = -1; for (var c in CH) { var pcs = CH[c].map(function (x) { return x % 12; }), sc = 0; notes.forEach(function (x) { if (pcs.indexOf(x) >= 0) sc++; }); if (c === "C" || c === "G" || c === "F") sc += 0.5; if (sc > bs) { bs = sc; best = c; } }
      tr.ch.push(CH[best]);
    }
    tr.total = tr.len * tr.loops;
  });

  var ctx = null, out = null, noiseBuf = null, playing = false, cur = 0, step = 0, nextT = 0, timer = null, vol = 0.5;
  try { var sv = localStorage.getItem("wl_mvol"); if (sv != null) vol = Number(sv); } catch (e) {}
  var mtof = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); out.gain.value = vol;
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18;
    var rv = ctx.createConvolver(), L = ctx.sampleRate * 1.8, ir = ctx.createBuffer(2, L, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) { var d = ir.getChannelData(ch); for (var i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3); }
    rv.buffer = ir; var wet = ctx.createGain(); wet.gain.value = 0.28;
    out.connect(comp); out.connect(rv); rv.connect(wet); wet.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate); var nd = noiseBuf.getChannelData(0); for (var j = 0; j < nd.length; j++) nd[j] = Math.random() * 2 - 1;
  }
  function box(t, m, dur) { // caja musical
    [[1, 0.16, 1.4], [2, 0.05, 0.6], [3.01, 0.025, 0.3]].forEach(function (h) {
      var o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.value = mtof(m + 12) * h[0];
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(h[1], t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(h[2], dur));
      o.connect(g); g.connect(out); o.start(t); o.stop(t + Math.max(h[2], dur) + 0.05);
    });
  }
  function pad(t, chord, dur) {
    chord.forEach(function (m, i) {
      var o = ctx.createOscillator(), g = ctx.createGain(); o.type = "triangle"; o.frequency.value = mtof(m - (i ? 0 : 12)); o.detune.value = (i - 1) * 4;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(i ? 0.025 : 0.05, t + 0.25); g.gain.setValueAtTime(i ? 0.025 : 0.05, t + dur - 0.2); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.1);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.15);
    });
  }
  function jingle(t, acc) { var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; f.type = "highpass"; f.frequency.value = 8000;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(acc ? 0.05 : 0.025, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.3); s.stop(t + 0.12); }

  function schedule(s, t) {
    var tr = TRACKS[cur], p = s % tr.len;
    var n = tr.ev[p]; if (n) box(t, n[0], n[1] * tr.sd);
    if (p % tr.bar === 0) pad(t, tr.ch[Math.floor(p / tr.bar)], tr.bar * tr.sd);
    if (tr.bells && p % 4 === 0) jingle(t, p % tr.bar === 0); else if (tr.bells && p % 2 === 0) jingle(t, false);
  }
  function tick() {
    var tr = TRACKS[cur];
    while (nextT < ctx.currentTime + 0.15) {
      if (step >= tr.total) { load(cur + 1, true); return; }
      schedule(step, nextT); step++; nextT += tr.sd;
    }
  }
  function load(i, keep) {
    cur = (i + TRACKS.length) % TRACKS.length; step = 0; if (ctx) nextT = ctx.currentTime + (keep ? 1.2 : 0.1);
    $(".mtitle").textContent = TRACKS[cur].t; $(".mnum").textContent = (cur + 1) + "/" + TRACKS.length; paint();
  }
  function fmt(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  function paint() {
    var tr = TRACKS[cur], tot = tr.total * tr.sd, el = Math.min(tot, step * tr.sd);
    $(".mprog i").style.transform = "scaleX(" + (el / tot).toFixed(3) + ")"; $(".mtime").textContent = fmt(el) + " / " + fmt(tot);
  }
  function play() { if (playing) return; if (!ctx) init(); ctx.resume(); playing = true; nextT = ctx.currentTime + 0.1; timer = setInterval(function () { tick(); paint(); }, 50); tick(); bar.classList.add("on"); $(".mplay").textContent = "⏸"; $(".mplay").setAttribute("aria-label", "Pausar"); }
  function pause() { playing = false; clearInterval(timer); if (ctx) ctx.suspend(); bar.classList.remove("on"); $(".mplay").textContent = "▶"; $(".mplay").setAttribute("aria-label", "Reproducir"); }
  var userPaused = false; try { userPaused = sessionStorage.getItem("wl_mpaused") === "1"; } catch (e) {}
  var pending = false;
  function setPaused(v) { userPaused = v; try { sessionStorage.setItem("wl_mpaused", v ? "1" : "0"); } catch (e) {} }
  $(".mplay").onclick = function () { pending = false; bar.classList.remove("wait"); if (playing) { pause(); setPaused(true); } else { play(); setPaused(false); } };
  $(".mnext").onclick = function () { load(cur + 1); if (playing && ctx) nextT = ctx.currentTime + 0.1; else if (pending) startNow(); };
  $(".mprev").onclick = function () { load(step * TRACKS[cur].sd > 3 ? cur : cur - 1); if (playing && ctx) nextT = ctx.currentTime + 0.1; else if (pending) startNow(); };
  // Autoplay: intenta sonar apenas carga; si el navegador lo bloquea, arranca con el primer toque/tecla en cualquier parte.
  var EVTS = ["pointerdown", "pointerup", "touchend", "keydown", "click"];
  function showGate() {
    var seen = false; try { seen = sessionStorage.getItem("wl_gate") === "1"; } catch (e) {}
    if (seen) return;
    var st = document.createElement("style");
    st.textContent = "#mgate{position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:rgba(8,6,16,.72);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);cursor:pointer;transition:opacity .45s}#mgate.out{opacity:0;pointer-events:none}#mgate .gc{text-align:center;color:#fff;font-family:inherit;padding:28px 34px;border-radius:22px;border:1px solid rgba(255,255,255,.12);background:rgba(20,16,34,.6);box-shadow:0 0 40px rgba(255,61,129,.25),0 0 80px rgba(61,242,255,.12);animation:gin .6s ease-out}#mgate .gt{font-size:13px;letter-spacing:.2em;text-transform:uppercase;opacity:.7}#mgate .gh{font-size:30px;font-weight:800;margin:6px 0 14px;background:linear-gradient(90deg,#ff3d81,#ffd23d,#3df2ff);-webkit-background-clip:text;background-clip:text;color:transparent}#mgate .gb{display:inline-block;padding:11px 22px;border-radius:999px;background:linear-gradient(90deg,#ff3d81,#a05cff);font-weight:700;font-size:15px;animation:gp 1.6s ease-in-out infinite}#mgate .gs{font-size:12px;opacity:.55;margin-top:12px}@keyframes gin{from{transform:scale(.9);opacity:0}}@keyframes gp{50%{box-shadow:0 0 22px rgba(255,61,129,.7)}}";
    document.head.appendChild(st);
    var g = document.createElement("div"); g.id = "mgate"; g.setAttribute("role", "button"); g.setAttribute("aria-label", "Entrar con música");
    g.innerHTML = '<div class="gc"><div class="gt">🎄 Navidad 2026</div><div class="gh">Wishlist de Simón</div><div class="gb">Entrar con música 🎵</div><div class="gs">Toca en cualquier parte</div></div>';
    document.body.appendChild(g);
    var close = function () { try { sessionStorage.setItem("wl_gate", "1"); } catch (e) {} g.classList.add("out"); setTimeout(function () { g.remove(); }, 500); };
    g.addEventListener("click", close);
    gateEl = close;
  }
  var gateEl = null;
  function startNow() { if (gateEl) { gateEl(); gateEl = null; } if (!pending) return; pending = false; bar.classList.remove("wait"); EVTS.forEach(function (e) { removeEventListener(e, onGesture, true); }); if (!playing) play(); }
  function onGesture(ev) { if (ev.target && ev.target.closest && ev.target.closest("#mplayer")) return; startNow(); }
  function autoStart() {
    if (userPaused) return;
    try {
      init();
      ctx.resume().then(function () { if (ctx.state === "running" && !playing && !userPaused) play(); });
    } catch (e) {}
    setTimeout(function () {
      if (playing || userPaused) return;
      pending = true; bar.classList.add("wait");
      EVTS.forEach(function (e) { addEventListener(e, onGesture, { capture: true, passive: true }); });
      showGate();
    }, 250);
  }
  var vb = $(".mvol"); function paintVol() { vb.textContent = vol === 0 ? "🔇" : vol < 0.4 ? "🔉" : "🔊"; }
  vb.onclick = function () { vol = vol === 0 ? 0.5 : vol === 0.5 ? 0.25 : vol === 0.25 ? 0.9 : 0; if (out) out.gain.setTargetAtTime(vol, ctx.currentTime, 0.05); try { localStorage.setItem("wl_mvol", vol); } catch (e) {} paintVol(); };
  paintVol(); load(0); autoStart();
})();
