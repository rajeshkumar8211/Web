(function(){
'use strict';
const C = window.CONFIG, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const fill = t => t.replace(/\{name\}/g, C.name).replace(/\{from\}/g, C.from);
const photo = i => C.photos[i % C.photos.length];
const ORDER = ['gift','lock','cake','camera','balloons','gallery','letter','quiz','game','finale'];
let current = -1, timers = [];

/* ---------- scene navigation (single page, so music never restarts) ---------- */
function go(name){
  const next = $(`[data-scene="${name}"]`), prev = $('.scene.active');
  timers.forEach(clearTimeout); timers = []; if (typeof stopMic === 'function') stopMic();
  const show = () => { next.classList.remove('leaving'); next.classList.add('active'); current = ORDER.indexOf(name); next.scrollTop = 0; if (INIT[name]) INIT[name](); };
  if (prev && prev !== next){ prev.classList.remove('active'); prev.classList.add('leaving'); setTimeout(()=>prev.classList.remove('leaving'),520); setTimeout(show,420); }
  else show();
}
const next = () => go(ORDER[current + 1]);
const later = (fn, ms) => timers.push(setTimeout(fn, ms));

/* ---------- confetti + petals ---------- */
const cv = $('#fx'), cx = cv.getContext('2d'); let bits = [];
function size(){ cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; }
addEventListener('resize', size); size();
const COLORS = ['#f4c9cf','#c9707e','#c9a45c','#f3dfb5','#fff','#e8a3b0'];
function confetti(x = innerWidth/2, y = innerHeight/2, n = 90){
  for (let i = 0; i < n; i++) bits.push({x, y, vx:(Math.random()-.5)*14, vy:Math.random()*-13-2, s:4+Math.random()*6, r:Math.random()*6, vr:(Math.random()-.5)*.4, c:COLORS[i%COLORS.length], life:140+Math.random()*60});
  if (bits.length === n) loop();
}
function loop(){
  cx.setTransform(1,0,0,1,0,0); cx.clearRect(0,0,cv.width,cv.height); cx.scale(devicePixelRatio, devicePixelRatio);
  bits = bits.filter(b => b.life-- > 0);
  bits.forEach(b => { b.vy += .25; b.x += b.vx; b.y += b.vy; b.vx *= .99; b.r += b.vr; cx.save(); cx.translate(b.x,b.y); cx.rotate(b.r); cx.globalAlpha = Math.min(1,b.life/40); cx.fillStyle = b.c; cx.fillRect(-b.s/2,-b.s/4,b.s,b.s/2); cx.restore(); });
  if (bits.length) requestAnimationFrame(loop); else cx.clearRect(0,0,cv.width,cv.height);
}
(function petals(){ const p = $('#petals'); for (let i = 0; i < 18; i++){ const e = document.createElement('span'); e.className = 'petal'; e.style.cssText = `left:${Math.random()*100}%;--dx:${(Math.random()-.5)*200}px;animation-duration:${9+Math.random()*9}s;animation-delay:${-Math.random()*14}s;transform:scale(${.6+Math.random()})`; p.appendChild(e); } })();

/* ---------- music: built-in synth melody, or your own file via config ---------- */
const music = { ctx:null, gain:null, audio:null, on:true, started:false,
  start(){
    if (this.started) return; this.started = true;
    if (C.musicFile){ this.audio = new Audio(C.musicFile); this.audio.loop = true; this.audio.volume = .5; this.audio.play().catch(()=>{}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC(); this.gain = this.ctx.createGain(); this.gain.gain.value = this.on ? .07 : 0; this.gain.connect(this.ctx.destination);
    // Happy Birthday: [semitones from C4, beats]
    const tune = [[0,.75],[0,.25],[2,1],[0,1],[5,1],[4,2],[0,.75],[0,.25],[2,1],[0,1],[7,1],[5,2],[0,.75],[0,.25],[12,1],[9,1],[5,1],[4,1],[2,1],[10,.75],[10,.25],[9,1],[5,1],[7,1],[5,2.5]];
    const beat = .5; let t = this.ctx.currentTime + .1;
    const play = () => { tune.forEach(([n,d]) => { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'triangle'; o.frequency.value = 261.63 * Math.pow(2, n/12); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(1,t+.03); g.gain.exponentialRampToValueAtTime(.001,t+d*beat); o.connect(g); g.connect(this.gain); o.start(t); o.stop(t+d*beat+.05); t += d*beat; }); t += 1.5; };
    play(); setInterval(() => { if (t - this.ctx.currentTime < 12) play(); }, 4000);
  },
  duck(d){ if (this.gain) this.gain.gain.value = d ? .005 : (this.on ? .07 : 0); if (this.audio) this.audio.volume = d ? .03 : .5; },
  set(on){ this.on = on; if (this.gain) this.gain.gain.value = on ? .07 : 0; if (this.audio) this.audio.muted = !on; if (this.ctx && on && this.ctx.state === 'suspended') this.ctx.resume(); $('#mute').classList.toggle('off', !on); }
};
$('#mute').onclick = () => { music.start(); music.set(!music.on); };

/* ---------- scene setup ---------- */
const INIT = {};
document.title = `A Birthday Surprise for ${C.name}`;

// 1 gift
INIT.gift = () => { $('#gift').classList.remove('open'); $('#openGift').disabled = false; };
function openGift(){
  music.start(); if (music.ctx && music.ctx.state === 'suspended') music.ctx.resume();
  $('#gift').classList.add('open'); $('#openGift').disabled = true;
  const r = $('#gift').getBoundingClientRect(); confetti(r.left + r.width/2, r.top + 40, 110);
  later(() => go('lock'), 1300);
}
$('#openGift').onclick = $('#gift').onclick = () => { if (!$('#openGift').disabled) openGift(); };

// 2 lock
let code = '';
function buildLock(){
  $('#lockPhoto').src = photo(0).src; $('#hint').textContent = C.hint;
  $('#dots').innerHTML = '<b></b>'.repeat(C.password.length);
  $('#pad').innerHTML = [1,2,3,4,5,6,7,8,9,'⌫',0,'✓'].map(k => `<button class="key ${k==='✓'?'go':''}" data-k="${k}" aria-label="${k}">${k}</button>`).join('');
}
INIT.lock = () => { code = ''; paint(); $('#lockMsg').innerHTML = '&nbsp;'; $('#pad').classList.remove('unlock'); };
function paint(){ $$('#dots b').forEach((d,i) => d.classList.toggle('on', i < code.length)); }
function check(){
  if (code === C.password){ $('#lockMsg').textContent = 'Unlocked!'; $('#pad').classList.add('unlock'); const r = $('#pad').getBoundingClientRect(); confetti(r.left + r.width/2, r.top, 120); later(() => go('cake'), 1100); }
  else { $('#lockMsg').textContent = 'Not quite, try again 💕'; const d = $('#dots'); d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); code = ''; later(paint, 450); }
}
$('#pad').addEventListener('click', e => { const b = e.target.closest('.key'); if (!b) return; const k = b.dataset.k;
  if (k === '⌫') code = code.slice(0,-1); else if (k === '✓'){ if (code.length === C.password.length) check(); else $('#lockMsg').textContent = `Enter all ${C.password.length} digits`; }
  else if (code.length < C.password.length){ code += k; if (code.length === C.password.length){ paint(); later(check, 250); return; } }
  paint(); });
addEventListener('keydown', e => { if (current !== 1) return; if (/^\d$/.test(e.key) && code.length < C.password.length){ code += e.key; paint(); if (code.length === C.password.length) later(check, 250); } else if (e.key === 'Backspace'){ code = code.slice(0,-1); paint(); } });

// 3 cake (Three.js, with CSS fallback) + microphone blow detection
let cake = null, mic = null;
function buildCake(){
  const host = $('#cakeCanvas');
  if (!window.THREE){ host.innerHTML = '<div class="cake-fallback">🎂</div>'; return { blow(){}, cut(){}, breath(){}, reset(){} }; }
  const T = THREE, W = host.clientWidth || 340, H = host.clientHeight || 320;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(36, W/H, .1, 100); camera.position.set(0, 5.4, 12.8); camera.lookAt(0, 1.9, 0);
  const rd = new T.WebGLRenderer({ antialias:true, alpha:true }); rd.setSize(W, H); rd.setPixelRatio(Math.min(devicePixelRatio, 2));
  rd.outputEncoding = T.sRGBEncoding; rd.toneMapping = T.ACESFilmicToneMapping; rd.toneMappingExposure = 1.15; host.innerHTML = ''; host.appendChild(rd.domElement);
  scene.add(new T.HemisphereLight(0xfff4ea, 0xf2c6cf, .9));
  const sun = new T.DirectionalLight(0xffffff, .9); sun.position.set(5, 9, 7); scene.add(sun);
  const rim = new T.DirectionalLight(0xffd9e0, .5); rim.position.set(-6, 4, -5); scene.add(rim);
  const g = new T.Group(); g.position.y = -.3; scene.add(g);
  const M = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color:c, roughness:.5 }, o));
  const P = (c, o = {}) => new T.MeshPhysicalMaterial(Object.assign({ color:c, roughness:.35, clearcoat:.6, clearcoatRoughness:.3 }, o));
  const gold = M(0xd4af6a, { metalness:.85, roughness:.28 });
  const SL = .9, slices = [];
  const free = a => { a = ((a % (Math.PI*2)) + Math.PI*2) % (Math.PI*2); return a > SL + .15; };
  const place = (m, r, a, y) => { m.position.set(Math.sin(a)*r, y, Math.cos(a)*r); g.add(m); return m; };
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'rgba(255,230,160,1)'); gr.addColorStop(.35,'rgba(255,190,90,.45)'); gr.addColorStop(1,'rgba(255,170,60,0)'); x.fillStyle = gr; x.fillRect(0,0,64,64); return new T.CanvasTexture(c); })();

  // contact shadow, stand and plate
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sx = sc.getContext('2d'), sg = sx.createRadialGradient(64,64,10,64,64,64); sg.addColorStop(0,'rgba(120,60,70,.38)'); sg.addColorStop(1,'rgba(120,60,70,0)'); sx.fillStyle = sg; sx.fillRect(0,0,128,128);
  const shadow = new T.Mesh(new T.PlaneGeometry(10, 10), new T.MeshBasicMaterial({ map:new T.CanvasTexture(sc), transparent:true, depthWrite:false })); shadow.rotation.x = -Math.PI/2; shadow.position.y = -.93; g.add(shadow);
  const stand = new T.Mesh(new T.CylinderGeometry(.7, 1.2, .75, 48), gold); stand.position.y = -.5; g.add(stand);
  const plate = new T.Mesh(new T.CylinderGeometry(3.3, 3.3, .16, 72), gold); plate.position.y = -.08; g.add(plate);
  const prim = new T.Mesh(new T.TorusGeometry(3.3, .07, 12, 72), gold); prim.rotation.x = Math.PI/2; g.add(prim);

  // tiers (each has a cut-able slice)
  function tier(r, h, y, color){ const mat = P(color, { side:T.DoubleSide });
    const a = new T.Mesh(new T.CylinderGeometry(r, r, h, 72, 1, false, SL, Math.PI*2 - SL), mat), s = new T.Mesh(new T.CylinderGeometry(r, r, h, 24, 1, false, 0, SL), mat);
    [a, s].forEach(m => { m.position.y = y; g.add(m); }); slices.push({ m:s, y }); }
  tier(2.4, 1.3, .65, 0xf7bccb); tier(1.55, 1.1, 1.85, 0xfff4e6);

  // icing drips + rings
  const white = P(0xffffff, { roughness:.25 }), pinkI = P(0xf3a6b8, { roughness:.25 });
  function arcRing(r, tube, y, mat){ const t = new T.Mesh(new T.TorusGeometry(r, tube, 12, 72, Math.PI*2 - SL), mat); t.rotation.z = Math.PI/2; const grp = new T.Group(); grp.add(t); grp.rotation.x = Math.PI/2; grp.position.y = y; g.add(grp); }
  function drips(r, yTop, n, mat, minL, maxL){ for (let i = 0; i < n; i++){ const a = i/n*Math.PI*2 + .1; if (!free(a)) continue; const L = minL + ((i*37) % 7)/7*(maxL - minL);
      place(new T.Mesh(new T.CylinderGeometry(.14, .14, L, 12), mat), r + .01, a, yTop - L/2); place(new T.Mesh(new T.SphereGeometry(.14, 12, 12), mat), r + .01, a, yTop - L); }
    arcRing(r + .01, .11, yTop, mat); }
  drips(2.4, 1.3, 20, white, .25, .75); drips(1.55, 2.4, 13, pinkI, .2, .55);

  // pearls, rosettes, cherries
  const pg = new T.SphereGeometry(.08, 12, 12), pearl = P(0xf6e3b4, { metalness:.5, roughness:.2 });
  [[2.44, .08, 44], [1.59, 1.4, 30]].forEach(([r, y, n]) => { for (let i = 0; i < n; i++){ const a = i/n*Math.PI*2; if (free(a)) place(new T.Mesh(pg, pearl), r, a, y); } });
  const rosM = P(0xffe6ea, { roughness:.3 });
  for (let i = 0; i < 16; i++){ const a = i/16*Math.PI*2 + .1; if (!free(a)) continue; const b = new T.Mesh(new T.SphereGeometry(.2, 16, 12), rosM); b.scale.y = .8; place(b, 2.0, a, 1.4); const c = new T.Mesh(new T.ConeGeometry(.12, .28, 12), rosM); place(c, 2.0, a, 1.62); }
  for (let i = 0; i < 12; i++){ const a = i/12*Math.PI*2 + .2; if (!free(a)) continue; const b = new T.Mesh(new T.SphereGeometry(.15, 14, 10), rosM); b.scale.y = .8; place(b, 1.38, a, 2.48); }
  const cherry = P(0xc8102e, { roughness:.15, clearcoat:1 }), stemM = M(0x4f7a3a);
  for (let i = 0; i < 6; i++){ const a = i/6*Math.PI*2 + .55; if (!free(a)) continue; place(new T.Mesh(new T.SphereGeometry(.17, 20, 16), cherry), 1.15, a, 2.52); const st = new T.Mesh(new T.CylinderGeometry(.015, .015, .25, 6), stemM); place(st, 1.15, a, 2.78); st.rotation.z = .3; }

  // flowers on the lower tier
  function flower(a, y, col){ if (!free(a)) return; const f = new T.Group(), pm = P(col, { roughness:.4 });
    for (let k = 0; k < 6; k++){ const p = new T.Mesh(new T.SphereGeometry(.2, 16, 12), pm), t = k/6*Math.PI*2; p.scale.set(1, 1.5, .35); p.position.set(Math.cos(t)*.24, Math.sin(t)*.24, 0); p.rotation.z = t - Math.PI/2; f.add(p); }
    const c = new T.Mesh(new T.SphereGeometry(.12, 12, 12), gold); c.position.z = .05; f.add(c);
    [-1, 1].forEach(s => { const l = new T.Mesh(new T.SphereGeometry(.16, 12, 8), M(0x8fbf8a)); l.scale.set(1.8, .6, .3); l.position.set(s*.5, -.38, -.02); l.rotation.z = -s*.5; f.add(l); });
    f.position.set(Math.sin(a)*2.43, y, Math.cos(a)*2.43); f.lookAt(Math.sin(a)*6, y, Math.cos(a)*6); g.add(f); }
  [1.3, 2.2, 3.1, 4.0, 4.9, 5.8].forEach((a, i) => flower(a, .72, i%2 ? 0xe9799a : 0xf4a3b9));

  // name label on the upper tier
  const lc = document.createElement('canvas'); lc.width = lc.height = 256; const lx = lc.getContext('2d'), ltex = new T.CanvasTexture(lc); ltex.encoding = T.sRGBEncoding;
  const drawLabel = () => { lx.clearRect(0,0,256,256); lx.fillStyle = '#fffaf0'; lx.beginPath(); lx.arc(128,128,126,0,7); lx.fill(); lx.strokeStyle = '#c9a45c'; lx.lineWidth = 8; lx.beginPath(); lx.arc(128,128,114,0,7); lx.stroke(); lx.textAlign = 'center'; lx.fillStyle = '#7b3f4a'; lx.font = '58px "Great Vibes",cursive'; lx.fillText('Happy', 128, 98); lx.fillText('Birthday', 128, 152); lx.font = 'italic 28px "Cormorant Garamond",serif'; lx.fillText(C.name, 128, 200); ltex.needsUpdate = true; };
  drawLabel(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawLabel);
  [2.6, 5.7].forEach(a => { const d = new T.Mesh(new T.CircleGeometry(.5, 40), new T.MeshStandardMaterial({ map:ltex, roughness:.5 })); d.position.set(Math.sin(a)*1.57, 1.85, Math.cos(a)*1.57); d.lookAt(Math.sin(a)*6, 1.85, Math.cos(a)*6); g.add(d); });

  // candles, flames, glow
  const flames = [], cm = [M(0xf4b6c2), M(0xfff1d0), M(0xe9799a)];
  for (let i = 0; i < 6; i++){ const a = i/6*Math.PI*2 + .3, x = Math.sin(a)*.85, z = Math.cos(a)*.85;
    const c = new T.Mesh(new T.CylinderGeometry(.075, .075, .8, 14), cm[i%3]); c.position.set(x, 2.8, z); g.add(c);
    const w = new T.Mesh(new T.CylinderGeometry(.012, .012, .1, 6), M(0x3a2a2a)); w.position.set(x, 3.24, z); g.add(w);
    const fg = new T.Group(); fg.position.set(x, 3.4, z); g.add(fg);
    const o = new T.Mesh(new T.SphereGeometry(.13, 14, 14), new T.MeshBasicMaterial({ color:0xffa43a })); o.scale.set(1, 1.8, 1); fg.add(o);
    const n = new T.Mesh(new T.SphereGeometry(.07, 12, 12), new T.MeshBasicMaterial({ color:0xfff4b8 })); n.scale.set(1, 1.7, 1); n.position.y = -.04; fg.add(n);
    const gl = new T.Sprite(new T.SpriteMaterial({ map:glowTex, blending:T.AdditiveBlending, transparent:true, depthWrite:false })); gl.scale.set(1.3, 1.3, 1); fg.add(gl);
    const l = new T.PointLight(0xffc766, .55, 5); l.position.y = .1; fg.add(l); flames.push({ fg, l, gl, p:Math.random()*6 }); }

  // sparkles
  const N = 70, pos = new Float32Array(N*3); for (let i = 0; i < N; i++){ const a = Math.random()*6.28, r = 2.5 + Math.random()*2.2; pos.set([Math.sin(a)*r, Math.random()*5 - .5, Math.cos(a)*r], i*3); }
  const sg2 = new T.BufferGeometry(); sg2.setAttribute('position', new T.BufferAttribute(pos, 3));
  const sparks = new T.Points(sg2, new T.PointsMaterial({ size:.28, map:glowTex, transparent:true, blending:T.AdditiveBlending, depthWrite:false })); g.add(sparks);

  let lit = true, cutP = 0, cutting = false, br = 0, brT = 0;
  (function anim(){ requestAnimationFrame(anim); if (current !== 2) return;
    if (!cutting) g.rotation.y += .004; const tt = performance.now()/1000; br += (brT - br)*.2;
    flames.forEach(o => { if (lit){ const s = 1 + Math.sin(tt*(12 + br*20) + o.p)*(.1 + br*.2); o.fg.scale.set(s, (1 - br*.35)*(1 + Math.sin(tt*9 + o.p)*.12), s); o.fg.rotation.z = -br*.7 + Math.sin(tt*5 + o.p)*.05; o.l.intensity = (.55 + Math.sin(tt*9 + o.p)*.2) * (1 - br*.4); }
      else { const k = Math.max(0, o.fg.scale.x - .07); o.fg.scale.set(k, k, k); o.l.intensity = Math.max(0, o.l.intensity - .04); } });
    sparks.rotation.y += .0015; sparks.material.opacity = .65 + Math.sin(tt*2)*.3;
    if (cutting && cutP < 1){ cutP += .02; slices.forEach(s => { s.m.position.x = Math.sin(SL/2)*cutP*1.5; s.m.position.z = Math.cos(SL/2)*cutP*1.5; s.m.position.y = s.y - cutP*.12; }); }
    rd.render(scene, camera); })();
  addEventListener('resize', () => { const w = host.clientWidth, h = host.clientHeight; if (!w) return; rd.setSize(w, h); camera.aspect = w/h; camera.updateProjectionMatrix(); });
  return {
    blow(){ lit = false; }, breath(v){ brT = v; },
    cut(){ g.rotation.y = -SL/2; cutting = true; },
    reset(){ lit = true; cutting = false; cutP = 0; brT = 0; flames.forEach(o => { o.fg.scale.set(1,1,1); o.l.intensity = .55; }); slices.forEach(s => s.m.position.set(0, s.y, 0)); }
  };
}
function stopMic(){ if (mic){ mic.stop(); mic = null; } music.duck(false); if (cake) cake.breath(0); }
function doBlow(){
  stopMic(); cake.blow(); $('#blow').classList.add('hide'); $('#blowTap').classList.add('hide'); $('#wish').textContent = C.wishText;
  const r = $('#cakeCanvas').getBoundingClientRect(); confetti(r.left + r.width/2, r.top + 60, 140);
  later(() => { $('#cut').classList.remove('hide'); $('#cakeNext').classList.remove('hide'); }, 1200);
}
async function listenMic(){
  $('#blow').classList.add('hide');
  $('#wish').textContent = 'Requesting microphone access…';
  let stream;
  try {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('secure-context');
    }
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation:false, noiseSuppression:false, autoGainControl:false }
    });
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('audio-not-supported');
    const ac = new AC();
    await ac.resume();
    const an = ac.createAnalyser();
    an.fftSize = 1024;
    ac.createMediaStreamSource(stream).connect(an);
    const buf = new Uint8Array(an.fftSize);
    let hot = 0, alive = true, frames = 0, base = 0;
    mic = { stop(){
      alive = false;
      stream.getTracks().forEach(t => t.stop());
      ac.close().catch(() => {});
    }};
    music.duck(true);
    $('#wish').textContent = 'Microphone ready! Blow towards your phone 🎤💨';
    (function tick(){
      if (!alive) return;
      an.getByteTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++){
        const d = (buf[i] - 128) / 128;
        sum += d * d;
      }
      const rms = Math.sqrt(sum / buf.length);
      if (frames++ < 25) {
        base = Math.max(base, rms);
      } else {
        const threshold = Math.max(.10, base * 2.5 + .045);
        cake.breath(Math.min(1, rms / threshold));
        hot = rms > threshold ? hot + 1 : Math.max(0, hot - 2);
        if (hot > 18) { doBlow(); return; }
      }
      requestAnimationFrame(tick);
    })();
  } catch (e) {
    if (stream) stream.getTracks().forEach(t => t.stop());
    $('#blow').classList.remove('hide');
    if (e.message === 'secure-context') {
      $('#wish').textContent = 'Mic needs HTTPS. Open this website using its https:// link (not a file or http link).';
    } else if (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError') {
      $('#wish').textContent = 'Microphone permission was blocked. Allow it in your browser site settings, then try again.';
    } else if (e.name === 'NotFoundError') {
      $('#wish').textContent = 'No microphone was found on this device.';
    } else {
      $('#wish').textContent = 'Microphone unavailable. Check permission and try again, or tap to blow.';
    }
    console.warn('Microphone setup failed:', e);
  }
}
INIT.cake = () => {
  stopMic(); $('#cakeSub').textContent = C.cakeText; $('#wish').innerHTML = '&nbsp;';
  $('#blow').classList.remove('hide'); $('#blowTap').classList.remove('hide'); $('#cut').classList.add('hide'); $('#cakeNext').classList.add('hide');
  if (!cake) cake = buildCake(); else cake.reset();
};
$('#blow').onclick = listenMic;
$('#blowTap').onclick = doBlow;
$('#cut').onclick = () => { cake.cut(); $('#cut').classList.add('hide'); const r = $('#cakeCanvas').getBoundingClientRect(); confetti(r.left + r.width/2, r.top + 120, 100); };
$('#cakeNext').onclick = next;

// 4 camera
let shots = 0;
INIT.camera = () => { shots = 0; $('#photoOut').classList.remove('show'); $('#camNext').classList.add('hide'); $('.tip').style.display = ''; };
$('#camera').onclick = () => {
  const cam = $('#camera'), out = $('#photoOut'), p = photo(shots + 1); $('.tip').style.display = 'none';
  out.classList.remove('show'); cam.classList.remove('shot'); void cam.offsetWidth; cam.classList.add('shot');
  $('#camPhoto').src = p.src; $('#camPhoto').alt = p.caption; $('#camCap').textContent = p.caption;
  later(() => out.classList.add('show'), 450); shots++;
  if (shots >= 2) later(() => $('#camNext').classList.remove('hide'), 1500);
};
$('#camNext').onclick = next;

// 5 balloons
let popped = 0;
const BAL = ['#f4a3b3','#f7c98b','#f1a07f','#c9b5e6','#f6b8c8'];
INIT.balloons = () => {
  popped = 0; $('#balNext').classList.add('hide'); const sky = $('#sky'); sky.innerHTML = '';
  const n = C.balloonMessages.length, pos = [[8,2],[58,6],[30,48],[72,52],[48,18],[10,50]];
  C.balloonMessages.forEach((m, i) => { const b = document.createElement('button'); b.className = 'balloon'; b.setAttribute('aria-label','Pop balloon'); b.style.cssText = `left:${pos[i%6][0]}%;top:${pos[i%6][1]}%;background:${BAL[i%5]};animation-delay:${-i*.7}s`;
    b.onclick = () => { b.classList.add('pop'); const r = b.getBoundingClientRect(); confetti(r.left + 36, r.top + 40, 40);
      const nt = document.createElement('p'); nt.className = 'note'; nt.textContent = m; nt.style.cssText = `left:calc(${pos[i%6][0]}% - 25px);top:calc(${pos[i%6][1]}% + 20px)`; sky.appendChild(nt);
      popped++; count(); if (popped === n) later(() => $('#balNext').classList.remove('hide'), 600); };
    sky.appendChild(b); });
  count();
};
function count(){ $('#balloonCount').textContent = `${popped} / ${C.balloonMessages.length} popped`; }
$('#balNext').onclick = next;

// 6 gallery
INIT.gallery = () => {
  const wall = $('#wall'); wall.innerHTML = ''; const pos = [[2,2],[34,0],[64,6],[6,44],[38,40],[66,46]];
  C.photos.slice(0,6).forEach((p, i) => { const f = document.createElement('figure'); f.className = 'polaroid'; f.style.cssText = `left:${pos[i][0]}%;top:${pos[i][1]}%;--r:${(i%2?1:-1)*(3+i)}deg`;
    f.innerHTML = `<span class="tape"></span><img src="${p.src}" alt="${p.caption}"><figcaption>${p.caption}</figcaption>`;
    f.onclick = () => { const was = f.classList.contains('top'); $$('#wall .polaroid').forEach(x => x.classList.remove('top')); if (!was) f.classList.add('top'); };
    wall.appendChild(f); });
};
$('#galNext').onclick = next;

// 7 letter
let typed = false;
INIT.letter = () => { typed = false; $('#env').classList.remove('open'); $('#letterText').textContent = ''; $('#letNext').classList.add('hide'); $('#envHint').textContent = 'Tap the envelope to open it'; };
$('#env').onclick = () => {
  if (typed) return; typed = true; $('#env').classList.add('open'); $('#envHint').textContent = '';
  const txt = fill(C.letter), el = $('#letterText'); let i = 0;
  later(function t(){ el.textContent = txt.slice(0, ++i); if (i < txt.length) timers.push(setTimeout(t, 35)); else $('#letNext').classList.remove('hide'); }, 1700);
  setTimeout(() => $('#letNext').classList.remove('hide'), 1700 + 35 * txt.length + 3000);
};
$('#letNext').onclick = next;

// 8 quiz
let qi = 0, score = 0;
INIT.quiz = () => { qi = 0; score = 0; quiz(); };
function quiz(){
  const box = $('#quizBox'), q = C.quiz[qi];
  if (!q){ box.innerHTML = `<span class="tag">All done</span><h3>You scored ${score} out of ${C.quiz.length}${score === C.quiz.length ? '. Perfect!' : '. Not bad at all!'}</h3><button class="btn" id="qNext">Continue</button>`; $('#qNext').onclick = next; if (score) confetti(innerWidth/2, innerHeight/2, 80); return; }
  box.innerHTML = `<span class="tag">Question ${qi+1} of ${C.quiz.length}</span><h3>${q.q}</h3>` + q.options.map((o,i) => `<button class="opt" data-i="${i}">${o}</button>`).join('') + '<p class="msg" id="qMsg">&nbsp;</p>';
  $$('.opt').forEach(b => b.onclick = () => { if ($('.opt.ok,.opt.bad')) return; const i = +b.dataset.i, ok = i === q.answer; b.classList.add(ok ? 'ok' : 'bad'); if (!ok) $$('.opt')[q.answer].classList.add('ok'); else score++;
    $('#qMsg').textContent = ok ? 'Yes, you remembered!' : 'So close, but now you know.'; later(() => { qi++; quiz(); }, 1300); });
}

// 9 game
let first = null, lock = false, moves = 0, pairs = 0;
INIT.game = () => {
  first = null; lock = false; moves = 0; pairs = 0; $('#gameMsg').innerHTML = '&nbsp;'; $('#gameNext').classList.add('hide');
  const icons = C.memoryIcons.slice(0,6), deck = icons.concat(icons).map(v => [Math.random(), v]).sort((a,b) => a[0]-b[0]).map(x => x[1]);
  $('#grid').innerHTML = deck.map(v => `<button class="tile" data-v="${v}" aria-label="Card"><div class="b"></div><div class="f">${v}</div></button>`).join('');
  stats(); $$('.tile').forEach(t => t.onclick = () => flip(t));
};
function stats(){ $('#moves').textContent = `${moves} moves`; $('#pairs').textContent = `${pairs} / 6 pairs`; }
function flip(t){
  if (lock || t.classList.contains('flip') || t.classList.contains('done')) return; t.classList.add('flip');
  if (!first){ first = t; return; } moves++; lock = true;
  if (first.dataset.v === t.dataset.v){ [first, t].forEach(x => { x.classList.remove('flip'); x.classList.add('done'); }); const r = t.getBoundingClientRect(); confetti(r.left + r.width/2, r.top, 25); pairs++; first = null; lock = false; stats();
    if (pairs === 6){ $('#gameMsg').textContent = C.gameDone; confetti(innerWidth/2, innerHeight/2, 150); later(() => $('#gameNext').classList.remove('hide'), 600); } }
  else { const a = first; first = null; later(() => { a.classList.remove('flip'); t.classList.remove('flip'); lock = false; }, 800); stats(); }
}
$('#restart').onclick = INIT.game; $('#gameNext').onclick = next;

// 10 finale
INIT.finale = () => {
  $('#finTitle').textContent = C.finaleTitle;
  const col = $('#collage'); col.innerHTML = ''; const spots = [[3,6],[72,4],[2,56],[74,58],[38,70],[40,2]];
  C.photos.slice(0,6).forEach((p, i) => { const f = document.createElement('figure'); f.className = 'polaroid'; f.style.cssText = `left:${spots[i][0]}%;top:${spots[i][1]}%;--r:${(i%2?1:-1)*(5+i)}deg;--r2:${(i%2?-1:1)*4}deg;animation-delay:${-i}s;transform:rotate(${(i%2?1:-1)*(5+i)}deg)`; f.innerHTML = `<span class="tape"></span><img src="${p.src}" alt="${p.caption}">`; col.appendChild(f); });
  let k = 0; const say = () => { const m = $('#finMsg'); m.style.opacity = 0; setTimeout(() => { m.textContent = C.finaleMessages[k++ % C.finaleMessages.length]; m.style.opacity = 1; }, 400); };
  say(); (function tick(){ if (current !== 9) return; confetti(Math.random()*innerWidth, innerHeight*.15, 40); if (k % 1 === 0) timers.push(setTimeout(tick, 1600)); })();
  (function msgs(){ timers.push(setTimeout(() => { if (current !== 9) return; say(); msgs(); }, 3600)); })();
};
$('#replay').onclick = () => go('gift');

/* ---------- boot ---------- */
$('#giftTitle').textContent = `A Birthday Surprise for ${C.name}`;
buildLock(); go('gift');
})();
