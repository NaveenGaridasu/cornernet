// Makes the scripted test model's address answer in this browser, for a visitor with no AI key.
//
// The address is /scripted-model/v1 on this site (agent-manifest.json, llm_router.base_url). A service
// worker (scripted-model-sw.js) answers it with scripted-model.js. Where a browser has no service
// workers for this page (some private windows, a forced reload, some in-app browsers), this page
// answers the same address with the same script. Either way nothing is sent to any server.

/**
 * Starts the scripted test model and checks that its address answers.
 */
export class ScriptedModelClient {
  /** How long to wait for the service worker to take this page, in ms. */
  static WAIT = 4000;

  /**
   * Make the scripted model's address answer, then prove it with one request.
   *
   * :param siteBase: The folder this site is served from.
   * :param router: The address the chat's model calls go to.
   * :return: "worker" when the service worker answers, "page" when this page does.
   * :raises Error: When the chat calls another address, or neither way works.
   */
  static async ready(siteBase, router) {
    await import(new URL("scripted-model.js", siteBase).href);
    const Model = globalThis.CornerNetScriptedModel;
    if (String(router || "").replace(/\/$/, "") !== Model.BASE) {
      throw new Error(`the chat calls ${router}, not the scripted test model`);
    }
    try {
      if ("serviceWorker" in navigator) {
        await navigator.serviceWorker.register(new URL("scripted-model-sw.js", siteBase).href, { updateViaCache: "none" });
        await ScriptedModelClient.controlled();
        if (navigator.serviceWorker.controller && await ScriptedModelClient.answers(Model)) return "worker";
      }
    } catch (error) {
      console.warn("The scripted model's service worker did not start; this page answers instead.", error);
    }
    ScriptedModelClient.answerInPage(Model);
    if (await ScriptedModelClient.answers(Model)) return "page";
    throw new Error("the scripted test model's address does not answer");
  }

  /** Wait until a service worker controls this page, or WAIT has passed. */
  static controlled() {
    if (navigator.serviceWorker.controller) return Promise.resolve();
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, ScriptedModelClient.WAIT);
      navigator.serviceWorker.addEventListener("controllerchange", () => { clearTimeout(timer); resolve(); }, { once: true });
    });
  }

  /**
   * Ask the address which model it is.
   *
   * :param Model: The scripted model's class.
   * :return: True when the answer names the scripted test model.
   */
  static async answers(Model) {
    try {
      const response = await fetch(`${Model.BASE}/models`, { cache: "no-store" });
      const data = await response.json();
      return data?.data?.[0]?.id === Model.MODEL;
    } catch {
      return false;
    }
  }

  /**
   * Answer the scripted model's address from this page. Every other request goes on unchanged.
   *
   * :param Model: The scripted model's class.
   */
  static answerInPage(Model) {
    if (ScriptedModelClient.inPage) return;
    ScriptedModelClient.inPage = true;
    const send = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      let url = null;
      try { url = new URL(input instanceof Request ? input.url : String(input), document.baseURI); } catch { /* not an address: let fetch report it */ }
      if (!url || url.origin !== location.origin || !Model.owns(url.pathname)) return send(input, init);
      const method = init?.method || (input instanceof Request ? input.method : "GET");
      let bodyText = "";
      if (typeof init?.body === "string") bodyText = init.body;
      else if (input instanceof Request && method.toUpperCase() === "POST") bodyText = await input.clone().text();
      const answer = Model.handle(method, url.pathname, bodyText);
      return new Response(answer.body, { status: answer.status, headers: answer.headers });
    };
  }
}
