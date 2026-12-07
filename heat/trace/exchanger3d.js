/* Poster 77 · E-101A schematic cutaway (not to scale).
   A small WebGL scene with no libraries. index.html loads this file only when a visitor opens the exchanger.
   Sources: design report Sec. 3.1.2.5, Table D.1 and Fig. 3.6. E-101A is a vertical shell-and-tube unit with one tube pass.
   The cracked gas runs inside the tubes, 835 -> 350 °C, entering at the top and leaving at the bottom as in Fig. 3.6.
   Water boils on the shell side at 257.4 °C and circulates by thermosiphon with drum F-103.
   Nozzle positions are TBD in Table D.1, so the nozzles here are schematic. The model shows 19 tubes; the real unit has 613. */
(function () {
  "use strict";
  const TAU = Math.PI * 2, RS = 0.9, YT = 2.45;
  const C = {
    metal: [0.76, 0.72, 0.68], sheet: [0.52, 0.47, 0.43], head: [0.66, 0.61, 0.57],
    water: [0.78, 0.87, 0.97], gasHot: [0.96, 0.66, 0.55], gasWarm: [0.95, 0.80, 0.58],
    red: [0.76, 0.21, 0.16], brown: [0.62, 0.34, 0.16], blue: [0.11, 0.44, 0.77], orange: [0.85, 0.28, 0.06]
  };

  /* ---- geometry: 13 floats per vertex (position, normal, outer colour, inner colour, material) ---- */
  function push(o, p, n, c1, c2, m, xf) {
    if (xf) { p = xf(p, 1); n = xf(n, 0); }
    o.push(p[0], p[1], p[2], n[0], n[1], n[2], c1[0], c1[1], c1[2], c2[0], c2[1], c2[2], m);
  }
  // Revolve a profile [[r, y], ...] about the y axis. The cut leaves an opening of ±half rad around +z,
  // so it faces the viewer at the start.
  function lathe(o, prof, half, seg, c1, c2, m, xf) {
    const a0 = half, a1 = TAU - half, n = Math.max(3, Math.ceil(seg * (a1 - a0) / TAU));
    for (let i = 0; i < prof.length - 1; i++) {
      const [r0, y0] = prof[i], [r1, y1] = prof[i + 1];
      let nr = y1 - y0, ny = -(r1 - r0); const L = Math.hypot(nr, ny) || 1; nr /= L; ny /= L;
      for (let j = 0; j < n; j++) {
        const t0 = a0 + (a1 - a0) * j / n, t1 = a0 + (a1 - a0) * (j + 1) / n;
        const P = (r, y, t) => [r * Math.sin(t), y, r * Math.cos(t)], N = t => [nr * Math.sin(t), ny, nr * Math.cos(t)];
        const q = [[P(r0, y0, t0), N(t0)], [P(r0, y0, t1), N(t1)], [P(r1, y1, t1), N(t1)], [P(r1, y1, t0), N(t0)]];
        for (const k of [0, 1, 2, 0, 2, 3]) push(o, q[k][0], q[k][1], c1, c2, m, xf);
      }
    }
  }
  const arrow = len => [[0, 0], [0.085, 0], [0.085, len - 0.34], [0.22, len - 0.34], [0, len]];
  // proper rotations only, so the triangle winding stays consistent with the normals
  const down = (y0) => (v, w) => [-v[0], y0 * w - v[1], v[2]];             // local +y -> world -y
  const right = (x0, y0) => (v, w) => [v[1] + x0 * w, -v[0] + y0 * w, v[2]];  // local +y -> world +x
  const left = (x0, y0) => (v, w) => [-v[1] + x0 * w, v[0] + y0 * w, v[2]];   // local +y -> world -x
  const at = (x, z) => (v, w) => [v[0] + x * w, v[1], v[2] + z * w];

  const TUBES = [[0, 0]];
  for (let k = 0; k < 6; k++) {
    const a = k * TAU / 6, b = a + TAU / 12;
    TUBES.push([0.29 * Math.sin(a), 0.29 * Math.cos(a)], [0.58 * Math.sin(a), 0.58 * Math.cos(a)], [0.5 * Math.sin(b), 0.5 * Math.cos(b)]);
  }
  function fixedMesh() {
    const o = [];
    for (const [x, z] of TUBES) lathe(o, [[0.085, -YT], [0.085, YT]], 0, 10, C.red, C.red, 1, at(x, z));
    const noz = [[0.17, 0.7], [0.17, 1.28], [0.25, 1.28], [0.25, 1.38], [0.17, 1.38]];
    lathe(o, noz, 0, 16, C.head, C.water, 0, left(0, -2.0));       // water in from F-103, low on the left
    lathe(o, noz, 0, 16, C.head, C.water, 0, right(0, 2.05));      // steam and water out to F-103, high on the right
    lathe(o, arrow(0.9), 0, 16, C.red, C.red, 0, down(5.15));      // gas in
    lathe(o, arrow(0.9), 0, 16, C.brown, C.brown, 0, down(-4.25)); // gas out
    lathe(o, arrow(0.85), 0, 16, C.blue, C.blue, 0, right(-2.3, -2.0));
    lathe(o, arrow(0.85), 0, 16, C.orange, C.orange, 0, right(1.45, 2.05));
    return new Float32Array(o);
  }
  function cutMesh(h) {
    const o = [];
    lathe(o, [[RS, -YT], [RS, YT]], h, 48, C.metal, C.water, 0);
    lathe(o, [[0, YT], [0.97, YT], [0.97, YT + 0.09], [0, YT + 0.09]], h, 48, C.sheet, C.sheet, 0);
    lathe(o, [[0, -YT - 0.09], [0.97, -YT - 0.09], [0.97, -YT], [0, -YT]], h, 48, C.sheet, C.sheet, 0);
    lathe(o, [[0.97, YT + 0.09], [0.92, YT + 0.35], [0.42, 3.35], [0.33, 3.55], [0.33, 4.05], [0.45, 4.05], [0.45, 4.15], [0.33, 4.15]],
      h, 40, C.head, C.gasHot, 0);
    lathe(o, [[0.33, -4.15], [0.45, -4.15], [0.45, -4.05], [0.33, -4.05], [0.33, -3.55], [0.42, -3.35], [0.92, -YT - 0.35], [0.97, -YT - 0.09]],
      h, 40, C.head, C.gasWarm, 0);
    return new Float32Array(o);
  }
  function bubbles() {
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, o = [];
    while (o.length < 170 * 5) {
      const r = 0.12 + 0.72 * Math.sqrt(rnd()), a = rnd() * TAU, x = r * Math.sin(a), z = r * Math.cos(a);
      if (TUBES.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 0.14)) continue;
      o.push(x, z, rnd(), 0.12 + 0.12 * rnd(), 0.06 + 0.06 * rnd());
    }
    return new Float32Array(o);
  }

  /* ---- matrices (column-major) ---- */
  const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let v = 0; for (let k = 0; k < 4; k++) v += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = v; } return o; };
  const rotY = t => { const c = Math.cos(t), s = Math.sin(t); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
  const rotX = t => { const c = Math.cos(t), s = Math.sin(t); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
  const trans = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const persp = (fy, a, n, f) => { const t = 1 / Math.tan(fy / 2), nf = 1 / (n - f); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]; };
  const xform = (m, p) => [0, 1, 2, 3].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);

  const VS = `attribute vec3 aP,aN,aC,aD;attribute float aM;uniform mat4 uMV,uPr;uniform mat3 uNM;
varying vec3 vN,vV,vC,vD;varying float vM,vY;
void main(){vec4 p=uMV*vec4(aP,1.0);vV=-p.xyz;vN=uNM*aN;vC=aC;vD=aD;vM=aM;vY=aP.y;gl_Position=uPr*p;}`;
  const FS = `precision mediump float;varying vec3 vN,vV,vC,vD;varying float vM,vY;uniform float uT;
void main(){vec3 n=normalize(vN),v=normalize(vV);vec3 c=gl_FrontFacing?vC:vD;if(!gl_FrontFacing)n=-n;
if(vM>0.5){float k=clamp((vY+2.45)/4.9,0.0,1.0);c=mix(vec3(0.80,0.50,0.20),vec3(0.86,0.20,0.14),k);
float s=fract(vY*1.3+uT*1.6);c=mix(c,vec3(1.0,0.87,0.64),0.6*smoothstep(0.0,0.06,s)*(1.0-smoothstep(0.16,0.26,s)));}
vec3 L=normalize(vec3(-0.45,0.65,0.65));float d=max(dot(n,L),0.0);float sp=pow(max(dot(n,normalize(L+v)),0.0),28.0)*0.16;
gl_FragColor=vec4(c*(0.5+0.56*d)+sp,1.0);}`;
  const BVS = `attribute vec4 aB;attribute float aS;uniform mat4 uMV,uPr;uniform float uT,uPx;
void main(){float f=fract(aB.z+uT*aB.w);vec4 p=uMV*vec4(aB.x,-2.3+4.6*f,aB.y,1.0);gl_Position=uPr*p;
float g=smoothstep(0.0,0.1,f)*(1.0-smoothstep(0.88,1.0,f));gl_PointSize=max(1.0,uPx*aS*(0.55+0.9*f)*g/-p.z);}`;
  const BFS = `precision mediump float;void main(){float d=length(gl_PointCoord-0.5);if(d>0.5)discard;
gl_FragColor=d>0.33?vec4(0.11,0.44,0.77,1.0):vec4(0.97,0.99,1.0,1.0);}`;

  // anchors sit beside the parts they name, so the wrapped tags fall in the space around the model rather than over it
  const LABELS = [
    {p: [-0.12, 4.75, 0], t: "Hot gas in<br>835 °C", ink: "#A62C22", d: "l"},
    {p: [0.12, -4.75, 0], t: "Gas out · 350 °C,<br>on to E-101B", ink: "#8A4A1E", d: "r"},
    {p: [-1.85, -2.25, 0], t: "Water from<br>drum F-103", ink: "#155A9E", d: "b"},
    {p: [1.9, 2.65, 0], t: "Steam and water<br>up to drum F-103", ink: "#B23A0A", d: "t"},
    {p: [0.95, 0.75, 0.0], t: "Gas inside<br>the tubes", ink: "#A62C22", d: "r", inner: true},
    {p: [-0.95, -0.35, 0.0], t: "Water boils on<br>the shell side<br>257 °C", ink: "#155A9E", d: "l", inner: true}
  ];

  function mount(host, opt) {
    opt = opt || {};
    const cv = document.createElement("canvas");
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab";
    host.appendChild(cv);
    const gl = cv.getContext("webgl", {antialias: true}) || cv.getContext("experimental-webgl");
    if (!gl) { cv.remove(); throw new Error("WebGL unavailable"); }
    const prog = (vs, fs) => {
      const p = gl.createProgram();
      for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      return p;
    };
    const P1 = prog(VS, FS), P2 = prog(BVS, BFS);
    const A = n => gl.getAttribLocation(P1, n), U = (p, n) => gl.getUniformLocation(p, n);
    const fixed = fixedMesh(), bub = bubbles();
    const bFixed = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bFixed); gl.bufferData(gl.ARRAY_BUFFER, fixed, gl.STATIC_DRAW);
    const bCut = gl.createBuffer(); let cutN = 0;
    const bBub = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bBub); gl.bufferData(gl.ARRAY_BUFFER, bub, gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);

    const labs = document.createElement("div"); host.appendChild(labs);
    const L = LABELS.map(s => { const e = document.createElement("div"); e.className = "lab " + s.d; e.style.color = s.ink; e.innerHTML = `<span>${s.t}</span>`; labs.appendChild(e); return {...s, el: e}; });

    const st = {yaw: 0, pitch: 0.24, half: 0, t: 0, flowUntil: 0, anim: null, raf: 0, paused: false, opened: false, lost: false};
    let W = 0, H = 0, cutFor = -1;
    function setCut(h) { const m = cutMesh(h); gl.bindBuffer(gl.ARRAY_BUFFER, bCut); gl.bufferData(gl.ARRAY_BUFFER, m, gl.DYNAMIC_DRAW); cutN = m.length / 13; cutFor = h; }
    function bindMesh(buf) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      [["aP", 3, 0], ["aN", 3, 3], ["aC", 3, 6], ["aD", 3, 9], ["aM", 1, 12]].forEach(([n, k, off]) => {
        const l = A(n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 52, off * 4);
      });
    }
    function draw() {
      if (st.lost) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2), w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      if (w * dpr !== W || h * dpr !== H) { W = cv.width = Math.round(w * dpr); H = cv.height = Math.round(h * dpr); }
      if (cutFor !== st.half) setCut(st.half);
      gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const fov = 0.52, tf = Math.tan(fov / 2), asp = w / h;
      const d = Math.max(6.3 / tf, 2.7 / (tf * asp));   // room above the model for the 'not to scale' tag
      const Pr = persp(fov, asp, Math.max(0.5, d - 9), d + 9), R = mul(rotX(st.pitch), rotY(st.yaw)), MV = mul(trans(0, -0.35, -d), R);
      gl.useProgram(P1);
      gl.uniformMatrix4fv(U(P1, "uMV"), false, MV); gl.uniformMatrix4fv(U(P1, "uPr"), false, Pr);
      gl.uniformMatrix3fv(U(P1, "uNM"), false, [R[0], R[1], R[2], R[4], R[5], R[6], R[8], R[9], R[10]]);
      gl.uniform1f(U(P1, "uT"), st.t);
      bindMesh(bFixed); gl.drawArrays(gl.TRIANGLES, 0, fixed.length / 13);
      bindMesh(bCut); gl.drawArrays(gl.TRIANGLES, 0, cutN);
      ["aP", "aN", "aC", "aD", "aM"].forEach(n => gl.disableVertexAttribArray(A(n)));
      if (st.half > 0.05) {
        gl.useProgram(P2); gl.bindBuffer(gl.ARRAY_BUFFER, bBub);
        const lb = gl.getAttribLocation(P2, "aB"), ls = gl.getAttribLocation(P2, "aS");
        gl.enableVertexAttribArray(lb); gl.vertexAttribPointer(lb, 4, gl.FLOAT, false, 20, 0);
        gl.enableVertexAttribArray(ls); gl.vertexAttribPointer(ls, 1, gl.FLOAT, false, 20, 16);
        gl.uniformMatrix4fv(U(P2, "uMV"), false, MV); gl.uniformMatrix4fv(U(P2, "uPr"), false, Pr);
        gl.uniform1f(U(P2, "uT"), st.t); gl.uniform1f(U(P2, "uPx"), Pr[5] * H / 2);
        gl.drawArrays(gl.POINTS, 0, bub.length / 5);
        gl.disableVertexAttribArray(lb); gl.disableVertexAttribArray(ls);
      }
      placeLabels(mul(Pr, MV), w, h);
    }
    function placeLabels(M, w, h) {
      const hr = host.getBoundingClientRect(), hx = hr.left + host.clientLeft, hy = hr.top + host.clientTop, done = [];
      const front = Math.cos(st.yaw) > 0.35;
      for (const s of L) {
        const show = !s.inner || (st.opened && st.half > 1.0 && front);
        s.el.style.visibility = show ? "visible" : "hidden";
        if (!show) continue;
        const c = xform(M, s.p), px = (c[0] / c[3] * 0.5 + 0.5) * w, py = (0.5 - c[1] / c[3] * 0.5) * h;
        s.el.style.left = px + "px"; s.el.style.top = py + "px"; s.el.style.margin = "0";
        const r = s.el.getBoundingClientRect(), b = {l: r.left - hx, r: r.right - hx, t: r.top - hy, b: r.bottom - hy};
        let dx = b.l < 4 ? 4 - b.l : (b.r > w - 4 ? w - 4 - b.r : 0), dy = b.t < 30 ? 30 - b.t : (b.b > h - 4 ? h - 4 - b.b : 0);
        b.l += dx; b.r += dx; b.t += dy; b.b += dy;
        for (let k = 0; k < 6; k++) {
          const o = done.find(q => b.l < q.r + 3 && b.r > q.l - 3 && b.t < q.b + 3 && b.b > q.t - 3);
          if (!o) break;
          const dn = o.b + 4 - b.t, up = o.t - 4 - b.b, m = b.b + dn <= h - 4 ? dn : up;
          dy += m; b.t += m; b.b += m;
        }
        s.el.style.marginLeft = dx + "px"; s.el.style.marginTop = dy + "px"; done.push(b);
      }
    }
    function loop(now) {
      st.raf = 0;
      if (st.paused) return;
      if (st.anim) {
        const k = Math.min(1, (now - st.anim.t0) / st.anim.ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        st.half = st.anim.h0 + (st.anim.h1 - st.anim.h0) * e;
        st.yaw = st.anim.y0 + (st.anim.y1 - st.anim.y0) * Math.sin(Math.PI * e) * 0.6 + (st.anim.y1 - st.anim.y0) * e * 0.4;
        if (opt.onYaw) opt.onYaw(st.yaw);
        if (k >= 1) st.anim = null;
      }
      const flowing = now < st.flowUntil;
      if (flowing) { if (st.last) st.t += (now - st.last) / 1000; st.last = now; } else st.last = 0;
      draw();
      if (st.anim || flowing) st.raf = requestAnimationFrame(loop);
      else if (st.flowUntil && opt.onFlowEnd) { st.flowUntil = 0; opt.onFlowEnd(); }
    }
    const kick = () => { if (!st.raf && !st.paused) st.raf = requestAnimationFrame(loop); };
    const redraw = () => { if (!st.raf) draw(); };

    /* turning: horizontal drag (mouse or touch). A vertical drag still scrolls the page. */
    let drag = null;
    cv.addEventListener("pointerdown", e => { drag = {x: e.clientX, yaw: st.yaw}; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* some browsers refuse capture; dragging still works */ } cv.style.cursor = "grabbing"; });
    cv.addEventListener("pointermove", e => {
      if (!drag) return;
      st.yaw = drag.yaw + (e.clientX - drag.x) * 0.012; st.anim = null;
      if (opt.onYaw) opt.onYaw(st.yaw);
      redraw();
    });
    const end = () => { drag = null; cv.style.cursor = "grab"; };
    cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); st.lost = true; if (opt.onFail) opt.onFail(); });
    const ro = new ResizeObserver(() => redraw()); ro.observe(host);
    draw();

    return {
      open() {
        if (st.opened) return;
        st.opened = true;
        st.anim = {t0: performance.now(), ms: 1400, h0: st.half, h1: 1.31, y0: st.yaw, y1: st.yaw - 0.42};
        st.flowUntil = performance.now() + 13000; kick();
      },
      replay() { st.flowUntil = performance.now() + 12000; kick(); },
      setYaw(rad) { st.yaw = rad; st.anim = null; redraw(); },
      get yaw() { return st.yaw; },
      get opened() { return st.opened; },
      pause() { st.paused = true; if (st.raf) cancelAnimationFrame(st.raf); st.raf = 0; },
      resume() { st.paused = false; st.last = 0; kick(); }
    };
  }
  window.E101A = {mount};
})();
