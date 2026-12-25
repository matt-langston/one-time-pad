/* Keeps a copy of the app on the device so it opens without internet. Messages and keys never pass through here.
   A new version is saved completely before it replaces the old one. */
"use strict";
importScripts("version.js");

const PREFIX = "one-time-pad-";
const CACHE = PREFIX + self.APP_VERSION;
const FILES = [
  "./",
  "index.html",
  "style.css",
  "version.js",
  "js/core.js",
  "js/stats.js",
  "js/ui.js",
  "js/write.js",
  "js/read.js",
  "js/help.js",
  "js/histogram.js",
  "js/science.js",
  "js/offline.js",
  "js/main.js",
  "manifest.webmanifest",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/qr.svg",
  "pdf/qr-code.pdf",
  "pdf/blank-sheets.pdf",
  "pdf/worked-example.pdf",
];

async function saveAllFiles() {
  const cache = await caches.open(CACHE);
  // "reload" skips the browser's own cache, which may still hold files from the version before.
  await cache.addAll(FILES.map((file) => new Request(file, { cache: "reload" })));
  await self.skipWaiting();
}

async function deleteOldVersions() {
  const names = await caches.keys();
  const old = names.filter((name) => name.startsWith(PREFIX) && name !== CACHE);
  await Promise.all(old.map((name) => caches.delete(name)));
  await self.clients.claim();
}

/* Only the app's own files are ever asked for, and only by name. Anything after a ? or # is dropped here. */
const ADDRESSES = new Set(FILES.map((file) => new URL(file, self.location).href));
async function answer(request) {
  const address = request.url.split(/[?#]/)[0];
  if (!ADDRESSES.has(address)) return new Response(null, { status: 404 });
  const cache = await caches.open(CACHE);
  return (await cache.match(address)) ?? fetch(address);
}

self.addEventListener("install", (event) => event.waitUntil(saveAllFiles()));
self.addEventListener("activate", (event) => event.waitUntil(deleteOldVersions()));
self.addEventListener("fetch", (event) => {
  if (event.request.method === "GET") event.respondWith(answer(event.request));
});
