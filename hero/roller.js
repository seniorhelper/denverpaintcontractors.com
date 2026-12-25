/* Hero: two matched views of the same siding (weathered, freshly painted). A mask painted by the roller
   decides which one shows. The shader adds the wet film: nap texture, sheen, fat edges, drying. */
(function () {
  "use strict";
  var hero = document.querySelector(".rh"); if (!hero) { return; }
  var cv = hero.querySelector(".rh-gl"), imgOld = hero.querySelector(".rh-old"), imgNew = hero.querySelector(".rh-new"),
    copy = hero.querySelector(".rh-copy"), rol = hero.querySelector(".rh-roller"), spin = hero.querySelector(".rh-nap"),
    sh = hero.querySelector(".rh-shadow"), hint = hero.querySelector(".rh-hint"), deal = hero.querySelector(".rh-deal");
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* the revealed button picks the matching option in the form */
  if (deal) { deal.addEventListener("click", function () { var s = document.getElementById("h_svc"); if (s && !s.value) { s.value = "Exterior painting"; } }); }

  var W = 0, H = 0, S = 1, OX = 0, OY = 0, phone = false, cut = 0, L = 200, U = 80, play = { x: 0, y: 0, w: 0, h: 0 };
  var MW = 800, MH = 500, mask = cvs(MW, MH), mg = mask.getContext("2d"), wet = cvs(MW, MH), wg = wet.getContext("2d"), brush = null;
  var gl, pr, loc = {}, tex = [], ready = false, seen = true, raf = 0, last = 0, wetT = -1e9, dirty = true, born = 0;
  var x = 0, y = 0, tx = 0, ty = 0, roll = 0, mode = "auto", path = [], leg = 0, touched = false, idle = 0, grid = [], GX = 26, GY = 14, done = false;
  function cvs(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

  function lanes() { /* where strokes stopped before the visitor arrived: matches the clip-path in the CSS */
    return phone ? [[0, 0, W, cut]] : [[0, 0, W * 0.57, H * 0.34], [0, H * 0.34, W * 0.525, H * 0.35], [0, H * 0.69, W * 0.55, H * 0.31]];
  }
  function size() {
    W = hero.clientWidth; H = hero.clientHeight; phone = W < 900;
    S = Math.max(W / 1600, H / 1000); OX = (W - 1600 * S) / 2; OY = (H - 1000 * S) / 2;
    if (phone) { cut = Math.round(copy.offsetTop + copy.offsetHeight); hero.style.setProperty("--cut", cut + "px"); }
    play = phone ? { x: 0, y: cut, w: W, h: H - cut } : { x: W * 0.525, y: 0, w: W * 0.475, h: H };
    L = phone ? Math.min(170, play.h * 0.6) : H * 0.37; U = L / 2.4;
    rol.style.width = 3.4 * U + "px"; rol.style.height = 4.3 * U + "px"; sh.style.width = rol.style.width; sh.style.height = rol.style.height;
    var d = Math.min(1.6, window.devicePixelRatio || 1); cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    makeBrush(); letter(); dirty = true;
  }
  function makeBrush() { /* one contact patch of the sleeve, soft at the rim so the shader can roughen it */
    var w = Math.max(6, U * 0.5 / S / 2), h = L * 0.985 / S / 2, p = 5; brush = cvs(Math.ceil(w + 2 * p), Math.ceil(h + 2 * p)); var g = brush.getContext("2d");
    g.shadowColor = "#fff"; g.shadowBlur = p; g.fillStyle = "#fff"; g.shadowOffsetX = 2000; g.fillRect(p - 2000, p, w, h);
  }
  function stamp(px, py) {
    var a = (px - OX) / S / 2 - brush.width / 2, b = (py - OY) / S / 2 - brush.height / 2;
    mg.globalCompositeOperation = "lighter"; mg.drawImage(brush, a, b); mg.drawImage(brush, a, b); wg.globalCompositeOperation = "lighter"; wg.drawImage(brush, a, b); wetT = performance.now();
    if (ready) { var i, j, cx, cy; for (j = 0; j < GY; j++) { for (i = 0; i < GX; i++) { cx = play.x + (i + 0.5) / GX * play.w; cy = play.y + (j + 0.5) / GY * play.h; if (Math.abs(cx - px) < U * 0.5 && Math.abs(cy - py) < L / 2) { grid[j * GX + i] = 1; } } } }
  }
  function base() {
    mg.globalCompositeOperation = wg.globalCompositeOperation = "source-over"; mg.fillStyle = wg.fillStyle = "#000"; mg.fillRect(0, 0, MW, MH); wg.fillRect(0, 0, MW, MH);
    mg.fillStyle = "#fff"; wg.fillStyle = "#777"; lanes().forEach(function (r) { var q = [(r[0] - OX) / S / 2 - 1, (r[1] - OY) / S / 2 - 1, r[2] / S / 2 + 1, r[3] / S / 2 + 1]; mg.fillRect(q[0], q[1], q[2], q[3]); wg.fillRect(q[0] + q[2] * 0.7, q[1], q[2] * 0.3, q[3]); });
    grid = []; for (var i = 0; i < GX * GY; i++) { grid.push(0); }
  }

  /* lettering that is already on the wall in fresh paint; it shows only where the roller has been */
  var word = cvs(16, 16);
  function letter() {
    var d = Math.min(1.5, window.devicePixelRatio || 1); word.width = Math.round(W * d); word.height = Math.round(H * d); var g = word.getContext("2d"); g.scale(d, d); g.fillStyle = "#fff"; g.textBaseline = "alphabetic";
    var bx, by, fs, room;
    if (phone) { room = W - 40; fs = Math.min(room / 5.3, play.h * 0.27, 84); bx = 20; by = play.y + Math.max(fs * 1.12, play.h * 0.36); g.textAlign = "left"; }
    else { room = play.w * 0.80; fs = Math.min(room / 5.35, H * 0.17); bx = play.x + play.w * 0.13; by = H * 0.235; g.textAlign = "left"; }
    g.font = "900 " + fs + "px Inter,Arial,sans-serif"; g.fillText("$1,000 off", bx, by);
    var s = Math.max(14, fs * 0.215), line = "interior or exterior painting. Exceptions apply."; g.font = "700 " + s + "px Inter,Arial,sans-serif";
    var fit = Math.min(1, (phone ? W - bx - 16 : play.w * 0.80) / g.measureText(line).width); s *= fit; g.font = "700 " + s + "px Inter,Arial,sans-serif"; g.fillText(line, bx + 2, by + s * 1.65);
    if (deal) { deal.style.left = bx + "px"; deal.style.top = by + s * 2.6 + "px"; deal.hidden = phone && by + s * 2.6 + 50 > H - 6; }
  }

  var VS = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
  var FS = "precision highp float;varying vec2 v;uniform sampler2D a,b,m,w,n,t;uniform vec2 R;uniform vec4 C;uniform float T;uniform vec2 G;" +
    "float N(vec2 p){return texture2D(n,p).z;}" +
    "void main(){vec2 s=vec2(v.x,1.-v.y)*R;vec2 q=(s-C.xy)/C.z;vec2 u=q/vec2(1600.,1000.);" +
    "vec3 o=texture2D(a,u).rgb,f=texture2D(b,u).rgb;vec4 k=texture2D(n,q/230.);float rg=texture2D(n,q/61.).z;" +
    "vec2 e=vec2(1.6)/vec2(800.,500.);float c=texture2D(m,u).r;float ww=smoothstep(.10,1.,texture2D(w,u).r);" +
    "float cov=smoothstep(.40,.56,c+(k.z-.5)*.34+(rg-.5)*.34);" +
    "float cx=texture2D(m,u+vec2(e.x,0.)).r-texture2D(m,u-vec2(e.x,0.)).r,cy=texture2D(m,u+vec2(0.,e.y)).r-texture2D(m,u-vec2(0.,e.y)).r;" +
    /* paint */
    "vec3 P=pow(f,vec3(2.2));float sh=clamp(f.b/.55,.25,1.25);float tx=texture2D(t,vec2(v.x,1.-v.y)).a;P=mix(P,vec3(.93,.94,.95)*mix(1.,sh*sh,.55),tx*.96);" +
    "vec2 nn=(k.xy-.5)*mix(.55,1.15,ww)+(texture2D(n,q/97.+.37).xy-.5)*.5*ww-vec2(cx,cy)*.75*cov;vec3 Nn=normalize(vec3(nn,1.));" +
    "vec3 Ls=normalize(vec3(-.55,-.62,.62));vec3 Hh=normalize(Ls+vec3(0.,0.,1.));float dl=dot(Nn,Ls)/.62;" +
    "P*=mix(1.,dl,mix(.20,.42,ww));P*=mix(1.,.80,ww*(1.-tx));" +
    "float sp=pow(max(dot(Nn,Hh),0.),mix(38.,120.,ww));float lit=smoothstep(.16,.42,f.b);" +
    /* the bright sky, mirrored in the wet film around the roller */
    "vec2 g=(s-G)/R.y;g.x+=.10;float sky=exp(-dot(g*vec2(1.5,1.1),g*vec2(1.5,1.1))*3.)*(.35+.9*smoothstep(-.12,.30,-Nn.x*.6-Nn.y));" +
    "vec3 S=vec3(1.,.95,.86)*sp*mix(.10,1.5,ww)*lit+vec3(.55,.72,.95)*sky*.42*ww*(.35+.65*lit);" +
    "vec3 O=pow(o,vec3(2.2));O*=1.-.45*smoothstep(.06,.5,c)*(1.-cov);" +
    "vec3 X=mix(O,P+S,cov);" +
    /* leaf shade drifting over the wall */
    "vec2 d=s/R.y;d=vec2(d.x*.8+d.y*.6,d.y*.8-d.x*.6);float l=0.;for(int i=0;i<9;i++){vec2 j=(vec2(mod(float(i),3.),floor(float(i)/3.))-1.)*vec2(.0075,.0045);l+=N(d*vec2(.085,.15)+vec2(T*.0011,T*.0006)+j);}float sun=smoothstep(3.6,5.6,l+.8*d.x*R.y/R.x);" +
    "X*=mix(vec3(.70,.75,.85),vec3(1.06,1.04,1.),sun);" +
    "gl_FragColor=vec4(pow(X,vec3(1./2.2)),1.);}";
  function noise() { /* tiling height field with its slope: x and y slope, z height */
    var n = 256, a = new Float32Array(n * n), i, j, o, k, r = 9301, out = new Uint8Array(n * n * 4);
    function rnd() { r = (r * 16807) % 2147483647; return r / 2147483647; }
    [[8, 0.42], [20, 0.30], [48, 0.34], [96, 0.30]].forEach(function (z) {
      var c = z[0], g = new Float32Array(c * c); for (i = 0; i < c * c; i++) { g[i] = rnd(); }
      for (j = 0; j < n; j++) { for (i = 0; i < n; i++) { var fx = i / n * c, fy = j / n * c, x0 = fx | 0, y0 = fy | 0, u = fx - x0, v = fy - y0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); var x1 = (x0 + 1) % c, y1 = (y0 + 1) % c; a[j * n + i] += z[1] * ((g[y0 * c + x0] * (1 - u) + g[y0 * c + x1] * u) * (1 - v) + (g[y1 * c + x0] * (1 - u) + g[y1 * c + x1] * u) * v); } }
    });
    for (j = 0; j < n; j++) { for (i = 0; i < n; i++) { o = j * n + i; k = o * 4; out[k] = 128 + 420 * (a[o] - a[j * n + (i + 1) % n]); out[k + 1] = 128 + 420 * (a[o] - a[((j + 1) % n) * n + i]); out[k + 2] = Math.max(0, Math.min(255, (a[o] / 1.36 - 0.5) * 420 + 128)); out[k + 3] = 255; } }
    return out;
  }
  function T(i, src, rep) {
    if (!tex[i]) { tex[i] = gl.createTexture(); } gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (src instanceof Uint8Array) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); } else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); }
    var w = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }
  function init() {
    gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" }); if (!gl) { return false; }
    function s(k, src) { var o = gl.createShader(k); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(o)); } return o; }
    pr = gl.createProgram(); gl.attachShader(pr, s(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, s(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); var p = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    ["R", "C", "T", "G"].forEach(function (k) { loc[k] = gl.getUniformLocation(pr, k); }); "abmwnt".split("").forEach(function (k, i) { gl.uniform1i(gl.getUniformLocation(pr, k), i); });
    T(0, imgOld); T(1, imgNew); T(4, noise(), true); return true;
  }
  function draw(t) {
    if (dirty) { T(5, word); dirty = false; }
    T(2, mask); T(3, wet); gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(loc.R, W, H); gl.uniform4f(loc.C, OX, OY, S, 0); gl.uniform1f(loc.T, (t - born) / 1000); gl.uniform2f(loc.G, x, y); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function place() {
    /* the sprite is drawn with the sleeve lying flat; turn it so the sleeve stands and the handle points right */
    var ox = 1.7 * U, oy = 0.55 * U, tr = "translate(" + (x - ox).toFixed(1) + "px," + (y - oy).toFixed(1) + "px) rotate(-90deg)";
    rol.style.transform = tr; sh.style.transform = "translate(" + (x - ox + U * 0.30).toFixed(1) + "px," + (y - oy + U * 0.36).toFixed(1) + "px) rotate(-90deg)";
    var f = ((Math.floor(roll / (6.2832 * U * 0.42 / 64)) % 8) + 8) % 8; spin.style.backgroundPosition = "0 " + (-f * 100) + "%"; spin.style.backgroundPosition = "0 " + (f / 7 * 100) + "%";
  }
  function go(nx, ny) {
    var dx = nx - x, dy = ny - y, d = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(d / (U * 0.16))), i;
    if (d < 0.02) { return; } for (i = 1; i <= n; i++) { stamp(x + dx * i / n, y + dy * i / n); } x = nx; y = ny; roll += dx; place();
  }
  function plan() {
    var h = L * 0.93;
    if (phone) { y = cut + L * 0.47; x = -U * 0.2; path = [[W * 0.90, y, 1500], [W * 0.90, Math.min(H - L * 0.42, y + h), 420], [W * 0.66, Math.min(H - L * 0.42, y + h), 620]]; }
    else { x = W * 0.565; y = H * 0.17; path = [[W * 0.965, y, 1500], [W * 0.965, y + H * 0.35, 520], [W * 0.80, y + H * 0.35, 900]]; }
    leg = 0; born = performance.now(); path.t = born + 120; path.f = [x, y];
  }
  function ease(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
  function share() { var i, s = 0; for (i = 0; i < grid.length; i++) { s += grid[i]; } return s / grid.length; }
  function finish() { /* the visitor has done most of it: roll what is left */
    mode = "auto"; leg = 0; path = []; var r, rows = phone ? 2 : 3, yy; path.f = [x, y];
    for (r = 0; r < rows; r++) { yy = phone ? cut + L * 0.47 + r * (play.h - L * 0.94) : H * (0.17 + r * 0.33); var a = play.x + (phone ? 0 : U * 0.4), b = W; if (r % 2) { var q = a; a = b; b = q; } path.push([a, yy, 330]); path.push([b, yy, 800]); }
    path.push([phone ? W * 0.86 : W * 0.93, H - L * 0.46, 400]); path.t = performance.now(); touched = "end";
  }
  function frame(t) {
    raf = 0; if (!ready || !seen || document.hidden) { return; }
    var dt = Math.min(50, t - last); if (dt < 15 && mode === "rest") { raf = requestAnimationFrame(frame); return; } last = t;
    if (mode === "auto") {
      var p = path[leg]; if (!p) { mode = "rest"; idle = t; if (touched !== "end" && hint) { hint.classList.add("on"); } }
      else { var k = Math.max(0, Math.min(1, (t - path.t) / p[2])), e = ease(k); go(path.f[0] + (p[0] - path.f[0]) * e, path.f[1] + (p[1] - path.f[1]) * e); if (k >= 1) { leg++; path.f = [x, y]; path.t = t; } }
    } else if (mode === "hand") { var m = 1 - Math.exp(-dt / 55); go(x + (tx - x) * m, y + (ty - y) * m); if (Math.hypot(tx - x, ty - y) < 0.4 && !down) { mode = "rest"; idle = t; } }
    else if (touched === false && t - idle > 2200) { var c = (t - idle - 2200) % 3800; if (c < 900) { go(x + Math.sin(c / 900 * 6.2832) * 0.9 * dt / 16, y); } }
    else if (touched === true && !done && t - idle > 1500 && share() > 0.5) { finish(); }
    if (!done && share() > (phone ? 0.80 : 0.72)) { done = true; hero.classList.add("rh-done"); }
    if (t - wetT < 16000 && t - (frame.w || 0) > 90) { frame.w = t; wg.globalCompositeOperation = "source-over"; wg.fillStyle = "rgba(0,0,0,.022)"; wg.fillRect(0, 0, MW, MH); }
    if (mode !== "rest" || !(frame.n = !frame.n)) { draw(t); }
    raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && ready) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  var down = false;
  function aim(e) {
    var r = hero.getBoundingClientRect(), px = e.clientX - r.left - (e.pointerType === "touch" ? U * 0.9 : 0), py = e.clientY - r.top;
    tx = Math.max(phone ? U * 0.3 : W * 0.53, Math.min(W - U * 0.3, px)); ty = Math.max(phone ? cut + L * 0.47 : L * 0.46, Math.min(H - L * 0.4, py));
  }
  function inPlay(e) { var r = hero.getBoundingClientRect(), a = e.clientX - r.left, b = e.clientY - r.top; return a >= play.x && b >= play.y; }
  function take(e) { mode = "hand"; if (!touched) { touched = true; } if (hint) { hint.classList.remove("on"); } aim(e); wake(); }
  hero.addEventListener("pointerdown", function (e) { if (!ready || e.target.closest("a,button") || !inPlay(e)) { return; } down = true; try { cv.setPointerCapture(e.pointerId); } catch (z) { /* fine */ } take(e); });
  hero.addEventListener("pointermove", function (e) { if (!ready || touched === "end") { if (!down) { return; } } if (down || (e.pointerType === "mouse" && inPlay(e) && performance.now() - born > 1900)) { take(e); } });
  ["pointerup", "pointercancel"].forEach(function (n) { addEventListener(n, function () { if (down) { down = false; idle = performance.now(); } }); });
  cv.addEventListener("keydown", function (e) { var d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]; if (!d || !ready) { return; } e.preventDefault(); if (mode !== "hand") { tx = x; ty = y; } take({ clientX: hero.getBoundingClientRect().left + tx + d[0] * 60, clientY: hero.getBoundingClientRect().top + ty + d[1] * 60 }); });

  /* the assistant's speech bubble waits until the hero is off screen, so it never sits on the wall being painted */
  if ("IntersectionObserver" in window) { new IntersectionObserver(function (en) { document.documentElement.classList.toggle("rh-view", en[0].intersectionRatio > 0.25); }, { threshold: [0, 0.25, 0.5] }).observe(hero); }
  function start() {
    try { size(); base(); if (!init()) { return; } } catch (er) { return; }
    ready = true;
    if (calm) { x = phone ? W * 0.7 : W * 0.62; y = phone ? cut + L * 0.5 : H * 0.17; place(); born = performance.now(); draw(born); ready = false; hero.classList.add("rh-live"); return; }
    plan(); place(); draw(born); hero.classList.add("rh-live"); wake();
    addEventListener("resize", function () { var w = W, h = H; if (hero.clientWidth === w && Math.abs(hero.clientHeight - h) < 90) { return; } size(); base(); done = false; touched = false; hero.classList.remove("rh-done"); plan(); mode = "auto"; place(); wake(); });
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(function () { letter(); dirty = true; }); }
    if ("IntersectionObserver" in window) { new IntersectionObserver(function (en) { seen = en[0].isIntersecting; if (seen) { if (path.t) { path.t += 0; } wake(); } }).observe(hero); }
    document.addEventListener("visibilitychange", wake);
  }
  function whenLoaded(im, cb) { if (im.complete && im.naturalWidth) { cb(); } else { im.addEventListener("load", cb, { once: true }); } }
  whenLoaded(imgOld, function () { whenLoaded(imgNew, function () { requestAnimationFrame(start); }); });
})();
