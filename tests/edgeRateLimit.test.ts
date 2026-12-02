import assert from "node:assert/strict";
import test from "node:test";

test("Edge commits admission before dispatch and never dispatches on denial", async (t) => {
  const origin = "https://game.example";
  let handle: (request: Request) => Promise<Response>;
  const deno = {
    env: {
      get: (name: string) => ({
        SUPABASE_URL: "https://database.example",
        SUPABASE_SERVICE_ROLE_KEY: "test-service-key",
        ALLOWED_ORIGINS: origin,
      })[name],
    },
    serve: (handler: typeof handle) => { handle = handler; },
  };
  Object.defineProperty(globalThis, "Deno", { configurable: true, value: deno });
  t.after(() => { Reflect.deleteProperty(globalThis, "Deno"); });
  await import("../supabase/functions/guvenkent/index.ts");

  const scenarios = [
    { admission: true, status: 200, dispatched: true },
    { admission: true, status: 401, dispatched: true, actionError: true },
    { admission: false, status: 429, dispatched: false },
    { admission: null, status: 503, dispatched: false },
    { admission: { code: "54000" }, status: 429, dispatched: false, rpcStatus: 400 },
    { admission: { code: "XX000" }, status: 503, dispatched: false, rpcStatus: 500 },
  ];

  for (const scenario of scenarios) {
    await t.test(JSON.stringify(scenario), async (t) => {
      const calls: string[] = [];
      const originalFetch = globalThis.fetch;
      t.after(() => { globalThis.fetch = originalFetch; });
      globalThis.fetch = async (input, init) => {
        const rpc = String(input).split("/").at(-1)!;
        calls.push(rpc);
        const headers = new Headers(init?.headers);
        assert.equal(headers.get("Authorization"), "Bearer test-service-key");
        if (rpc === "gk_api_throttle") {
          assert.deepEqual(JSON.parse(String(init?.body)), { p_scope: "join" });
          return Response.json(scenario.admission, { status: scenario.rpcStatus ?? 200 });
        }
        assert.equal(rpc, "gk_class_preview");
        assert.match(JSON.parse(String(init?.body)).p_join_hash, /^[a-f0-9]{64}$/);
        return scenario.actionError
          ? Response.json({ code: "28000" }, { status: 400 })
          : Response.json({ label: "5-A" });
      };

      const response = await handle(new Request("https://edge.example", {
        method: "POST",
        headers: { Origin: origin, Authorization: "Bearer untrusted-client" },
        body: JSON.stringify({ action: "class_preview", joinToken: "a".repeat(64) }),
      }));
      assert.equal(response.status, scenario.status);
      assert.deepEqual(calls, scenario.dispatched
        ? ["gk_api_throttle", "gk_class_preview"]
        : ["gk_api_throttle"]);
    });
  }
});
