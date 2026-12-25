/* Starts the app. Every other script has set up its own page by now. */
"use strict";
(() => {
  const { byId, showPage } = globalThis.Ui;

  for (const button of document.querySelectorAll("[data-view]")) {
    button.addEventListener("click", () => showPage(button.dataset.view));
  }
  byId("version").textContent = `Version ${globalThis.APP_VERSION}.`;
  showPage(globalThis.HelpPage.needsInstalling ? "help" : "write");
})();
