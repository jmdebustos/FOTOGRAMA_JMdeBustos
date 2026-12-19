
(() => {
  "use strict";
  const key = "fotograma-theme";
  const root = document.documentElement;

  function applyTheme(theme) {
    const dark = theme === "dark";
    root.dataset.theme = dark ? "dark" : "light";
    document.querySelectorAll(".theme-toggle").forEach(button => {
      const label = dark ? "Activar modo claro" : "Activar modo oscuro";
      button.setAttribute("aria-label", label);
      button.setAttribute("title", label);
      button.setAttribute("aria-pressed", String(dark));
      button.querySelector('[data-theme-icon="moon"]').toggleAttribute("hidden", dark);
      button.querySelector('[data-theme-icon="sun"]').toggleAttribute("hidden", !dark);
    });
  }

  let saved = "light";
  try { saved = localStorage.getItem(key) || "light"; } catch {  }
  applyTheme(saved);

  function mountToggle() {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "iconbtn theme-toggle";
    button.innerHTML = '<svg data-theme-icon="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/></svg><svg data-theme-icon="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>';
    const actions = document.querySelector(".topbar .actions");
    if (actions) actions.prepend(button);
    else {
      button.classList.add("theme-toggle--floating");
      document.body.append(button);
    }
    applyTheme(root.dataset.theme);
    button.addEventListener("click", () => {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(next);
      try { localStorage.setItem(key, next); } catch {  }
    });
  }

  document.addEventListener("DOMContentLoaded", mountToggle, { once: true });
  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null) applyTheme(event.newValue === "dark" ? "dark" : "light");
  });
})();
