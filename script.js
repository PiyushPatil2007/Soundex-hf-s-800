// Put your real product page URL here. Empty shows a placeholder notice.
const PURCHASE_URL = "";

// Bar heights sampled from the reference video's full waveform
const WAVE = [.87,.72,.88,.83,.8,.75,.58,.83,.71,.32,.36,.42,.48,.42,.55,.71,.25,.19,.29,.36,.65,.61,.87,.74,.55,.94,.91,.94,.96,.95,.91,.83,.48,.87,.56,.46,.96,.84,.91,.8,.46,.55,.63,.53,.61,.76,.91,.96,.91,.97,.98,.89,.71,.36,.41,.91,.8,.95,.98,.99];

const $ = s => document.querySelector(s);
const clamp = v => Math.max(0, Math.min(1, v));
const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const narrow = matchMedia("(max-width: 800px)");
const progress = r => clamp(-r.top / (r.height - innerHeight));
const rec = $("#rec"), wave = $("#wave"), beat = $("#beat"), parts = $("#parts"), buy = $("#buy");

// Build the repeating headlines
for (const m of document.querySelectorAll(".words")) m.innerHTML = '<img src="assets/unleash.svg" alt="">'.repeat(4);
$(".poster").innerHTML = '<div class="tile"><img src="assets/buynow.png" alt=""><img src="assets/squiggle.png" alt=""></div>'.repeat(4);

/* Controls */
let playing = false, userPaused = false, clock = 0, last = 0;
function setPlaying(on) {
  playing = on;
  rec.classList.toggle("on", on);
  rec.setAttribute("aria-pressed", on);
  rec.querySelector("span").textContent = on ? "RECORD PAUSE" : "RECORD START";
}
rec.onclick = () => {
  endIntro();
  userPaused = playing;
  setPlaying(!playing);
  const r = wave.getBoundingClientRect();
  if (playing && (r.top > 0 || r.bottom < innerHeight)) wave.scrollIntoView();
};
new IntersectionObserver(([e]) => setPlaying(e.isIntersecting && !userPaused && !still), { threshold: .15 }).observe(wave);
const order = () => PURCHASE_URL ? location.assign(PURCHASE_URL) : $("#shop").showModal();
$("#order").onclick = order;
$(".h-buy").onclick = e => { if (buy.getBoundingClientRect().top <= 1) { e.preventDefault(); order(); } };

/* Intro: logo loader, scan to 100%, bar wipe. Any input skips it. */
let introDone = false, revealed = 0, heroStart = 0;
function endIntro() { introDone = true; document.body.classList.remove("intro"); }
["wheel", "touchstart", "keydown", "click"].forEach(t => addEventListener(t, endIntro, { once: true, passive: true }));
const t0 = performance.now();
function intro(now) {
  if (introDone) return;
  const s = (now - t0) / 1000;
  $(".loader").style.opacity = s < 1 ? 1 : 0;
  const p = smooth((s - 1.2) / 3.8);
  $(".scan .photo").style.clipPath = `inset(${100 - p * 100}% 0 0 0)`;
  $(".scan").style.transform = `perspective(1100px) rotateY(${-35 * (1 - p)}deg)`;
  document.querySelectorAll(".pc").forEach(o => o.textContent = String(Math.round(p * 100)).padStart(3, "0") + "%");
  document.querySelectorAll(".flare").forEach(f => f.style.transform = `scaleX(${.15 + p * .85})`);
  $(".wipe").style.width = `calc(${smooth((s - 5.2) / .9) * 100}% - ${44 * innerWidth / 1504}px)`;
  $(".wipe").style.setProperty("--bar", `${90 - smooth((s - 6.1) / .5) * 84}%`);
  if (s > 6.7) return endIntro();
  requestAnimationFrame(intro);
}
if (still || scrollY > 10 || location.hash) endIntro(); else requestAnimationFrame(intro);

/* Waveform: head = playhead position, amp = height, lines = guide line opacity */
function draw(canvas, head, amp, lines, t) {
  const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio, 2);
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = w * d; canvas.height = h * d; }
  const g = canvas.getContext("2d");
  g.setTransform(d, 0, 0, d, 0, 0);
  g.clearRect(0, 0, w, h);
  const n = narrow.matches ? 30 : 60, step = w / n;
  for (let i = 0; i < n; i++) {
    const x = (i + .5) * step;
    g.fillStyle = "#1e1f1c";
    if (lines > 0) { g.globalAlpha = lines; g.fillRect(x, 0, 1.3, h); g.globalAlpha = 1; }
    if (x > head * w) continue;
    const near = clamp((head * w - x) / (step * 7));
    const bar = Math.max(step * .3, h * .96 * WAVE[i] * amp * near * (.95 + .05 * Math.sin(t * 6 + i * 1.7)));
    g.beginPath();
    g.roundRect(x - step * .4, (h - bar) / 2, step * .8, bar, step * .4);
    g.fill();
  }
  if (lines > 0 && head > 0 && head < 1) {
    g.fillStyle = "#e95201";
    g.globalAlpha = lines;
    const x = head * w;
    g.fillRect(x - 3, 0, 6, h);
    for (const [y, s] of [[0, 1], [h, -1]]) {
      g.beginPath(); g.moveTo(x - 16, y);
      g.quadraticCurveTo(x - 3, y, x - 3, y + 30 * s);
      g.lineTo(x + 3, y + 30 * s);
      g.quadraticCurveTo(x + 3, y, x + 16, y);
      g.fill();
    }
    g.globalAlpha = 1;
  }
}

const heroWords = $("#hero .words"), beatWords = $("#beat .words"), beatCassette = $("#beat .product"), poster = $(".poster");
const layers = [...document.querySelectorAll("#parts .part")], notes = [...document.querySelectorAll("#parts .note")];
const smoother = v => { v = clamp(v); return v * v * v * (v * (v * 6 - 15) + 10); };
let partsAt = 0, beatAt = 0, aim = 0, aimTo = 0;
if (matchMedia("(pointer: fine)").matches && !still) addEventListener("pointermove", e => (aimTo = e.clientX / innerWidth * 2 - 1));

// On phones, crop the diagram tighter and move the labels inside the frame
function fitDiagram() {
  $("#parts svg").setAttribute("viewBox", narrow.matches ? "470 130 560 950" : "0 0 1504 1128");
  const pos = [[1001, 337, 800, 270], [480, 693, 679, 1000], [1013, 899, 770, 1050]];
  document.querySelectorAll(".notes text").forEach((el, i) => {
    el.setAttribute("x", pos[i][narrow.matches ? 2 : 0]);
    el.setAttribute("y", pos[i][narrow.matches ? 3 : 1]);
  });
  document.querySelectorAll(".note path,.pt").forEach(el => el.style.display = narrow.matches ? "none" : "");
}
narrow.addEventListener("change", fitDiagram);
fitDiagram();

function frame(now) {
  const dt = Math.min((now - last) / 1000, .05); last = now;
  if (playing) clock += dt;
  const t = still ? 0 : now / 1000;
  const x = innerWidth / 1504, y = innerHeight / 1128;
  const period = heroWords.firstElementChild?.offsetWidth || 1;
  const wr = wave.getBoundingClientRect(), br = beat.getBoundingClientRect(), pr = parts.getBoundingClientRect(), or = buy.getBoundingClientRect();

  if (introDone && !heroStart && !still) heroStart = now;
  // Hero starts in the same position as the reference still
  const heroX = 16 * x - 551 * period / 1362 - (Math.max(0, (heroStart ? now - heroStart : 0) / 1000 - 1.5) * 45 * y) % period;
  heroWords.style.transform = `translateX(${heroX}px)`;

  const wp = progress(wr), collapse = smooth((wp - .6) / .35);
  document.body.classList.toggle("waving", wr.top < 90 && wr.bottom > innerHeight * .6 && collapse < .5);
  if (wr.top < innerHeight && wr.bottom > 0) {
    const head = still || wp > .6 ? 1.2 : (clock / 6) % 1.33;
    draw(wave.querySelector("canvas"), head, 1 - collapse * .9, 1 - clamp(collapse * 2), clock);
    $(".info").style.opacity = 1 - clamp(collapse * 3);
    $("#time").textContent = "00:" + String(Math.floor(clock % 60)).padStart(2, "0") + ":" + String(Math.floor(clock * 100 % 100)).padStart(2, "0");
  }

  // Bars leave, headline arrives, cassette tumbles in, type stretches tall
  if (br.top < innerHeight && br.bottom > 0) {
    beatAt += ((still ? .4 : progress(br)) - beatAt) * (still ? 1 : 1 - Math.exp(-dt * 7));
    const p = beatAt;
    const enter = smooth(p / .3), stretch = smooth((p - .45) / .4);
    const c = beat.querySelector("canvas");
    draw(c, 1.1, .2 + .5 * enter, 0, t);
    c.style.transform = `translateX(${-enter * 101}%)`;
    beatWords.style.transform = `translateX(${(1 - enter) * innerWidth - (Math.max(0, p - .3) * period * .9) % period}px) scaleY(${1 + stretch * (narrow.matches ? .2 : 1.7)})`;
    beatCassette.pose = {
      rx: Math.sin(Math.PI * enter) * .35,
      ry: (1 - enter) * -3.4 + (p - .4) * .45,
      rz: (1 - enter) * -.9 + stretch * .1,
      open: still ? 0 : smoother(Math.sin(Math.PI * clamp((p - .16) / .36)))
    };
    if (beatCassette.classList.contains("gl")) beatCassette.style.transform = `translate(${Math.sin(p * 4) * 2}vw,${(1 - enter) * 75}vh)`;
    else beatCassette.style.transform = `translate(${Math.sin(p * 4) * 2}vw,${(1 - enter) * 75}vh) perspective(1100px) rotateY(${(1 - enter) * -55 + (p - .4) * 30}deg) rotate(${(1 - enter) * -55 + stretch * 6}deg)`;
  }

  // Scroll is damped, then each layer separates on its own timing. Fully reversible.
  const follow = still ? 1 : 1 - Math.exp(-dt * 7);
  partsAt += ((still ? 1 : progress(pr)) - partsAt) * follow;
  if (pr.top < innerHeight && pr.bottom > 0) {
    const pp = partsAt, rise = smoother(pp / .18), float = still ? 0 : smooth((pp - .82) / .12);
    const openOf = l => still ? 1 : smoother((pp - .16 - +l.dataset.a) / .46);
    // Starts as a closed device, lower in the frame, and settles as it opens
    const whole = still ? 1 : smoother((pp - .16) / .6);
    parts.querySelector(".rig").style.transform = `translateY(${(1 - rise) * 460 - (1 - whole) * 195}px)`;
    aim += (aimTo - aim) * follow * .6;
    layers.forEach((l, i) => {
      const open = openOf(l), mid = Math.sin(Math.PI * open);
      const sway = Math.sin(t * 1.1 + i * 1.3) * 3 * float;
      const y = l.dataset.y * (1 - open) + l.dataset.e * open + sway;
      l.style.transformOrigin = "750px 600px";
      l.style.transform = `translate(${aim * l.dataset.d * open}px,${y}px) rotate(${mid * l.dataset.r}deg)`;
      if (l.parentNode.classList.contains("inner")) l.style.opacity = smooth(open * 6);
    });
    parts.querySelector(".guides").style.opacity = whole * .4;
    notes.forEach((n, i) => n.style.setProperty("--n", still ? 1 : smooth((pp - .8 - i * .045) / .1)));
  }

  document.body.classList.toggle("orange", or.top < 80 * x);
  if (or.top < innerHeight) {
    const c = buy.querySelector("canvas"), gone = still || progress(or) > .3;
    c.classList.toggle("gone", gone);
    draw(c, 1.1, 1, 0, t);
    // Holds the reference composition for two seconds, then travels right
    revealed = gone ? revealed || now : 0;
    const tile = 1381 * y, travel = still || !revealed ? 0 : Math.max(0, now - revealed - 2000) * .14 * y;
    poster.style.transform = `translateX(${(narrow.matches ? 16 : 595 * x) - 2 * tile + (travel % tile)}px)`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
