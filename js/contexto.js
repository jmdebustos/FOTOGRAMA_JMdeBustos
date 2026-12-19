
(() => {
  const story = document.getElementById('story');
  if (!story) return;
  const root = document.documentElement;
  const topbar = document.querySelector('.topbar');
  const text = document.querySelector('.L-text');
  const media = document.querySelector('.L-media');
  const actions = document.querySelector('.L-media .actions');
  const hint = document.querySelector('.hint');
  let ticking = false;
  function update() {
    ticking = false;
    const headerHeight = topbar?.getBoundingClientRect().height || 74;
    root.style.setProperty('--topbarH', `${headerHeight}px`);
    const total = Math.max(1, story.offsetHeight - Math.max(1, innerHeight - headerHeight));
    const p = Math.max(0, Math.min(1, (headerHeight - story.getBoundingClientRect().top) / total));
    root.style.setProperty('--p', p);
    text.inert = p > .4;
    text.style.pointerEvents = p > .4 ? 'none' : 'auto';
    media.inert = p < .4;
    media.style.pointerEvents = p < .4 ? 'none' : 'auto';
    actions.inert = p < .7;
    if (hint) hint.hidden = p > .04 || !!topbar?.querySelector(".nav.is-open");
  }
  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  if (topbar && window.ResizeObserver) new ResizeObserver(requestUpdate).observe(topbar);
  document.getElementById('btnRecorrido')?.addEventListener('click', () => { location.href = 'SalaAventuras.html'; });
  document.getElementById('btnSalas')?.addEventListener('click', () => { location.href = 'Salas.html'; });
  update();
})();
