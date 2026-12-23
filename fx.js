// Layered 2.5D player, pointer response and cursor dot
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const img = (src, cls, z = 0) => `<img class="${cls}" src="assets/${src}.webp" alt="" style="--z:${z}px">`;

  const rigs = [...document.querySelectorAll(".product")].map(box => {
    const alt = box.querySelector("img:not(.eject)").alt;
    box.innerHTML = '<i class="shadow"></i><div class="rig">' +
      [-42, -35, -28, -21, -14, -7].map(z => img("side", "lay", z)).join("") +
      img("player", "lay face") + img("player", "lay reel a", 1) + img("player", "lay reel b", 1) +
      '<i class="lay glow" style="--z:2px"></i><i class="lay gloss" style="--z:22px"></i></div>';
    box.querySelector(".face").alt = alt;
    return { box, rig: box.querySelector(".rig"), shadow: box.querySelector(".shadow"), hover: 0 };
  });

  let tx = 0, ty = 0, x = 0, y = 0, mx = -99, my = -99, dx = -99, dy = -99, last = performance.now(), spin = 0;
  let dot;
  if (fine && !still) {
    dot = document.body.appendChild(Object.assign(document.createElement("i"), { className: "cursor" }));
    addEventListener("pointermove", e => {
      tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1;
      mx = e.clientX; my = e.clientY;
      dot.classList.toggle("on", !!e.target.closest("a,button"));
    });
    document.documentElement.addEventListener("pointerleave", () => { tx = ty = 0; mx = my = -99; });
  }
  if (still) return;

  requestAnimationFrame(function tick(now) {
    const dt = Math.min((now - last) / 1000, .05); last = now;
    const ease = 1 - Math.exp(-dt * 5), t = now / 1000;
    x += (tx - x) * ease; y += (ty - y) * ease;
    if (document.querySelector("#rec.on")) spin += dt * 90;
    if (dot) {
      dx += (mx - dx) * ease * 3; dy += (my - dy) * ease * 3;
      dot.style.translate = `${dx}px ${dy}px`;
    }
    for (const r of rigs) {
      if (r.box.classList.contains("gl")) continue; // the 3D view has replaced these layers
      const b = r.box.getBoundingClientRect();
      if (b.bottom < 0 || b.top > innerHeight) continue;
      const over = fine && mx > b.left && mx < b.right && my > b.top && my < b.bottom;
      r.hover += ((over ? 1 : 0) - r.hover) * ease;
      const k = innerWidth < 800 ? .6 : 1;
      const ry = (x * 7 + Math.sin(t * .9) * 4.5) * k, rx = (-y * 5 + Math.sin(t * .7 + 1) * 3) * k;
      const lift = Math.sin(t * 1.05);
      r.rig.style.transform = `translate3d(${Math.sin(t * .53) * 8}px,${lift * 11}px,0) rotateX(${rx}deg) rotateY(${ry}deg) scale(${1 + r.hover * .018})`;
      r.shadow.style.transform = `translateX(${-ry * 4}px) scale(${1 - lift * .05})`;
      r.box.style.setProperty("--gx", `${50 - ry * 5}%`);
      r.box.style.setProperty("--lit", .7 + r.hover * .3);
      r.rig.querySelectorAll(".reel").forEach(el => el.style.rotate = `${spin}deg`);
    }
    requestAnimationFrame(tick);
  });
})();
