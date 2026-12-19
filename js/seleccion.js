(() => {
  const grid = document.getElementById("selectionGrid");
  const state = document.getElementById("selectionState");
  const count = document.getElementById("selectionTotal");
  const catalogue = window.FotoCatalogue;
  let request = 0;
  async function render() {
    const current = ++request;
    const ids = window.FotoFavorites.list();
    count.textContent = `${ids.length} ${ids.length === 1 ? "película guardada" : "películas guardadas"}`;
    grid.replaceChildren(); state.hidden = false;
    if (!ids.length) {
      state.innerHTML = '<span class="empty-mark" aria-hidden="true">♡</span><h2>Tu próxima película empieza aquí.</h2><p>Abre una ficha y pulsa «Guardar película» para crear tu selección.</p><a class="btn" href="Salas.html">Explorar las salas →</a>';
      return;
    }
    state.textContent = "Cargando tu selección…";
    try {
      const { films } = await catalogue.getFilms();
      if (current !== request) return;
      const fragment = document.createDocumentFragment();
      for (const id of ids) {
        const film = films.find(item => item.id === id); if (!film) continue;
        const card = document.createElement("article"); card.className = "selection-card";
        const link = document.createElement("a"); link.className = "selection-film"; link.href = catalogue.urlFor(film);
        const image = document.createElement("img"); image.loading = "lazy"; catalogue.setImage(image, film);
        const room = document.createElement("p"); room.className = "selection-room"; room.textContent = catalogue.roomFor(id).label;
        const title = document.createElement("h2"); title.textContent = catalogue.title(film);
        const meta = document.createElement("p"); meta.className = "selection-meta"; meta.textContent = `${film.release_date} · ${film.director}`;
        link.append(image, room, title, meta);
        const button = document.createElement("button"); button.type = "button"; button.className = "btn favorite-button";
        window.FotoFavorites.updateButton(button, id);
        card.append(link, button); fragment.append(card);
      }
      grid.append(fragment); state.hidden = grid.children.length > 0;
      if (!grid.children.length) state.textContent = "No se han encontrado tus películas en el catálogo.";
    } catch {
      if (current !== request) return;
      state.innerHTML = '<p>No se ha podido cargar tu selección.</p><button class="btn" type="button">Reintentar</button>';
      state.querySelector("button").addEventListener("click", render);
    }
  }
  window.addEventListener("fotograma:favorites-change", () => {
    const fromGrid = grid.contains(document.activeElement);
    render().then(() => { if (fromGrid) (grid.querySelector("button") || state.querySelector("a"))?.focus({ preventScroll: true }); });
  });
  render();
})();
