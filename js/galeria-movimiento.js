
function setEndActionsVisible(visible) {
  if (!endActions) return;
  endActions.inert = !visible;
  endActions.classList.toggle("isVisible", !!visible);
  endActions.setAttribute("aria-hidden", visible ? "false" : "true");
}

function isLastCardCentered() {
  const cards = track.querySelectorAll(".artCard");
  if (!cards.length) return false;

  const last = cards[cards.length - 1];
  const r = last.getBoundingClientRect();
  const center = window.innerWidth / 2;
  const lastCenter = r.left + r.width / 2;

  const TH = Math.max(18, r.width * 0.08);
  return Math.abs(lastCenter - center) <= TH;
}

function updateEndActions() {
  if (!WORKS || WORKS.length < 1) return;
  setEndActionsVisible(isLastCardCentered());
}

let currentX = 0, targetX = 0;
const ease = 0.075;

let startClientX = 0;
let startScrollY = 0;
let lastClientX  = 0;
let lastTime     = 0;
let velocityX    = 0;
let inertiaRAF   = null;
let snapTimer    = null;

function getScrollProgress() {
  const rect = section.getBoundingClientRect();
  const vh = window.innerHeight;
  const total = section.offsetHeight - vh;
  const scrolled = clamp(-rect.top, 0, total);
  const p = total === 0 ? 0 : scrolled / total;
  return { p, total };
}
function maxX() {
  return Math.max(0, track.scrollWidth - window.innerWidth);
}
function updateEdgePadding() {
  const first = track.querySelector(".artCard");
  if (!first) return;
  const cardW = first.offsetWidth;
  const edge = Math.max(18, (window.innerWidth - cardW) / 2);
  document.documentElement.style.setProperty("--edgePad", `${edge}px`);
}
function updateTargetX() {
  const { p } = getScrollProgress();
  targetX = -p * maxX();
}

function apply3DEffect() {
  const cards = track.querySelectorAll(".artCard");
  const centerX = window.innerWidth / 2;

  cards.forEach(card => {
    const r = card.getBoundingClientRect();
    const cardCenter = r.left + r.width / 2;
    const dist = (cardCenter - centerX) / centerX;
    const n = clamp(dist, -1, 1);

    const rotY  = n * -24;
    const z     = (1 - Math.abs(n)) * 160;
    const scale = 0.93 + (1 - Math.abs(n)) * 0.10;
    const tiltX = (1 - Math.abs(n)) * 1.8;

    card.style.transform =
      `translate3d(0,0,${z}px) rotateY(${rotY}deg) rotateX(${tiltX}deg) scale(${scale})`;

    const blur = Math.abs(n) * 1.05;
    const op   = 0.78 + (1 - Math.abs(n)) * 0.22;

    card.style.filter  = `blur(${blur}px)`;
    card.style.opacity = op;

    const img = card.querySelector("img");
    if (img) {
      const px = n * -18;
      const py = (1 - Math.abs(n)) * 6;
      img.style.transform = `translate3d(${px}px,${py}px,0) scale(1.08)`;
    }
  });
}

function tick() {
  currentX += (targetX - currentX) * ease;
  track.style.transform = `translate3d(${currentX}px,0,0)`;

  apply3DEffect();
  updateEndActions();
  window.updateGalleryControls?.();

  requestAnimationFrame(tick);
}

function xToScrollDelta(dx) {
  const mx = maxX();
  const { total } = getScrollProgress();
  if (mx === 0 || total === 0) return 0;
  return (dx / mx) * total;
}
function stopInertia() {
  if (inertiaRAF) {
    cancelAnimationFrame(inertiaRAF);
    inertiaRAF = null;
  }
}
function snapToNearest() {
  const rect = section.getBoundingClientRect();
  if (!(rect.top <= 0 && rect.bottom >= window.innerHeight * 0.6)) return;

  const cards = Array.from(track.querySelectorAll(".artCard"));
  const centerX = window.innerWidth / 2;

  let best = null, bestDist = Infinity;
  for (const card of cards) {
    const r = card.getBoundingClientRect();
    const c = r.left + r.width / 2;
    const d = Math.abs(c - centerX);
    if (d < bestDist) { bestDist = d; best = card; }
  }
  if (!best) return;

  const r = best.getBoundingClientRect();
  const cardCenter = r.left + r.width / 2;
  const deltaToCenter = cardCenter - centerX;

  const mx = maxX();
  const { total } = getScrollProgress();
  if (mx === 0 || total === 0) return;

  const desiredX = currentX - deltaToCenter;
  const desiredXClamped = clamp(desiredX, -mx, 0);
  const desiredP = (-desiredXClamped) / mx;

  const sectionTop = section.getBoundingClientRect().top + window.scrollY;
  const desiredScrollY = sectionTop + desiredP * total;

  window.scrollTo({ top: desiredScrollY, behavior: "smooth" });
}
function startInertia() {
  stopInertia();
  const friction = 0.92;
  const minV = 0.06;

  const step = () => {
    velocityX *= friction;
    if (Math.abs(velocityX) < minV) {
      inertiaRAF = null;
      snapToNearest();
      return;
    }
    window.scrollTo({ top: window.scrollY - xToScrollDelta(velocityX), behavior: "auto" });
    inertiaRAF = requestAnimationFrame(step);
  };
  inertiaRAF = requestAnimationFrame(step);
}

function onScroll() {
  updateTargetX();
  clearTimeout(snapTimer);
  snapTimer = setTimeout(() => snapToNearest(), 170);
}
function onResize() {
  updateEdgePadding();
  updateTargetX();
  apply3DEffect();
}

let isDown = false;
let dragged = false;
let downX = 0, downY = 0;
let pressedCardEl = null;

const DRAG_THRESHOLD_PX = 10;

function onPointerDown(e) {
  if (e.pointerType === "mouse" && e.button !== 0) return;
  if (e.target.closest(".endActions, button, a")) return;

  const rect = sticky.getBoundingClientRect();
  if (e.clientY < rect.top || e.clientY > rect.bottom) return;

  isDown = true;
  dragged = false;

  downX = e.clientX;
  downY = e.clientY;

  pressedCardEl = e.target.closest(".artCard");

  startClientX = e.clientX;
  startScrollY = window.scrollY;
  lastClientX = e.clientX;
  lastTime = performance.now();
  velocityX = 0;

  stopInertia();
}

function onPointerMove(e) {
  if (!isDown) return;

  const dx0 = e.clientX - downX;
  const dy0 = e.clientY - downY;


  if (!dragged && e.pointerType === "touch" && Math.abs(dy0) > Math.abs(dx0)) return;

  if (!dragged && Math.hypot(dx0, dy0) > DRAG_THRESHOLD_PX) {
    dragged = true;
    sticky.classList.add("isDragging");
    sticky.setPointerCapture?.(e.pointerId);
  }
  if (!dragged) return;

  const dragDx = e.clientX - startClientX;
  window.scrollTo({ top: startScrollY - xToScrollDelta(dragDx), behavior: "auto" });

  const now = performance.now();
  const dt = Math.max(8, now - lastTime);
  const dxFrame = e.clientX - lastClientX;
  velocityX = dxFrame / dt * 16;

  lastClientX = e.clientX;
  lastTime = now;
}

function onPointerUp() {
  if (!isDown) return;

  isDown = false;
  sticky.classList.remove("isDragging");

  if (dragged) {
    if (Math.abs(velocityX) > 0.35) startInertia();
    else snapToNearest();
  }
}

function onStickyClickCapture() {
  if (dragged) { pressedCardEl = null; return; }
  if (!pressedCardEl) return;

  const idx = Number(pressedCardEl.dataset.idx);
  if (!Number.isNaN(idx) && WORKS[idx]) openModal(WORKS[idx]);

  pressedCardEl = null;
}

