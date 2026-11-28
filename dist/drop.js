'use strict';

// Water on a leaf. A large drop follows the pointer, merges with smaller beads like liquid does,
// leaves a wet trail and sends ripples across the photo. It refracts the photo and the Hangul
// wordmark, which are painted into one texture. Without WebGL the page keeps the plain photo.
(() => {
  const hero = document.querySelector('.hero');
  const canvas = document.querySelector('.hero-gl');
  const photo = document.querySelector('.hero-photo');
  const wordmark = document.querySelector('.hero-kr');
  const copy = document.querySelector('.hero-copy');
  if (!hero || !canvas || !photo || !wordmark) return;

  const root = document.documentElement;
  const gl = canvas.getContext('webgl', {
    alpha: false, antialias: false, depth: false, stencil: false,
    premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance'
  });
  if (!gl) return;

  const MAX = 16;
  const RIPPLES = 3;

  const VERT = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() { vUv = aPos * .5 + .5; gl_Position = vec4(aPos, 0., 1.); }
  `;
  const FRAG = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    #define MAXD ${MAX}
    varying vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform vec4 uDrops[MAXD];
    uniform int uCount;
    uniform vec2 uVel;
    uniform float uTime;
    uniform float uK;
    uniform float uMaxR;
    uniform vec4 uRipples[${RIPPLES}];
    uniform float uRipW;
    uniform float uPx;

    vec3 tex(vec2 px) { return texture2D(uTex, clamp(px / uRes, vec2(.0005), vec2(.9995))).rgb; }

    // The main drop (index 0) stretches behind its direction of travel and wobbles slightly.
    vec2 shape(int i, vec2 d) {
      if (i != 0) return d;
      float speed = length(uVel);
      vec2 dir = speed > .001 ? uVel / speed : vec2(1., 0.);
      float s = clamp(speed * .016, 0., .34);
      float along = dot(d, dir);
      vec2 across = d - dir * along;
      float k = along < 0. ? 1. + s * 1.5 : 1. + s * .45;
      vec2 ds = dir * (along / k) + across * (1. + s * .3);
      float ang = atan(ds.y, ds.x);
      return ds / (1. + .02 * sin(ang * 3. + uTime * 1.1) + .012 * sin(ang * 5. - uTime * .8));
    }

    void main() {
      vec2 px = vUv * uRes;

      vec2 rip = vec2(0.);
      float glow = 0.;
      for (int j = 0; j < ${RIPPLES}; j++) {
        vec4 R = uRipples[j];
        if (R.w > .001) {
          vec2 rd = px - R.xy;
          float dist = length(rd);
          float x = dist - R.z;
          float wave = sin(x / (uRipW * .3)) * exp(-x * x / (2. * uRipW * uRipW)) * R.w;
          rip += rd / max(dist, 1.) * wave * uRipW * .3;
          glow += wave;
        }
      }
      vec2 sp = px + rip;
      vec3 base = tex(sp) * (1. + glow * .2) + vec3(.02, .03, .02) * max(glow, 0.);

      float dmin = 1e6;
      for (int i = 0; i < MAXD; i++) {
        if (i >= uCount) break;
        vec4 D = uDrops[i];
        dmin = min(dmin, length(shape(i, px - D.xy)) - D.z);
      }
      if (dmin > uMaxR * .9 + uK * 2.) { gl_FragColor = vec4(base, 1.); return; }

      // Smooth union of all drops: where two come close a liquid bridge forms between them.
      float sum = 0.;
      vec2 grad = vec2(0.);
      float rl = 0.;
      vec2 cen = vec2(0.);
      for (int i = 0; i < MAXD; i++) {
        if (i >= uCount) break;
        vec4 D = uDrops[i];
        vec2 d = shape(i, px - D.xy);
        float len = length(d);
        float w = exp(-(len - D.z - dmin) / uK);
        sum += w;
        grad += w * d / max(len, .001);
        rl += w * D.z;
        cen += w * D.xy;
      }
      float sdf = dmin - uK * log(sum);
      rl = max(rl / sum, 1.);
      cen /= sum;
      vec2 n = grad / max(length(grad), .0001);
      vec2 L = normalize(vec2(-.55, .72));

      // Outside: contact shadow toward bottom right and a thin line of focused light.
      float sdfS = sdf - dot(n, vec2(.18, -.24) * rl);
      float shadow = 1. - smoothstep(-.5 * rl, .32 * rl, sdfS);
      float lit = exp(-pow((sdf - .07 * rl) / (.05 * rl + 1.), 2.)) * pow(max(0., dot(n, -L)), 4.);
      vec3 outside = base * (1. - .46 * shadow) + base * lit * .8 + vec3(.035, .045, .03) * lit;

      // Inside: a convex lens. Magnified in the middle, flipped near the rim.
      float rho = clamp(1. + sdf / rl, 0., 1.);
      float h = sqrt(max(0., 1. - rho * rho));
      float bend = pow(1. - h, 1.35);
      vec2 center = cen + (sp - cen) * .56;
      vec2 off = n * rl * bend * 1.08;
      vec3 inside;
      inside.r = tex(center - off).r;
      inside.g = tex(center - off * 1.035).g;
      inside.b = tex(center - off * 1.075).b;
      inside = inside * 1.16 + .022;
      float rim = smoothstep(.6, 1., rho);
      inside *= 1. - .46 * rim * rim;
      float caustic = smoothstep(.3, .82, rho) * (1. - smoothstep(.84, .99, rho)) * max(0., dot(n, -L));
      inside += vec3(.8, .95, .78) * caustic * .26;
      // Highlights keep a minimum size so small beads still catch the light.
      vec2 q = px - cen;
      float s1 = max(rl * .085, 1.5 * uPx);
      float s2 = max(rl * .036, 1. * uPx);
      vec2 hp = (q - vec2(-.33, .4) * rl) * vec2(1., 1.75);
      vec2 hp2 = q - vec2(.36, -.44) * rl;
      float small = 1. - smoothstep(14. * uPx, 40. * uPx, rl);
      inside += vec3(1.) * (exp(-dot(hp, hp) / (2. * s1 * s1)) * (.9 + small * .1) + exp(-dot(hp2, hp2) / (2. * s2 * s2)) * .28);
      inside += vec3(.05, .07, .05) * small;
      float depth = -sdf;
      float edge = exp(-pow((depth - max(rl * .025, 1.2)) / max(rl * .016, .9), 2.));
      inside = mix(inside, inside * .3, edge * .55);

      float mask = 1. - smoothstep(-1.1, .9, sdf);
      gl_FragColor = vec4(mix(outside, inside, mask), 1.);
    }
  `;

  const compose = document.createElement('canvas');
  const ctx = compose.getContext('2d');
  let program, uni, texture, source;
  let ready = false;
  let visible = true;
  let motion = root.classList.contains('motion');
  let raf = 0;
  let dpr = 1;
  let lowQuality = false;
  let width = 0, height = 0, unit = 1;
  let baseR = 80, maxR = 120;
  let rest = {x: 0, y: 0};
  let area = {x0: 0, x1: 0, y0: 0, y1: 0, avoid: null};
  let target = {x: 0, y: 0};
  let lastPointer = -1e9; // simulation seconds
  let pointerInside = false;
  let travel = 0;
  let clock = 0;
  let lastFrame = 0;
  let acc = 0;
  let slowFrames = 0, frames = 0;
  const main = {x: 0, y: 0, vx: 0, vy: 0, r: 0, rv: 0, tr: 0};
  let beads = [];
  let ripples = [];
  let respawns = [];
  const dropData = new Float32Array(MAX * 4);
  const rippleData = new Float32Array(RIPPLES * 4);
  const rand = (a, b) => a + Math.random() * (b - a);

  function shader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { gl.deleteShader(sh); return null; }
    return sh;
  }

  function setupGl() {
    const vs = shader(gl.VERTEX_SHADER, VERT);
    const fs = shader(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return false;
    program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    uni = {};
    ['uTex', 'uRes', 'uDrops', 'uCount', 'uVel', 'uTime', 'uK', 'uMaxR', 'uRipples', 'uRipW', 'uPx'].forEach(name => {
      uni[name] = gl.getUniformLocation(program, name);
    });
    texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(uni.uTex, 0);
    return true;
  }

  function objectPosition() {
    const map = {left: 0, top: 0, center: .5, right: 1, bottom: 1};
    return getComputedStyle(photo).objectPosition.split(/\s+/)
      .map(v => (v in map ? map[v] : parseFloat(v) / 100));
  }

  // Paint the photo and the wordmark exactly where the HTML puts them, then upload as one texture.
  function paint() {
    const box = hero.getBoundingClientRect();
    dpr = lowQuality ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    width = box.width;
    height = box.height;
    unit = Math.max(.55, Math.min(1.25, Math.min(width, height) / 860));
    const W = Math.max(1, Math.round(width * dpr));
    const H = Math.max(1, Math.round(height * dpr));
    compose.width = canvas.width = W;
    compose.height = canvas.height = H;
    gl.viewport(0, 0, W, H);

    const [px, py] = objectPosition();
    const scale = Math.max(W / source.naturalWidth, H / source.naturalHeight);
    const dw = source.naturalWidth * scale;
    const dh = source.naturalHeight * scale;
    ctx.drawImage(source, (W - dw) * px, (H - dh) * py, dw, dh);

    const style = getComputedStyle(wordmark);
    ctx.font = `${style.fontWeight} ${parseFloat(style.fontSize) * dpr}px ${style.fontFamily}`;
    ctx.fillStyle = style.getPropertyValue('--kr-ink').trim() || '#eef2eb';
    ctx.textBaseline = 'alphabetic';
    const metrics = ctx.measureText('웰');
    const ascent = metrics.fontBoundingBoxAscent;
    const descent = metrics.fontBoundingBoxDescent;
    // Layout boxes without the entrance animation, so the painted glyphs match the final position.
    const wm = wordmark.getBoundingClientRect();
    const glyphBox = span => ({
      left: wm.left - box.left + span.offsetLeft,
      top: wm.top - box.top + span.offsetTop,
      width: span.offsetWidth,
      height: span.offsetHeight
    });
    const glyphs = [...wordmark.querySelectorAll('span')];
    glyphs.forEach(span => {
      const r = glyphBox(span);
      const baseline = r.top * dpr + (r.height * dpr - (ascent + descent)) / 2 + ascent;
      ctx.fillText(span.textContent, r.left * dpr, baseline);
    });

    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, compose);

    const mid = glyphBox(glyphs[1]);
    rest = {x: mid.left + mid.width * .42, y: mid.top + mid.height * .55};
    baseR = Math.max(44, Math.min(112, Math.min(width, height) * .1));
    maxR = baseR * 1.55;

    const c = copy ? copy.getBoundingClientRect() : null;
    const narrow = width < 700;
    const topY = (document.querySelector('.bar')?.offsetHeight || 64) + 24;
    area = narrow
      ? {x0: 16, x1: width - 16, y0: topY, y1: (c ? c.top - box.top : height * .55) - 24, avoid: null}
      : {x0: width * .4, x1: width - 18, y0: topY, y1: height - 26,
         avoid: c ? {x0: c.left - box.left - 24, x1: c.right - box.left + 24, y0: c.top - box.top - 24, y1: height} : null};
  }

  function freeSpot(r) {
    if (area.x1 - area.x0 < r * 4 || area.y1 - area.y0 < r * 4) return null;
    for (let attempt = 0; attempt < 40; attempt++) {
      const x = rand(area.x0 + r, area.x1 - r);
      const y = rand(area.y0 + r, area.y1 - r);
      const a = area.avoid;
      if (a && x > a.x0 && x < a.x1 && y > a.y0 && y < a.y1) continue;
      if (Math.hypot(x - main.x, y - main.y) < main.r + r + 50 * unit) continue;
      if (beads.some(b => Math.hypot(x - b.x, y - b.y) < b.r0 + r + 26 * unit)) continue;
      return {x, y};
    }
    return null;
  }

  function addBead(delay = 0, grown = false) {
    if (beads.length >= MAX - 1) return;
    const r0 = rand(8, 23) * unit;
    const spot = freeSpot(r0);
    if (!spot) return;
    beads.push({x: spot.x, y: spot.y, r: grown ? r0 : 0, r0, born: clock + delay, kind: 'bead', absorbing: false});
  }

  function seedBeads(staggered) {
    beads = [];
    respawns = [];
    const count = width < 700 ? 7 : 12;
    for (let i = 0; i < count; i++) addBead(staggered ? .15 + i * .09 : 0, !staggered);
  }

  function addRipple(x, y, strength) {
    if (ripples.length >= RIPPLES) ripples.shift();
    ripples.push({x, y, t0: clock, strength});
  }

  // Fixed 60 Hz simulation step, in CSS pixels.
  function simulate() {
    clock += 1 / 60;
    const idle = !pointerInside && clock - lastPointer > 2.6;
    if (idle) {
      const ax = Math.min(width * .16, 190);
      const ay = Math.min(height * .2, 200);
      target.x = rest.x + Math.sin(clock * .23) * ax + Math.sin(clock * .51 + 1.3) * ax * .25;
      target.y = rest.y + Math.sin(clock * .17 + .6) * ay + Math.cos(clock * .43) * ay * .2;
      const edge = main.r * 1.2 + 8;
      target.x = Math.max(edge, Math.min(width - edge, target.x));
      target.y = Math.max(edge, Math.min((width < 700 ? area.y1 : height) - edge, target.y));
    }
    main.vx = (main.vx + (target.x - main.x) * .055) * .8;
    main.vy = (main.vy + (target.y - main.y) * .055) * .8;
    main.x += main.vx;
    main.y += main.vy;
    main.tr += (baseR - main.tr) * .0025;
    main.rv = (main.rv + (main.tr - main.r) * .1) * .74;
    main.r = Math.max(0, main.r + main.rv);

    // A fast drop leaves small drops behind it.
    const speed = Math.hypot(main.vx, main.vy);
    travel += speed;
    if (speed > 5 * unit && travel > 40 * unit && main.r > baseR * .6) {
      travel = 0;
      if (beads.filter(b => b.kind === 'trail').length < 4 && beads.length < MAX - 1 && Math.random() < .6) {
        const r0 = rand(3, 6.5) * unit;
        beads.push({
          x: main.x - main.vx / speed * main.r * .95 + rand(-4, 4),
          y: main.y - main.vy / speed * main.r * .95 + rand(-4, 4),
          r: r0, r0, born: clock, life: rand(1.4, 2.6), kind: 'trail', absorbing: false
        });
        main.tr = Math.sqrt(Math.max((baseR * .85) ** 2, main.tr * main.tr - r0 * r0));
      }
    }

    for (let i = beads.length - 1; i >= 0; i--) {
      const b = beads[i];
      const age = clock - b.born;
      if (b.absorbing) {
        b.x += (main.x - b.x) * .22;
        b.y += (main.y - b.y) * .22;
        b.r *= .86;
        if (b.r < .6) {
          beads.splice(i, 1);
          if (b.kind === 'bead') respawns.push(clock + rand(2.5, 5.5));
        }
        continue;
      }
      if (age < 0) continue;
      if (b.kind === 'trail') {
        b.r = b.r0 * Math.max(0, 1 - age / b.life) ** .6;
        if (age > b.life) { beads.splice(i, 1); continue; }
      } else {
        b.r += (b.r0 - b.r) * .06;
      }
      const dx = b.x - main.x;
      const dy = b.y - main.y;
      const dist = Math.hypot(dx, dy) || 1;
      const gap = dist - main.r - b.r;
      const ripe = age > (b.kind === 'trail' ? .7 : .4) && main.r > baseR * .5;
      if (ripe && gap < -b.r * .6) {
        b.absorbing = true;
        main.tr = Math.min(maxR, Math.sqrt(main.tr * main.tr + b.r * b.r));
      } else if (ripe && gap < 24 * unit) {
        const pull = (1 - Math.max(0, gap) / (24 * unit)) * .8;
        b.x -= dx / dist * pull;
        b.y -= dy / dist * pull;
      }
    }

    for (let i = respawns.length - 1; i >= 0; i--) {
      if (clock >= respawns[i]) { respawns.splice(i, 1); addBead(); }
    }
    ripples = ripples.filter(r => clock - r.t0 < 2.4);
  }

  function upload() {
    const H = height;
    let n = 0;
    const put = (x, y, r) => {
      dropData[n * 4] = x * dpr;
      dropData[n * 4 + 1] = (H - y) * dpr;
      dropData[n * 4 + 2] = r * dpr;
      dropData[n * 4 + 3] = 0;
      n++;
    };
    if (main.r > .5) put(main.x, main.y, main.r); else put(-1e4, -1e4, 0);
    for (const b of beads) {
      if (n >= MAX) break;
      if (b.r > .5) put(b.x, b.y, b.r);
    }
    rippleData.fill(0);
    ripples.forEach((r, i) => {
      const age = clock - r.t0;
      rippleData[i * 4] = r.x * dpr;
      rippleData[i * 4 + 1] = (H - r.y) * dpr;
      rippleData[i * 4 + 2] = age * 430 * unit * dpr;
      rippleData[i * 4 + 3] = r.strength * Math.exp(-age * 1.5) * Math.min(1, age * 8);
    });
    gl.uniform2f(uni.uRes, canvas.width, canvas.height);
    gl.uniform4fv(uni.uDrops, dropData);
    gl.uniform1i(uni.uCount, n);
    gl.uniform2f(uni.uVel, main.vx * dpr, -main.vy * dpr);
    gl.uniform1f(uni.uTime, clock);
    gl.uniform1f(uni.uK, 9 * unit * dpr);
    gl.uniform1f(uni.uMaxR, Math.max(main.r, 20) * dpr);
    gl.uniform4fv(uni.uRipples, rippleData);
    gl.uniform1f(uni.uRipW, 34 * unit * dpr);
    gl.uniform1f(uni.uPx, dpr);
  }

  function draw() {
    upload();
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function step(time) {
    raf = 0;
    if (!ready || !motion || !visible || document.hidden) { lastFrame = 0; return; }
    const dt = lastFrame ? Math.min(time - lastFrame, 100) : 16.7;
    lastFrame = time;
    acc += dt;
    let steps = 0;
    while (acc >= 16.67 && steps < 4) { simulate(); acc -= 16.67; steps++; }
    if (steps === 4) acc = 0;
    draw();

    // On a slow GPU drop to one device pixel per CSS pixel.
    frames++;
    if (dt > 30) slowFrames++;
    if (!lowQuality && frames > 120 && slowFrames / frames > .5 && dpr > 1) {
      lowQuality = true;
      paint();
    }
    if (frames > 600) { frames = 0; slowFrames = 0; }
    raf = requestAnimationFrame(step);
  }

  function still() {
    main.x = rest.x;
    main.y = rest.y;
    main.vx = main.vy = main.rv = 0;
    main.r = main.tr = baseR;
    beads = beads.filter(b => b.kind === 'bead' && !b.absorbing);
    beads.forEach(b => { b.r = b.r0; b.born = Math.min(b.born, clock); });
    ripples = [];
  }

  function run() {
    if (!ready) return;
    if (motion) {
      if (!raf && visible && !document.hidden) { lastFrame = 0; raf = requestAnimationFrame(step); }
    } else {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      still();
      draw();
    }
  }

  function show() {
    main.x = target.x = rest.x;
    main.y = target.y = rest.y;
    if (motion) {
      // The drop lands on the leaf, beads condense around it.
      main.r = 0;
      main.tr = baseR;
      seedBeads(true);
      addRipple(rest.x, rest.y, 1);
    } else {
      seedBeads(false);
      still();
    }
    draw();
    canvas.classList.add('is-ready');
    wordmark.classList.add('is-baked');
    ready = true;
    run();
  }

  function init() {
    if (!setupGl()) return;
    try { paint(); } catch { return; }
    const wait = motion ? Math.max(0, 1450 - performance.now()) : 0;
    setTimeout(show, wait);
  }

  function loadSource() {
    return new Promise((resolve, reject) => {
      // file:// images taint WebGL textures, so a local copy is shipped as a data URL.
      if (location.protocol === 'file:') {
        const script = document.createElement('script');
        script.src = 'hero-texture.js';
        script.onload = () => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = window.WELLSEED_HERO_TEXTURE;
        };
        script.onerror = reject;
        document.head.append(script);
        return;
      }
      if (photo.complete && photo.naturalWidth) resolve(photo);
      else {
        photo.addEventListener('load', () => resolve(photo), {once: true});
        photo.addEventListener('error', reject, {once: true});
      }
    });
  }

  const fontsReady = document.fonts && document.fonts.load
    ? document.fonts.load('700 100px "Gothic A1"', '웰씨드').catch(() => {})
    : Promise.resolve();
  Promise.all([loadSource(), fontsReady]).then(([img]) => {
    source = img;
    init();
  }).catch(() => {});

  function local(event) {
    const box = hero.getBoundingClientRect();
    return {x: event.clientX - box.left, y: event.clientY - box.top};
  }
  hero.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    target = local(event);
    lastPointer = clock;
    pointerInside = true;
  }, {passive: true});
  hero.addEventListener('pointerleave', () => { pointerInside = false; });
  hero.addEventListener('click', event => {
    if (!ready || !motion || event.target.closest('a, button')) return;
    const p = local(event);
    target = {...p};
    lastPointer = clock;
    addRipple(p.x, p.y, .85);
  });

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!ready) return;
      try { paint(); } catch { return; }
      seedBeads(false);
      if (!motion) { still(); draw(); }
    }, 150);
  }, {passive: true});

  window.addEventListener('wellseed:motion', event => {
    motion = event.detail;
    run();
  });
  document.addEventListener('visibilitychange', run);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      run();
    }).observe(hero);
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    ready = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    canvas.classList.remove('is-ready');
    wordmark.classList.remove('is-baked');
  });
  canvas.addEventListener('webglcontextrestored', () => { if (source) init(); });
})();
