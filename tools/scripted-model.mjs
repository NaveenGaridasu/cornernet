// Point one browser context at the scripted test model (python3 tools/mock_llm.py <port>), as tools/e2e-mock.mjs
// --route-mock does. Only that browser is affected: nothing built or deployed changes, and no key is used.
const SCRIPTED = "https://scripted-model.test/v1";
// onAnswer(request body, answer text), when given, is called for every chat request: tools/scripted-model-fixtures.mjs
// uses it to record what the Python model answers.
export async function routeScriptedModel(context, port = "8091", onAnswer = null) {
  await context.route("**/agent-manifest.json", async (route) => {
    const response = await route.fetch();
    const manifest = await response.json();
    manifest.llm_router = { base_url: SCRIPTED, publisher_funded: true, mock: false, byok_router: manifest.llm_router?.byok_router };
    await route.fulfill({ response, json: manifest });
  });
  await context.route(`${new URL(SCRIPTED).origin}/**`, async (route) => {
    const request = route.request();
    const answer = await fetch(`http://127.0.0.1:${port}${new URL(request.url()).pathname}`, { method: request.method(), headers: { "content-type": "application/json" }, body: request.postData() ?? undefined });
    const text = await answer.text();
    if (onAnswer && request.method() === "POST") onAnswer(JSON.parse(request.postData()), text);
    await route.fulfill({ status: answer.status, headers: { "content-type": answer.headers.get("content-type") || "text/event-stream", "access-control-allow-origin": "*" }, body: text });
  });
}
