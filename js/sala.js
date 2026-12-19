
const section = document.getElementById("gallery");
const sticky = document.getElementById("sticky");
const track = document.getElementById("track");
const endActions = document.getElementById("endActions");
const catalogueStatus = document.getElementById("catalogueStatus");
const loadingLayer = document.getElementById("loadingLayer");
const modalOverlay = document.getElementById("modalOverlay");
const catalogue = window.FotoCatalogue;
const room = window.FotoConfig.rooms.find(item => item.key === document.body.dataset.room);
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
let WORKS = [];
let returnFocus;
let modalRequest = 0;
let motionStarted = false;
let modalFilmIndex = -1;
let lastGalleryIndex = -1;

function fact(label, value) {
  const block = document.createElement("div");
  block.className = "fact";
  const heading = document.createElement("div");
  heading.className = "factLabel";
  heading.textContent = label;
  const content = document.createElement("div");
  content.className = "factValue";
  content.textContent = value || "No disponible en el catálogo";
  block.append(heading, content);
  return block;
}

function renderModal(film, status) {
  document.getElementById("mTitle").textContent = catalogue.title(film);
  document.getElementById("mMeta").textContent = `${film.release_date} · ${film.running_time} min · ${film.director}`;
  catalogue.setImage(document.getElementById("mImg"), film);
  const synopsis = document.createElement("p");
  synopsis.className = "film-synopsis";
  synopsis.textContent = window.FotoSynopsis[film.id] || "Sinopsis no disponible en español.";
  const more = document.createElement("details");
  more.className = "film-extra";
  const summary = document.createElement("summary");
  summary.textContent = "Ficha técnica";
  more.append(summary, fact("Título original", `${film.original_title || film.title} · ${film.original_title_romanised || film.title}`), fact("Producción", film.producer), fact("Rotten Tomatoes · dato del catálogo", `${film.rt_score}/100`));
  const sourceStatus = document.createElement("p");
  sourceStatus.className = "detail-status";
  sourceStatus.setAttribute("role", "status");
  sourceStatus.hidden = status.startsWith("Ficha consultada");
  sourceStatus.textContent = status;
  document.getElementById("mFacts").replaceChildren(synopsis, more, sourceStatus);
  window.FotoFavorites.updateButton(document.getElementById("mFavorite"), film.id);
  document.getElementById("mSource").href = `${catalogue.BASE}/films/${encodeURIComponent(film.id)}`;
  document.getElementById("mCatalogue").href = "https://www.ghibli.jp/works/";
  modalFilmIndex = WORKS.findIndex(item => item.id === film.id);
  document.getElementById("modalPosition").textContent = `${String(modalFilmIndex + 1).padStart(2, "0")} / ${String(WORKS.length).padStart(2, "0")}`;
  document.getElementById("modalPrev").disabled = modalFilmIndex <= 0;
  document.getElementById("modalNext").disabled = modalFilmIndex >= WORKS.length - 1;
}

async function openModal(film) {
  stopInertia();
  clearTimeout(snapTimer);
  const request = ++modalRequest;
  const alreadyOpen = modalOverlay.classList.contains("isOpen");
  returnFocus = document.activeElement?.closest?.(".artCard") || track.querySelector(`[data-id="${film.id}"]`);
  renderModal(film, "Consultando la ficha de la película…");
  modalOverlay.classList.add("isOpen");
  modalOverlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  if (!alreadyOpen) document.getElementById("modalClose").focus();
  try {
    const freshFilm = await catalogue.getFilm(film.id);
    if (request !== modalRequest) return;
    renderModal(freshFilm, "Ficha consultada en Ghibli API.");
  } catch {
    if (request !== modalRequest) return;
    renderModal(film, "No se ha podido actualizar la ficha. Mostrando los datos ya cargados.");
    const retry = document.createElement("button");
    retry.className = "btn detail-retry";
    retry.type = "button";
    retry.textContent = "Volver a consultar";
    retry.addEventListener("click", () => openModal(film));
    document.getElementById("mFacts").append(retry);
  }
}

function closeModal() {
  ++modalRequest;
  modalOverlay.classList.remove("isOpen");
  modalOverlay.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
  if (modalFilmIndex >= 0) scrollToFilm(modalFilmIndex);
  returnFocus?.focus({ preventScroll: true });
}

function renderFilms() {
  const fragment = document.createDocumentFragment();
  WORKS.forEach((film, index) => {
    const card = document.createElement("article");
    card.className = "artCard";
    card.dataset.idx = index;
    card.dataset.id = film.id;
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `Ver ficha de ${catalogue.title(film)}`);
    const media = document.createElement("div");
    media.className = "media";
    const image = document.createElement("img");
    image.draggable = false;
    image.decoding = "async";
    catalogue.setImage(image, film);
    media.append(image);
    const meta = document.createElement("div");
    meta.className = "artMeta";
    const kicker = document.createElement("p");
    kicker.className = "kicker";
    kicker.textContent = `${String(index + 1).padStart(2, "0")} / ${String(WORKS.length).padStart(2, "0")} · ${room.label}`;
    const title = document.createElement("h3");
    title.textContent = catalogue.title(film);
    const subtitle = document.createElement("p");
    subtitle.textContent = `${film.director} · ${film.release_date}`;
    meta.append(kicker, title, subtitle);
    card.append(media, meta);
    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openModal(film); }
    });
    fragment.append(card);
  });
  track.replaceChildren(fragment);
  lastGalleryIndex = -1;
}

function scrollToFilm(index, { open = false } = {}) {
  const card = track.children[index];
  if (!card) return;
  updateEdgePadding();
  const centreOffset = card.offsetLeft + card.offsetWidth / 2 - window.innerWidth / 2;
  const progress = maxX() ? clamp(centreOffset / maxX(), 0, 1) : 0;
  const sectionTop = section.getBoundingClientRect().top + window.scrollY;
  const { total } = getScrollProgress();
  window.scrollTo({ top: sectionTop + progress * total, behavior: "instant" });
  updateTargetX();
  currentX = targetX;
  track.style.transform = `translate3d(${currentX}px,0,0)`;
  apply3DEffect();
  updateGalleryControls();
  if (open) openModal(WORKS[index]);
}

function nearestFilmIndex() {
  let nearest = 0, distance = Infinity;
  [...track.children].forEach((card, index) => {
    const rect = card.getBoundingClientRect();
    const currentDistance = Math.abs(rect.left + rect.width / 2 - innerWidth / 2);
    if (currentDistance < distance) { nearest = index; distance = currentDistance; }
  });
  return nearest;
}
function updateGalleryControls() {
  if (!WORKS.length) return;
  const index = nearestFilmIndex();
  if (index === lastGalleryIndex) return;
  lastGalleryIndex = index;
  document.getElementById("galleryPosition").textContent = `${String(index + 1).padStart(2, "0")} / ${String(WORKS.length).padStart(2, "0")}`;
  document.getElementById("galleryPrev").disabled = index === 0;
  document.getElementById("galleryNext").disabled = index === WORKS.length - 1;
}
window.updateGalleryControls = updateGalleryControls;
const roomLabel = document.getElementById("galleryRoom");
roomLabel.textContent = `${String(window.FotoConfig.rooms.indexOf(room) + 1).padStart(2, "0")} / 06 · ${room.label}`;
document.getElementById("galleryPrev").addEventListener("click", () => scrollToFilm(clamp(nearestFilmIndex() - 1, 0, WORKS.length - 1)));
document.getElementById("galleryNext").addEventListener("click", () => scrollToFilm(clamp(nearestFilmIndex() + 1, 0, WORKS.length - 1)));
document.getElementById("modalPrev").addEventListener("click", () => { if (modalFilmIndex > 0) openModal(WORKS[modalFilmIndex - 1]); });
document.getElementById("modalNext").addEventListener("click", () => { if (modalFilmIndex < WORKS.length - 1) openModal(WORKS[modalFilmIndex + 1]); });

async function loadFilms(refresh = false) {
  loadingLayer.hidden = false;
  loadingLayer.setAttribute("aria-hidden", "false");
  document.getElementById("loadingTitle").textContent = `Cargando películas de ${room.label.toLowerCase()}…`;
  document.getElementById("loadingSub").textContent = "Preparando el recorrido";
  loadingLayer.querySelector(".spinner").hidden = false;
  loadingLayer.querySelector(".retry-catalogue")?.remove();
  catalogueStatus.textContent = "Conectando con el catálogo de películas…";
  try {
    const result = await catalogue.getFilms({ refresh });
    WORKS = room.ids.map(id => result.films.find(film => film.id === id)).filter(Boolean);
    renderFilms();
    if (!WORKS.length) throw new Error("Esta sala no contiene películas disponibles.");
    catalogueStatus.textContent = `${WORKS.length} películas · ${result.source === "api" ? "Catálogo conectado" : "Catálogo guardado · conexión no disponible"}`;
    if (result.source === "saved") {
      const retry = document.createElement("button");
      retry.className = "catalogue-retry";
      retry.textContent = "Reintentar conexión";
      retry.addEventListener("click", () => loadFilms(true));
      catalogueStatus.append(" · ", retry);
    }
    loadingLayer.hidden = true;
    loadingLayer.setAttribute("aria-hidden", "true");
    updateEdgePadding();
    updateTargetX();
    apply3DEffect();
    if (!motionStarted) { motionStarted = true; tick(); }
    const params = new URLSearchParams(location.search);
    const id = params.get("pelicula");
    let index = id ? WORKS.findIndex(film => film.id === id) : -1;
    if (!id && params.has("obra") && /^\d+$/.test(params.get("obra"))) index = Number(params.get("obra"));
    if (index >= 0 && index < WORKS.length) requestAnimationFrame(() => scrollToFilm(index, { open: true }));
    else if (id) catalogueStatus.textContent = "Esa película no está en esta sala. Puedes explorar las que aparecen aquí.";
  } catch (error) {
    catalogueStatus.textContent = "El catálogo no está disponible.";
    document.getElementById("loadingTitle").textContent = WORKS.length ? error.message : "No se han podido cargar las películas.";
    document.getElementById("loadingSub").textContent = "Comprueba tu conexión y vuelve a intentarlo.";
    loadingLayer.querySelector(".spinner").hidden = true;
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "btn retry-catalogue";
    retry.textContent = "Reintentar";
    retry.addEventListener("click", () => loadFilms(true));
    loadingLayer.querySelector(".loadingCard").append(retry);
  }
}


window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onResize);
sticky.addEventListener("pointerdown", onPointerDown);
sticky.addEventListener("pointermove", onPointerMove);
sticky.addEventListener("pointerup", onPointerUp);
sticky.addEventListener("pointercancel", onPointerUp);
window.addEventListener("pointerup", onPointerUp);
sticky.addEventListener("click", onStickyClickCapture, true);
sticky.addEventListener("keydown", event => {
  if (modalOverlay.classList.contains("isOpen")) return;
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
  event.preventDefault();
  const cards = [...track.children];
  const current = cards.reduce((best, card, index) => Math.abs(card.getBoundingClientRect().left + card.getBoundingClientRect().width / 2 - innerWidth / 2) < best.distance ? { index, distance: Math.abs(card.getBoundingClientRect().left + card.getBoundingClientRect().width / 2 - innerWidth / 2) } : best, { index: 0, distance: Infinity }).index;
  const next = clamp(current + (event.key === "ArrowRight" ? 1 : -1), 0, cards.length - 1);
  scrollToFilm(next);
  cards[next]?.focus({ preventScroll: true });
});

document.getElementById("modalClose").addEventListener("click", closeModal);
document.getElementById("mCloseBtn").addEventListener("click", closeModal);
modalOverlay.addEventListener("click", event => { if (event.target === modalOverlay) closeModal(); });
document.addEventListener("keydown", event => {
  if (!modalOverlay.classList.contains("isOpen")) return;
  if (event.key === "Escape") { event.preventDefault(); closeModal(); }
  if (event.key === "Tab") {
    const focusable = [...modalOverlay.querySelectorAll("button, a[href]")].filter(element => !element.disabled);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});

document.getElementById("btnContinue").addEventListener("click", () => {
  const rooms = window.FotoConfig.rooms;
  const next = rooms[rooms.indexOf(room) + 1];
  location.href = next ? next.file : "Salas.html";
});
if (room === window.FotoConfig.rooms.at(-1)) document.getElementById("btnContinue").textContent = "Terminar recorrido";
document.getElementById("btnExit").addEventListener("click", () => { location.href = "Salas.html"; });
loadFilms();
