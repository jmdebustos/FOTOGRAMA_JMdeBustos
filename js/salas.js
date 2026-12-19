const carousel = document.querySelector('.carousel');
const items = Array.from(document.querySelectorAll('.carousel-item'));

const total = items.length;

let rotationY = 0;
let rotationX = -10;
let radius = 0;


function calculateRadius() {
  const scene = document.querySelector('.scene');
  const sceneWidth = scene.offsetWidth;
  return sceneWidth * 0.45;
}


function layoutItems() {
  radius = calculateRadius();
  const angleStep = 360 / total;

  items.forEach((item, i) => {
    const angle = angleStep * i;
    const rad = angle * Math.PI / 180;

    const x = Math.sin(rad) * radius;
    const z = Math.cos(rad) * radius;

    item.style.transform = `
      translate(-50%, -50%)
      translate3d(${x}px, 0px, ${z}px)
      rotateY(${angle}deg)
    `;
  });
}


function updateTransform() {
  carousel.style.transform = `
    translate(-50%, -50%)
    rotateX(${rotationX}deg)
    rotateY(${rotationY}deg)
  `;
}


window.addEventListener('wheel', (e) => {
  if (e.target.closest('.search, .ui-autocomplete, .nav, .topbar')) return;
  e.preventDefault();
  rotationY += e.deltaY * 0.15;
  updateTransform();
}, { passive: false });


window.addEventListener('resize', () => {
  layoutItems();
  updateTransform();
});


items.forEach((item) => {
  item.addEventListener('click', () => {
    if (didDrag) return;
    window.location.href = item.dataset.url;
  });
  item.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      window.location.href = item.dataset.url;
    }
  });
});

let pointerX = null;
let didDrag = false;
const scene = document.querySelector('.scene');
scene.addEventListener('pointerdown', event => {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  pointerX = event.clientX;
  didDrag = false;
});
scene.addEventListener('pointermove', event => {
  if (pointerX === null) return;
  const delta = event.clientX - pointerX;
  if (!didDrag && Math.abs(delta) < 8) return;
  didDrag = true;
  rotationY += delta * 0.3;
  pointerX = event.clientX;
  updateTransform();
});
window.addEventListener('pointerup', () => { pointerX = null; });
scene.addEventListener('pointercancel', () => { pointerX = null; });
window.addEventListener('keydown', event => {
  if (event.target.closest('input, .ui-autocomplete')) return;
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    rotationY += (event.key === 'ArrowRight' ? -1 : 1) * (360 / total);
    updateTransform();
  }
});

layoutItems();
updateTransform();


