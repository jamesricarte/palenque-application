import assert from "node:assert/strict";
import { createAdminVendorApplicationsHandler } from "./handler.ts";

const admin = {
  id: "admin-user",
  phone: "639171234567",
};
const detail = {
  id: 54,
  applicant_name: "Maria Santos",
  market_name: "Daraga Public Market",
  status: "approved",
};
const sessionToken = (role: string) =>
  `header.${btoa(JSON.stringify({ role })).replace(/=+$/, "")}.signature`;
const authenticatedToken = sessionToken("authenticated");
const pendingToken = sessionToken("palenque_phone_pending");

const createBackend = () => {
  const calls: { name: string; parameters: unknown }[] = [];
  const lookups: string[] = [];
  const state = {
    user: admin as {
      id: string;
      phone?: string;
      app_metadata?: Record<string, unknown>;
    },
    authorized: true as unknown,
    authorizationError: null as { code: string } | null,
    databaseData: true as unknown,
    databaseError: null as { code: string } | null,
  };
  const handler = createAdminVendorApplicationsHandler({
    auth: {
      getUser(token) {
        return Promise.resolve(
          token === authenticatedToken || token === pendingToken
            ? { data: { user: state.user }, error: null }
            : { data: { user: null }, error: { status: 401 } },
        );
      },
    },
    rpc(name, parameters) {
      calls.push({ name, parameters });
      return Promise.resolve({
        data: name === "admin_vendor_session"
          ? state.authorized
          : state.databaseData,
        error: name === "admin_vendor_session"
          ? state.authorizationError
          : state.databaseError,
      });
    },
    from(table) {
      lookups.push(table);
      return {
        select(columns) {
          lookups.push(columns);
          return {
            order(column) {
              lookups.push(column);
              return Promise.resolve({
                data: state.databaseData,
                error: state.databaseError,
              });
            },
          };
        },
      };
    },
  });

  return { handler, calls, state, lookups };
};

const request = (input: unknown, token: string | null = authenticatedToken) =>
  new Request("https://example.test/admin-vendor-applications", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify(input),
  });

Deno.test("allows browser preflight without a session and disables caching", async () => {
  const backend = createBackend();
  const response = await backend.handler(
    new Request("https://example.test", { method: "OPTIONS" }),
  );

  assert.equal(response.status, 204);
  assert.match(
    response.headers.get("Access-Control-Allow-Headers") ?? "",
    /apikey/,
  );
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(backend.calls, []);
});

Deno.test("rejects missing and unverified tokens before accessing the database", async () => {
  const backend = createBackend();

  for (const token of [null, "forged-token", pendingToken]) {
    const response = await backend.handler(
      request({ action: "approve", id: 54 }, token),
    );
    assert.equal(response.status, 401);
  }

  assert.deepEqual(backend.calls, []);
});

Deno.test("lets signed-out admins fetch only the public dial code catalog", async () => {
  const backend = createBackend();
  const countries = [{
    id: 1,
    country_code: "PH",
    calling_code: "+63",
    flag_path: "PH.png",
  }];
  backend.state.databaseData = countries;

  const response = await backend.handler(
    request({ action: "country-codes" }, null),
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { countries });
  assert.deepEqual(backend.calls, []);
  assert.deepEqual(backend.lookups, [
    "country_calling_codes",
    "id, country_code, calling_code, flag_path",
    "country_code",
  ]);
});

Deno.test("uses the assigned table role without requiring Auth metadata", async () => {
  const backend = createBackend();
  const response = await backend.handler(request({ action: "session" }));

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    admin: { id: admin.id, phone: admin.phone },
  });
  assert.deepEqual(backend.calls, [{
    name: "admin_vendor_session",
    parameters: { p_actor: admin.id },
  }]);
});

Deno.test("metadata cannot grant access and revoked roles block every protected action", async () => {
  const backend = createBackend();
  backend.state.user = { ...admin, app_metadata: { palenque_role: "admin" } };
  backend.state.authorized = false;

  for (
    const input of [
      { action: "session" },
      { action: "list" },
      { action: "detail", id: 54 },
      { action: "approve", id: 54 },
    ]
  ) {
    const response = await backend.handler(request(input));
    assert.equal(response.status, 403);
  }

  assert.equal(backend.calls.length, 4);
  assert.ok(
    backend.calls.every((call) => call.name === "admin_vendor_session"),
  );

  backend.state.authorized = true;
  assert.equal(
    (await backend.handler(request({ action: "session" }))).status,
    200,
  );
  backend.state.authorized = false;
  assert.equal(
    (await backend.handler(request({ action: "session" }))).status,
    403,
  );
});

Deno.test("authorization errors and unexpected authorization results fail closed", async () => {
  const backend = createBackend();

  for (const value of [null, undefined, "true", 1, {}, []]) {
    backend.state.authorized = value;
    assert.equal(
      (await backend.handler(request({ action: "approve", id: 54 }))).status,
      403,
    );
  }

  backend.state.authorizationError = { code: "08006" };
  assert.equal(
    (await backend.handler(request({ action: "approve", id: 54 }))).status,
    503,
  );
  assert.ok(
    backend.calls.every((call) => call.name === "admin_vendor_session"),
  );
});

Deno.test("normalizes list filters and sends the verified actor instead of supplied identity", async () => {
  const backend = createBackend();
  const listResponse = {
    applications: [],
    total: 0,
    suggestions: ["Daraga"],
    suggested_query: null,
  };
  backend.state.databaseData = listResponse;
  const response = await backend.handler(request({
    action: "list",
    status: "submitted",
    search: "  Dar  ",
    page: 3,
    suggestions: true,
    p_actor: "someone-else",
  }));

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), listResponse);
  assert.deepEqual(backend.calls, [{
    name: "admin_vendor_session",
    parameters: { p_actor: admin.id },
  }, {
    name: "admin_vendor_applications",
    parameters: {
      p_actor: admin.id,
      p_status: "submitted",
      p_search: "Dar",
      p_page: 3,
      p_suggestions: true,
    },
  }]);
});

Deno.test("rejects malformed review requests without changing applications", async () => {
  const backend = createBackend();

  for (
    const input of [
      null,
      { action: "deny" },
      { action: "approve", id: 1.5 },
      { action: "detail", id: "54" },
      { action: "list", status: "pending" },
      { action: "list", page: 0 },
      { action: "list", suggestions: "true" },
      { action: "list", search: "x".repeat(121) },
    ]
  ) {
    const response = await backend.handler(request(input));
    assert.equal(response.status, 400);
  }

  assert.deepEqual(backend.calls, []);
});

Deno.test("passes an approval to the database and maps conflicts, revocation, and missing records", async () => {
  const backend = createBackend();
  backend.state.databaseData = detail;
  const response = await backend.handler(
    request({ action: "approve", id: 54 }),
  );

  assert.deepEqual(await response.json(), detail);
  assert.deepEqual(backend.calls, [{
    name: "admin_vendor_session",
    parameters: { p_actor: admin.id },
  }, {
    name: "approve_vendor_application",
    parameters: { p_actor: admin.id, p_application_id: 54 },
  }]);

  const scenarios = [{ code: "23514", status: 409 }, {
    code: "42501",
    status: 403,
  }, { code: "P0002", status: 404 }];

  for (const scenario of scenarios) {
    backend.state.databaseError = { code: scenario.code };
    const failure = await backend.handler(
      request({ action: "approve", id: 54 }),
    );
    assert.equal(failure.status, scenario.status);
    assert.equal(typeof (await failure.json()).message, "string");
  }

  backend.state.databaseError = null;
  backend.state.databaseData = null;
  const missing = await backend.handler(request({ action: "detail", id: 54 }));

  assert.equal(missing.status, 404);
});
