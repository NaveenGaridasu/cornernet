// CornerNet's service worker. It does one thing: it answers requests to /scripted-model/v1 on this
// site with the scripted test model (scripted-model.js), inside the visitor's browser. That address is
// where the chat goes when a visitor has no AI key (agent-manifest.json, llm_router.base_url).
//
// It touches nothing else. Every other request, to this site or any other, goes to the network exactly
// as if this worker were not here. It stores nothing: no cache, no database, no cookies.
importScripts("./scripted-model.js");

const Model = self.CornerNetScriptedModel;

// A new version takes over at once, so a visitor never runs an older script than the page shows.
self.addEventListener("install", () => { self.skipWaiting(); });
self.addEventListener("activate", (event) => { event.waitUntil(self.clients.claim()); });

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  // Not ours: leave it alone. Without respondWith the browser handles the request itself.
  if (url.origin !== self.location.origin || !Model.owns(url.pathname)) return;
  event.respondWith(reply(event.request, url));
});

/**
 * Answer one request to the scripted model's address.
 *
 * :param request: The page's request.
 * :param url: Its address.
 * :return: The scripted model's answer as a Response.
 */
async function reply(request, url) {
  const bodyText = request.method === "POST" ? await request.text() : "";
  const answer = Model.handle(request.method, url.pathname, bodyText);
  return new Response(answer.body, { status: answer.status, headers: answer.headers });
}
