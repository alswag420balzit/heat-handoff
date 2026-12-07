/* Poster 77 tabletop handoff · E-101A schematic cutaway (not to scale), pulse version.
   Adapted from the Follow the Heat 3D scene (exchanger3d.js): same geometry, cut and colours, no libraries.
   Differences: a fixed, already-open view; a dim/lit level; one orange pulse that runs down the tubes instead of the
   moving stripes; no gas-out arrow (the outlet pipe and its LEDs are drawn by index.html, as on the table).
   Sources: design report Sec. 3.1.2.5, Table D.1 and Fig. 3.6. Vertical shell-and-tube unit, one tube pass, gas in the
   tubes, entering at the top and leaving at the bottom as in Fig. 3.6. Nozzle positions are TBD in Table D.1, so the
   nozzles here are schematic. The model shows 19 tubes; the real unit has 613. The light is an exhibit visualization. */
(function () {
  "use strict";
  const TAU = Math.PI * 2, RS = 0.9, YT = 2.45, HALF = 1.31;
  const C = {
    metal: [0.76, 0.72, 0.68], sheet: [0.52, 0.47, 0.43], head: [0.66, 0.61, 0.57],
    water: [0.78, 0.87, 0.97], gasHot: [0.96, 0.66, 0.55], gasWarm: [0.95, 0.80, 0.58],
    red: [0.76, 0.21, 0.16], blue: [0.11, 0.44, 0.77], orange: [0.85, 0.28, 0.06]
  };
  // material codes: 0 plain, 1 tube, 3 head (its inside carries the pulse)
  function push(o, p, n, c1, c2, m, xf) {
    if (xf) { p = xf(p, 1); n = xf(n, 0); }
    o.push(p[0], p[1], p[2], n[0], n[1], n[2], c1[0], c1[1], c1[2], c2[0], c2[1], c2[2], m);
  }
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
  const down = (y0) => (v, w) => [-v[0], y0 * w - v[1], v[2]];
  const right = (x0, y0) => (v, w) => [v[1] + x0 * w, -v[0] + y0 * w, v[2]];
  const left = (x0, y0) => (v, w) => [-v[1] + x0 * w, v[0] + y0 * w, v[2]];
  const at = (x, z) => (v, w) => [v[0] + x * w, v[1], v[2] + z * w];

  const TUBES = [[0, 0]];
  for (let k = 0; k < 6; k++) {
    const a = k * TAU / 6, b = a + TAU / 12;
    TUBES.push([0.29 * Math.sin(a), 0.29 * Math.cos(a)], [0.58 * Math.sin(a), 0.58 * Math.cos(a)], [0.5 * Math.sin(b), 0.5 * Math.cos(b)]);
  }
  function mesh() {
    const o = [];
    for (const [x, z] of TUBES) lathe(o, [[0.085, -YT], [0.085, YT]], 0, 10, C.red, C.red, 1, at(x, z));
    const noz = [[0.17, 0.7], [0.17, 1.28], [0.25, 1.28], [0.25, 1.38], [0.17, 1.38]];
    lathe(o, noz, 0, 16, C.head, C.water, 0, left(0, -2.0));       // water in from drum F-103, low on the left
    lathe(o, noz, 0, 16, C.head, C.water, 0, right(0, 2.05));      // steam and water out to F-103, high on the right
    lathe(o, arrow(0.9), 0, 16, C.red, C.red, 0, down(5.15));      // gas in
    lathe(o, arrow(0.85), 0, 16, C.blue, C.blue, 0, right(-2.3, -2.0));
    lathe(o, arrow(0.85), 0, 16, C.orange, C.orange, 0, right(1.45, 2.05));
    const h = HALF;
    lathe(o, [[RS, -YT], [RS, YT]], h, 48, C.metal, C.water, 0);
    lathe(o, [[0, YT], [0.97, YT], [0.97, YT + 0.09], [0, YT + 0.09]], h, 48, C.sheet, C.sheet, 0);
    lathe(o, [[0, -YT - 0.09], [0.97, -YT - 0.09], [0.97, -YT], [0, -YT]], h, 48, C.sheet, C.sheet, 0);
    lathe(o, [[0.97, YT + 0.09], [0.92, YT + 0.35], [0.42, 3.35], [0.33, 3.55], [0.33, 4.05], [0.45, 4.05], [0.45, 4.15], [0.33, 4.15]],
      h, 40, C.head, C.gasHot, 3);
    lathe(o, [[0.33, -4.15], [0.45, -4.15], [0.45, -4.05], [0.33, -4.05], [0.33, -3.55], [0.42, -3.35], [0.92, -YT - 0.35], [0.97, -YT - 0.09]],
      h, 40, C.head, C.gasWarm, 3);
    return new Float32Array(o);
  }
  function bubbles() {
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, o = [];
    while (o.length < 150 * 5) {
      const r = 0.12 + 0.72 * Math.sqrt(rnd()), a = rnd() * TAU, x = r * Math.sin(a), z = r * Math.cos(a);
      if (TUBES.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 0.14)) continue;
      o.push(x, z, rnd(), 0.12 + 0.12 * rnd(), 0.06 + 0.06 * rnd());
    }
    return new Float32Array(o);
  }

  const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let v = 0; for (let k = 0; k < 4; k++) v += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = v; } return o; };
  const rotY = t => { const c = Math.cos(t), s = Math.sin(t); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
  const rotX = t => { const c = Math.cos(t), s = Math.sin(t); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
  const trans = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const persp = (fy, a, n, f) => { const t = 1 / Math.tan(fy / 2), nf = 1 / (n - f); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]; };
  const xform = (m, p) => [0, 1, 2, 3].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);

  const VS = `attribute vec3 aP,aN,aC,aD;attribute float aM;uniform mat4 uMV,uPr;uniform mat3 uNM;
varying vec3 vN,vV,vC,vD;varying float vM,vY;
void main(){vec4 p=uMV*vec4(aP,1.0);vV=-p.xyz;vN=uNM*aN;vC=aC;vD=aD;vM=aM;vY=aP.y;gl_Position=uPr*p;}`;
  // uLit: 0 dim (idle) .. 1 lit. uPY: pulse height (model units). uPI: pulse strength. uWarm: afterglow above the pulse.
  const FS = `precision mediump float;varying vec3 vN,vV,vC,vD;varying float vM,vY;
uniform float uLit,uPY,uPI,uWarm,uW;uniform vec3 uPC;
void main(){vec3 n=normalize(vN),v=normalize(vV);vec3 c=gl_FrontFacing?vC:vD;if(!gl_FrontFacing)n=-n;
bool tube=vM>0.5&&vM<1.5;bool headIn=vM>2.5&&!gl_FrontFacing;
if(tube){float k=clamp((vY+2.45)/4.9,0.0,1.0);vec3 hot=mix(vec3(0.80,0.50,0.20),vec3(0.86,0.20,0.14),k);
float passed=smoothstep(uPY-0.05,uPY+0.9,vY)*uWarm;c=mix(vec3(0.46,0.41,0.38),hot,passed);}
vec3 L=normalize(vec3(-0.45,0.65,0.65));float d=max(dot(n,L),0.0);float sp=pow(max(dot(n,normalize(L+v)),0.0),28.0)*0.16;
vec3 col=(c*(0.5+0.56*d)+sp)*mix(0.17,1.0,uLit);
float g=(tube||headIn)?exp(-pow((vY-uPY)/uW,2.0))*uPI:0.0;
col=col*(1.0-0.35*g)+uPC*g*1.25;
gl_FragColor=vec4(col,1.0);}`;
  const BVS = `attribute vec4 aB;attribute float aS;uniform mat4 uMV,uPr;uniform float uT,uPx,uB;
void main(){float f=fract(aB.z+uT*aB.w);vec4 p=uMV*vec4(aB.x,-2.3+4.6*f,aB.y,1.0);gl_Position=uPr*p;
float g=smoothstep(0.0,0.1,f)*(1.0-smoothstep(0.88,1.0,f));gl_PointSize=max(0.0,uPx*aS*(0.55+0.9*f)*g*uB/-p.z);}`;
  const BFS = `precision mediump float;void main(){float d=length(gl_PointCoord-0.5);if(d>0.5)discard;
gl_FragColor=d>0.33?vec4(0.11,0.44,0.77,1.0):vec4(0.97,0.99,1.0,1.0);}`;

  function mount(host, opt) {
    opt = Object.assign({yaw: -0.34, pitch: 0.17, top: 0.09, bottom: 0.66, cx: 0.47}, opt || {});
    const cv = document.createElement("canvas");
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    host.appendChild(cv);
    const gl = cv.getContext("webgl", {antialias: true, preserveDrawingBuffer: true}) || cv.getContext("experimental-webgl");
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
    const M = mesh(), bub = bubbles();
    const bM = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bM); gl.bufferData(gl.ARRAY_BUFFER, M, gl.STATIC_DRAW);
    const bB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bB); gl.bufferData(gl.ARRAY_BUFFER, bub, gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
    let W = 0, H = 0, w = 0, h = 0, MV, Pr, R, MVP;

    // place the model: world y from 5.0 (top of the gas-in arrow) to -4.15 (gas outlet) between opt.top and opt.bottom
    function camera() {
      const fov = 0.34, tf = Math.tan(fov / 2), asp = w / h, span = 9.15, frac = opt.bottom - opt.top;
      const d = span / (frac * 2 * tf);
      const yc = (5.0 - 4.15) / 2, ndcY = 1 - (opt.top + opt.bottom);     // centre of the span, in NDC
      const ndcX = opt.cx * 2 - 1;
      R = mul(rotX(opt.pitch), rotY(opt.yaw));
      Pr = persp(fov, asp, Math.max(0.5, d - 8), d + 8);
      MV = mul(trans(ndcX * d * tf * asp, ndcY * d * tf - yc, -d), R);
      MVP = mul(Pr, MV);
    }
    function project(p) {
      const c = xform(MVP, p);
      return [(c[0] / c[3] * 0.5 + 0.5) * w, (0.5 - c[1] / c[3] * 0.5) * h];
    }
    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth; h = host.clientHeight;
      if (!w || !h) return false;
      if (Math.round(w * dpr) !== W || Math.round(h * dpr) !== H) { W = cv.width = Math.round(w * dpr); H = cv.height = Math.round(h * dpr); }
      camera();
      return true;
    }
    function bindMesh() {
      gl.bindBuffer(gl.ARRAY_BUFFER, bM);
      [["aP", 3, 0], ["aN", 3, 3], ["aC", 3, 6], ["aD", 3, 9], ["aM", 1, 12]].forEach(([n, k, off]) => {
        const l = A(n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 52, off * 4);
      });
    }
    /* s: {lit 0..1, py pulse height, pi pulse strength 0..1, warm 0..1, bub 0..1, t seconds, color [r,g,b], width} */
    function render(s) {
      if (!size()) return;
      gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(P1);
      gl.uniformMatrix4fv(U(P1, "uMV"), false, MV); gl.uniformMatrix4fv(U(P1, "uPr"), false, Pr);
      gl.uniformMatrix3fv(U(P1, "uNM"), false, [R[0], R[1], R[2], R[4], R[5], R[6], R[8], R[9], R[10]]);
      gl.uniform1f(U(P1, "uLit"), s.lit); gl.uniform1f(U(P1, "uPY"), s.py); gl.uniform1f(U(P1, "uPI"), s.pi);
      gl.uniform1f(U(P1, "uWarm"), s.warm); gl.uniform1f(U(P1, "uW"), s.width || 0.34);
      gl.uniform3fv(U(P1, "uPC"), s.color || [1.0, 0.45, 0.1]);
      bindMesh(); gl.drawArrays(gl.TRIANGLES, 0, M.length / 13);
      ["aP", "aN", "aC", "aD", "aM"].forEach(n => gl.disableVertexAttribArray(A(n)));
      if (s.bub > 0.01) {
        gl.useProgram(P2); gl.bindBuffer(gl.ARRAY_BUFFER, bB);
        const lb = gl.getAttribLocation(P2, "aB"), ls = gl.getAttribLocation(P2, "aS");
        gl.enableVertexAttribArray(lb); gl.vertexAttribPointer(lb, 4, gl.FLOAT, false, 20, 0);
        gl.enableVertexAttribArray(ls); gl.vertexAttribPointer(ls, 1, gl.FLOAT, false, 20, 16);
        gl.uniformMatrix4fv(U(P2, "uMV"), false, MV); gl.uniformMatrix4fv(U(P2, "uPr"), false, Pr);
        gl.uniform1f(U(P2, "uT"), s.t); gl.uniform1f(U(P2, "uPx"), Pr[5] * H / 2); gl.uniform1f(U(P2, "uB"), s.bub);
        gl.drawArrays(gl.POINTS, 0, bub.length / 5);
        gl.disableVertexAttribArray(lb); gl.disableVertexAttribArray(ls);
      }
    }
    size();
    return {render, project, size, get w() { return w; }, get h() { return h; }};
  }
  window.E101APulse = {mount, PULSE_TOP: 4.15, PULSE_BOTTOM: -4.15};
})();
