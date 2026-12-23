// Real 3D model of the HF-S 800, skinned with artwork taken from the product photo.
// If WebGL is unavailable, the layered image version built by fx.js stays visible.
(() => {
  if (!window.THREE || !window.TEX) return;
  const T = THREE, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const S = 6.42 / 1024, X = px => (px - 512) * S, Y = py => (372 - py) * S;

  const loadAll = Promise.all(Object.entries(TEX).map(([k, src]) => new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => ok([k, img]); img.onerror = no; img.src = src;
  }))).then(Object.fromEntries);

  function rounded(w, h, r, path = new T.Shape()) {
    const x = -w / 2, y = -h / 2;
    path.moveTo(x + r, y); path.lineTo(x + w - r, y); path.quadraticCurveTo(x + w, y, x + w, y + r);
    path.lineTo(x + w, y + h - r); path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    path.lineTo(x + r, y + h); path.quadraticCurveTo(x, y + h, x, y + h - r);
    path.lineTo(x, y + r); path.quadraticCurveTo(x, y, x + r, y);
    return path;
  }
  const slab = (w, h, d, r, bevel = .04) => {
    const g = new T.ExtrudeGeometry(rounded(w - bevel * 2, h - bevel * 2, r), { depth: d - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 });
    g.translate(0, 0, -(d - bevel * 2) / 2);
    return g;
  };
  const rim = (w, h, r, thick) => new T.TubeGeometry(
    new T.CatmullRomCurve3(rounded(w, h, r).getSpacedPoints(120).slice(0, -1).map(p => new T.Vector3(p.x, p.y, 0)), true), 200, thick, 8, true);

  function build(renderer, imgs) {
    const tex = k => {
      const t = new T.Texture(imgs[k]);
      t.encoding = T.sRGBEncoding; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.needsUpdate = true;
      return t;
    };
    const photo = k => new T.MeshBasicMaterial({ map: tex(k) });
    const solid = (color, roughness = .45, extra) => new T.MeshStandardMaterial({ color, roughness, metalness: .15, ...extra });
    const tint = (opacity, color = 0xaab690) => new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    // Adds only reflections on top of what is behind: reads as clear polycarbonate
    const shine = new T.MeshStandardMaterial({ color: 0, roughness: .07, metalness: 0, envMapIntensity: .85, transparent: true, depthWrite: false,
      blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });

    const model = new T.Group(), door = new T.Group(), tape = new T.Group(), reels = [];
    const add = (parent, geo, mat, x = 0, y = 0, z = 0, order = 0) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z); m.renderOrder = order; parent.add(m);
      return m;
    };
    const faint = shine.clone();
    faint.envMapIntensity = .25;
    const glass = (parent, geo, opacity, x, y, z, color, gloss) => { add(parent, geo, tint(opacity, color), x, y, z, 2); add(parent, geo, gloss ? shine : faint, x, y, z, 3); };
    const box = (w, h, d) => new T.BoxGeometry(w, h, d);

    // Body and mechanism
    add(model, slab(6.2, 4.46, .62, .3), solid(0x1f231b, .55), 0, 0, -.34);
    add(model, slab(5.5, 3.7, .1, .2), solid(0x1b1e19, .7), 0, 0, -.68);
    for (const [x, y, r] of [[-1.5, .2, .75], [1.45, .2, .75], [0, -1.25, .35]])
      add(model, new T.CylinderGeometry(r, r, .12, 28).rotateX(Math.PI / 2), solid(0x454b3c, .35), x, y, -.76);
    for (const x of [-2.9, 2.9]) for (const y of [-1.95, 1.95])
      add(model, new T.CylinderGeometry(.1, .1, .1, 16).rotateX(Math.PI / 2), solid(0x9aa08c, .25), x, y, -.76);

    // Clear outer walls with bright rounded edges
    const wall = rounded(6.46, 4.72, .4);
    wall.holes.push(rounded(6.22, 4.48, .3, new T.Path()));
    glass(model, new T.ExtrudeGeometry(wall, { depth: 1.3, bevelEnabled: false, curveSegments: 10 }), .16, 0, 0, -.82, 0x8d9a74);
    for (const z of [-.82, .48]) glass(model, rim(6.44, 4.7, .4, .035), .62, 0, 0, z, 0x353d26, true);
    glass(model, slab(6.3, 4.55, .1, .34, .03), .06, 0, 0, -.86, 0x59634a);

    // Fine dark edges keep the clear shell readable against the background
    const edges = new T.LineSegments(new T.EdgesGeometry(new T.ExtrudeGeometry(wall, { depth: 1.3, bevelEnabled: false, curveSegments: 3 }), 30),
      new T.LineBasicMaterial({ color: 0x20261a, transparent: true, opacity: .38, depthWrite: false }));
    edges.position.z = -.82; edges.renderOrder = 4; model.add(edges);

    // Top mechanism bar
    const bar = [0, 1, 2, 3, 4, 5].map(i => (i === 4 ? photo("bar") : solid(0x3b4034)));
    add(model, box(946 * S, 108 * S, .42), bar, X(503), Y(54), .14);

    // Buttons, side wheel and hinge ridges
    for (const [px, w] of [[236, .36], [351, .4], [469, .74], [584, .4]]) add(model, slab(w, .3, .34, .08), solid(0x23261f, .3), X(px), 2.45, -.2);
    add(model, slab(.24, .66, .4, .08), solid(0x15170f, .3), 3.3, -1.05, -.15);
    for (let i = 0; i < 9; i++) glass(model, box(.12, .2, 1.0), .35, -1.8 + i * .45, -2.44, -.2);

    // Cassette with turning reels
    const green = solid(0x8fbf2c, .25, { emissive: 0x182600 });
    const face = photo("cassette");
    add(tape, box(900 * S, 584 * S, .28), [green, green, green, green, face, green], X(498), Y(410), .1);
    for (const [k, px, py] of [["reelA", 310, 445], ["reelB", 682, 443]]) {
      add(tape, new T.CylinderGeometry(.3, .3, .1, 32, 1, true).rotateX(Math.PI / 2), solid(0x30362a), X(px), Y(py), .27);
      reels.push(add(tape, new T.CircleGeometry(52 * S, 40), photo(k), X(px), Y(py), .325));
    }
    model.add(tape);

    // Front door, hinged along the bottom
    door.position.set(0, -2.28, .48);
    glass(door, slab(6.34, 4.56, .14, .36, .05), .015, 0, 2.28, 0);
    glass(door, rim(6.2, 4.44, .32, .018), .3, 0, 2.28, .08, 0x454e33, true);
    const paper = new T.Shape([[36, 0], [470, 0], [502, 158], [0, 158]].map(([x, y]) => new T.Vector2((x - 251) * S, (79 - y) * S)));
    const geo = new T.ShapeGeometry(paper), uv = geo.attributes.uv, pos = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / (502 * S) + .5, pos.getY(i) / (158 * S) + .5);
    add(door, geo, photo("label"), X(477), Y(665) + 2.28, .11);

    // Soft light sweep across the door
    const c = document.createElement("canvas"); c.width = 256; c.height = 4;
    const g = c.getContext("2d"), grad = g.createLinearGradient(0, 0, 256, 0);
    for (const [o, a] of [[.3, 0], [.46, .12], [.5, .02], [.56, .07], [.7, 0]]) grad.addColorStop(o, `rgba(255,255,235,${a})`);
    g.fillStyle = grad; g.fillRect(0, 0, 256, 4);
    const sweepTex = new T.CanvasTexture(c);
    add(door, new T.PlaneGeometry(6, 4.2), new T.MeshBasicMaterial({ map: sweepTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), 0, 2.28, .1, 4);
    model.add(door);

    return { model, door, tape, reels, face, sweepTex };
  }

  function studio(renderer) {
    const room = new T.Scene();
    room.background = new T.Color(0x20251a);
    const panel = (color, w, h, x, y, z) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color, side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
    };
    panel(0xffffff, 7, 4, -6, 6, 6); panel(0xfffbe8, 1.2, 9, 8, 1, 4);
    panel(0x8fb23a, 6, 3, -5, -6, 3); panel(0xdfe8d0, 10, 1.5, 0, 8, -3); panel(0xffffff, .5, 8, -8, 0, 2);
    const pmrem = new T.PMREMGenerator(renderer);
    const env = pmrem.fromScene(room, .03).texture;
    pmrem.dispose();
    return env;
  }

  function create(box, imgs) {
    let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch { return; }
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(22, 776 / 680, 1, 60);
    camera.position.z = 25.2;
    scene.environment = studio(renderer);
    const key = new T.DirectionalLight(0xffffff, .7), back = new T.DirectionalLight(0xd9ffa0, .55);
    key.position.set(-4, 6, 8); back.position.set(6, -2, -3);
    scene.add(key, back, new T.HemisphereLight(0xf4ffe0, 0x39442a, .65));
    const parts = build(renderer, imgs);
    scene.add(parts.model);
    box.appendChild(renderer.domElement).className = "gl-view";
    box.classList.add("gl");
    renderer.domElement.addEventListener("webglcontextlost", () => box.classList.remove("gl"));
    const resize = () => {
      renderer.setSize(box.clientWidth * 1.44, box.clientWidth * 680 / 776 * 1.44, false);
      if (still) draw(0, 0);
    };
    let spin = 0, hover = 0, x = 0, y = 0;

    function draw(now, dt) {
      const t = now / 1000, ease = 1 - Math.exp(-dt * 4.5), pose = box.pose || { rx: 0, ry: 0, rz: 0, open: 0 };
      const b = box.getBoundingClientRect();
      const over = fine && px > b.left && px < b.right && py > b.top && py < b.bottom;
      x += (tx - x) * ease; y += (ty - y) * ease; hover += ((over ? 1 : 0) - hover) * ease;
      const idle = still ? 0 : 1, k = innerWidth < 800 ? .6 : 1;
      parts.model.rotation.set(
        .2 + (-y * .09 + Math.sin(t * .72) * .05 * idle) * k + pose.rx,
        -.22 + (x * .13 + Math.sin(t * .91) * .09 * idle) * k - hover * .05 + pose.ry,
        -.268 + Math.sin(t * .47) * .018 * idle + pose.rz, "ZXY");
      parts.model.position.set(Math.sin(t * .53) * .08 * idle, Math.sin(t * 1.05) * .12 * idle, -.5);
      parts.model.scale.setScalar(1 + hover * .02);
      parts.door.rotation.x = pose.open * .95;
      parts.tape.position.set(0, pose.open * 2.1, pose.open * .35);
      spin += dt * (document.querySelector("#rec.on") ? 3.2 : .5);
      parts.reels.forEach(r => (r.rotation.z = -spin));
      parts.face.color.setScalar(.93 + Math.sin(t * 1.1) * .05 * idle);
      parts.sweepTex.offset.x = still ? 1 : 1 - ((t % 8) / 2.4) * 2;
      key.position.x = -4 + x * 5 + hover * 2;
      renderer.render(scene, camera);
    }
    new ResizeObserver(resize).observe(box);
    resize();
    let last = performance.now();
    if (!still) requestAnimationFrame(function tick(now) {
      const dt = Math.min((now - last) / 1000, .05); last = now;
      const b = box.getBoundingClientRect();
      if (b.bottom > -80 && b.top < innerHeight + 80) draw(now, dt);
      requestAnimationFrame(tick);
    });
  }

  let tx = 0, ty = 0, px = -99, py = -99;
  if (fine && !still) {
    addEventListener("pointermove", e => { px = e.clientX; py = e.clientY; tx = px / innerWidth * 2 - 1; ty = py / innerHeight * 2 - 1; });
    document.documentElement.addEventListener("pointerleave", () => { tx = ty = 0; px = py = -99; });
  }
  loadAll.then(imgs => document.querySelectorAll(".product").forEach(box => create(box, imgs))).catch(e => console.warn("3D view unavailable", e));
})();
