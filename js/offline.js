/* Keeps the app on the device, and offers a new version when there is one. The saving itself is in sw.js. */
"use strict";
(() => {
  const { byId, show } = globalThis.Ui;
  const status = byId("offline");

  async function keepOffline() {
    const serviceWorker = navigator.serviceWorker;
    const isFirstVisit = !serviceWorker.controller;
    serviceWorker.addEventListener("controllerchange", () => {
      if (!isFirstVisit) show("update", true);
    });
    byId("updateNow").addEventListener("click", () => location.reload());

    try {
      const registration = await serviceWorker.register("sw.js", { updateViaCache: "none" });
      await serviceWorker.ready;
      status.textContent = "Works offline.";
      // Ask the device not to delete the saved copy when space runs low. In a browser tab this could show a question.
      if (matchMedia("(display-mode: standalone)").matches) navigator.storage?.persist?.().catch(() => {});
      // Look for a new version whenever the app comes back to the front. Without internet this does nothing.
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) registration.update().catch(() => {});
      });
    } catch {
      status.textContent = "Not saved for offline use yet. Open it once more with internet.";
    }
  }

  if (location.protocol === "file:") {
    status.textContent = "Opened from a file.";
  } else if (!navigator.serviceWorker) {
    status.textContent = "Test copy. It cannot work offline from this address.";
  } else {
    keepOffline();
  }
})();
