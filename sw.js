// Deja la app guardada en el dispositivo para abrirla sin conexión. Guarda app.bin tal como viene: cifrado.
const CACHE = "torgue-1";
const BASICO = ["./", "app.bin", "icono.svg", "icono-192.png", "manifest.webmanifest"];
const LETRAS = ["https://fonts.googleapis.com", "https://fonts.gstatic.com"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASICO)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("torgue-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

async function pedirYGuardar(peticion) {
  const r = await fetch(peticion);
  if (r.ok || r.type === "opaque") await (await caches.open(CACHE)).put(peticion, r.clone());
  return r;
}

/** Primero la red, para tener siempre lo último. Si no contesta en 4 segundos, lo guardado. */
async function redPrimero(peticion) {
  const guardado = await caches.match(peticion);
  const red = pedirYGuardar(peticion);
  if (!guardado) return red;
  red.catch(() => {});
  const espera = new Promise((listo) => setTimeout(() => listo(guardado), 4000));
  return Promise.race([red, espera]).catch(() => guardado);
}

self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET") return;
  const { origin } = new URL(request.url);
  if (origin === self.location.origin) e.respondWith(redPrimero(request));
  else if (LETRAS.includes(origin)) e.respondWith(caches.match(request).then((r) => r ?? pedirYGuardar(request)));
});
