
(() => {
  "use strict";
  const menuBtn = document.getElementById("menuBtn");
  const nav = document.getElementById("nav");
  const searchBtn = document.getElementById("searchBtn");
  const search = document.getElementById("search");
  const searchInput = document.getElementById("searchInput");
  const catalogue = window.FotoCatalogue;
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
  let autocompleteInitialized = false;

  const $ = window.jQuery;
  $(menuBtn).on("click", function () {
    $(nav).toggleClass("is-open");
    $(this).attr("aria-expanded", String($(nav).hasClass("is-open")));
  });

  function closeSearch() {
    search.hidden = true;
    search.classList.remove("is-open");
    searchBtn.setAttribute("aria-expanded", "false");
    searchInput.value = "";
    if (autocompleteInitialized && window.jQuery?.ui) window.jQuery(searchInput).autocomplete("close");
  }

  const searchStatus = document.createElement("p");
  searchStatus.className = "search-status sr-only";
  searchStatus.setAttribute("role", "status");
  search?.append(searchStatus);

  async function resultsFor(term) {
    const { films } = await catalogue.getFilms();
    const query = catalogue.normalize(term.trim());
    return films.filter(film => catalogue.roomFor(film.id) && catalogue.normalize(
      `${catalogue.title(film)} ${film.title} ${film.original_title_romanised} ${film.director}`
    ).includes(query)).map(film => ({
      label: `${catalogue.title(film)} · ${film.director} · ${film.release_date}`,
      value: catalogue.title(film), url: catalogue.urlFor(film)
    }));
  }

  function initAutocomplete() {
    const $ = window.jQuery;
    if ($?.ui?.autocomplete) {
      $(searchInput).autocomplete({
        minLength: 1,
        delay: 120,
        source: async (request, response) => {
          searchStatus.textContent = "Buscando películas…";
          try {
            const results = await resultsFor(request.term);
            searchStatus.textContent = results.length ? `${results.length} películas encontradas.` : "No hay películas con esa búsqueda.";
            response(results.length ? results : [{ label: "No hay resultados. Prueba otro título o director.", value: "", empty: true }]);
          } catch {
            searchStatus.textContent = "No se ha podido cargar el catálogo. Vuelve a intentarlo.";
            response([{ label: searchStatus.textContent, value: "", empty: true }]);
          }
        },
        select: (event, ui) => {
          if (ui.item.empty) { event.preventDefault(); return false; }
          window.location.href = ui.item.url;
        },
        focus: (event, ui) => { if (ui.item.empty) event.preventDefault(); }
      });
    } else {
      
      const list = document.createElement("ul");
      list.className = "search-fallback";
      search.append(list);
      let requestId = 0;
      searchInput.addEventListener("input", async () => {
        const request = ++requestId;
        if (!searchInput.value.trim()) { list.replaceChildren(); return; }
        try {
          const results = await resultsFor(searchInput.value);
          if (request !== requestId) return;
          list.replaceChildren();
          for (const result of results) {
            const li = document.createElement("li");
            const a = document.createElement("a");
            a.href = result.url;
            a.textContent = result.label;
            li.append(a);
            list.append(li);
          }
          if (!results.length) list.textContent = "No hay resultados.";
        } catch { list.textContent = "No se pudo cargar el catálogo. Prueba otra vez."; }
      });
    }
    autocompleteInitialized = true;
  }

  $(searchBtn).on("click", () => {
    if (!search.hidden) { closeSearch(); return; }
    $(search).prop("hidden", false).addClass("is-open");
    searchBtn.setAttribute("aria-expanded", "true");
    if (!autocompleteInitialized) initAutocomplete();
    $(searchInput).trigger("focus");
  });

  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (search && !search.hidden) { closeSearch(); searchBtn.focus(); }
    nav?.classList.remove("is-open");
    menuBtn?.setAttribute("aria-expanded", "false");
  });

  document.querySelectorAll(".brand__logo").forEach(logo => { logo.alt = "FOTOGRAMA"; });
  const topbar = document.querySelector(".topbar");
  $(window).on("scroll", () => $(topbar).toggleClass("is-scrolled", window.scrollY > 20));

  if (window.AOS) window.AOS.init({ duration: 650, offset: 45, once: true });
})();
