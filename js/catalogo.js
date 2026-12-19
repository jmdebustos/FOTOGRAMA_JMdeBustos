
(() => {
  "use strict";
  const BASE = "https://ghibliapi.vercel.app";
  let cataloguePromise;

  async function getJSON(url, timeout = 7000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error(`El catálogo ha respondido con ${response.status}.`);
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function isFilm(item) {
    return item && typeof item.id === "string" && typeof item.title === "string";
  }

  async function loadCatalogue() {
    try {
      const films = await getJSON(`${BASE}/films`);
      if (!Array.isArray(films) || !films.every(isFilm)) throw new Error("Respuesta de catálogo no válida.");
      return { films, source: "api" };
    } catch (error) {
      const films = await getJSON("media/films-snapshot.json");
      if (!Array.isArray(films) || !films.every(isFilm)) throw error;
      return { films, source: "saved" };
    }
  }

  function getFilms({ refresh = false } = {}) {
    if (!cataloguePromise || refresh) {
      cataloguePromise = loadCatalogue().catch(error => {
        cataloguePromise = undefined;
        throw error;
      });
    }
    return cataloguePromise;
  }

  async function getFilm(id) {
    const film = await getJSON(`${BASE}/films/${encodeURIComponent(id)}`);
    if (!isFilm(film)) throw new Error("No se ha encontrado esa película.");
    return film;
  }

  const title = film => window.FotoConfig.titles[film.id] || film.title;
  const roomFor = id => window.FotoConfig.rooms.find(room => room.ids.includes(id));
  const urlFor = film => `${roomFor(film.id)?.file || "Salas.html"}?pelicula=${encodeURIComponent(film.id)}`;
  const image = film => `media/films/${film.id}.jpg`;
  const normalize = value => String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  function setImage(element, film) {
    let remoteTried = false;
    element.onerror = () => {
      if (!remoteTried && film.movie_banner) {
        remoteTried = true;
        element.src = film.movie_banner;
      } else {
        element.onerror = null;
        element.src = "media/icono_fotograma.svg";
        element.classList.add("image-unavailable");
      }
    };
    element.alt = title(film);
    element.src = image(film);
  }

  window.FotoCatalogue = { BASE, getFilms, getFilm, title, roomFor, urlFor, image, setImage, normalize };
})();
