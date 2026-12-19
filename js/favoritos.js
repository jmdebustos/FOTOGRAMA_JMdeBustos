(() => {
  "use strict";
  const key = "fotograma-favorites";
  const validIds = new Set(window.FotoConfig.rooms.flatMap(room => room.ids));
  const boundButtons = new WeakSet();
  let memory = [];
  let storageAvailable = true;
  function parse(value) {
    try { const ids = JSON.parse(value); return Array.isArray(ids) ? [...new Set(ids.filter(id => validIds.has(id)))] : []; }
    catch { return []; }
  }
  function list() {
    if (storageAvailable) {
      try { memory = parse(localStorage.getItem(key)); } catch { storageAvailable = false; }
    }
    return [...memory];
  }
  function has(id) { return list().includes(id); }
  function refresh() {
    const ids = list();
    document.querySelectorAll(".selection-count").forEach(count => { count.textContent = ids.length ? ` (${ids.length})` : ""; });
    document.querySelectorAll(".favorite-button[data-film-id]").forEach(button => updateButton(button, button.dataset.filmId));
  }
  function announce(message) {
    let status = document.getElementById("favoritesNotice");
    if (!status) {
      status = document.createElement("p"); status.id = "favoritesNotice"; status.className = "favorites-notice";
      status.setAttribute("role", "status"); document.body.append(status);
    }
    status.textContent = message;
    clearTimeout(announce.timer);
    announce.timer = setTimeout(() => { status.textContent = ""; }, 4000);
  }
  function toggle(id) {
    if (!validIds.has(id)) return;
    const ids = list();
    const saved = !ids.includes(id);
    memory = saved ? [id, ...ids] : ids.filter(item => item !== id);
    try { localStorage.setItem(key, JSON.stringify(memory)); } catch { storageAvailable = false; }
    refresh();
    announce(storageAvailable ? (saved ? "Película guardada en Mi selección." : "Película retirada de Mi selección.") : "El navegador no permite guardar la selección. El cambio se conserva en esta página.");
    window.dispatchEvent(new CustomEvent("fotograma:favorites-change"));
  }
  function updateButton(button, id) {
    button.dataset.filmId = id;
    const saved = has(id);
    button.setAttribute("aria-pressed", String(saved));
    button.setAttribute("aria-label", saved ? "Quitar de Mi selección" : "Guardar en Mi selección");
    button.classList.toggle("is-saved", saved);
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg><span></span>';
    button.querySelector("span").textContent = saved ? "Guardada" : "Guardar película";
    if (!boundButtons.has(button)) {
      boundButtons.add(button);
      button.addEventListener("click", () => toggle(button.dataset.filmId));
    }
  }
  window.addEventListener("storage", event => {
    if (event.key !== key && event.key !== null) return;
    refresh(); window.dispatchEvent(new CustomEvent("fotograma:favorites-change"));
  });
  window.FotoFavorites = { list, has, toggle, updateButton, refresh };
  refresh();
})();
