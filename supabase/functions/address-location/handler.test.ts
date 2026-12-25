import { createAddressLocationHandler } from "./handler.ts";

const token = `header.${
  btoa(JSON.stringify({ role: "authenticated" }))
}.signature`;
const admin = {
  auth: {
    getUser: () =>
      Promise.resolve({
        data: { user: { id: "test-user" } },
        error: null,
      }),
  },
  rpc: () => Promise.resolve({ data: true, error: null }),
};

const reply = (body: unknown, options?: ResponseInit) =>
  Promise.resolve(Response.json(body, options));

const request = (body: unknown, authenticated = true) =>
  new Request("http://local/address-location", {
    method: "POST",
    headers: authenticated ? { authorization: `Bearer ${token}` } : {},
    body: JSON.stringify(body),
  });

const assert = (value: unknown, message: string) => {
  if (!value) throw new Error(message);
};

const result = {
  address_components: [
    { long_name: "42", short_name: "42", types: ["street_number"] },
    { long_name: "Rizal Street", short_name: "Rizal St", types: ["route"] },
    {
      long_name: "Centro",
      short_name: "Centro",
      types: ["sublocality_level_1"],
    },
    { long_name: "Daraga", short_name: "Daraga", types: ["locality"] },
    {
      long_name: "Albay",
      short_name: "Albay",
      types: ["administrative_area_level_2"],
    },
    { long_name: "Philippines", short_name: "PH", types: ["country"] },
    { long_name: "4501", short_name: "4501", types: ["postal_code"] },
  ],
  formatted_address: "42 Rizal Street, Centro, Daraga, Albay, Philippines",
  geometry: { location: { lat: 13.15, lng: 123.71 } },
};

Deno.test("address lookup requires verified authentication and a valid request", async () => {
  let calls = 0;
  const fetchGoogle: typeof fetch = () => {
    calls += 1;
    return Promise.resolve(Response.json({}));
  };
  const handler = createAddressLocationHandler(
    admin,
    "server-secret",
    fetchGoogle,
  );

  assert(
    (await handler(
      request({ action: "reverse", latitude: 13, longitude: 123 }, false),
    )).status === 401,
    "anonymous request accepted",
  );
  assert(
    (await handler(
      request({ action: "reverse", latitude: 91, longitude: 123 }),
    )).status === 400,
    "invalid coordinates accepted",
  );
  assert(
    (await handler(request({ action: "autocomplete", input: "x" }))).status ===
      400,
    "unbounded search accepted",
  );
  assert(
    (await handler(request({ action: "resolve", placeId: "../bad" })))
      .status === 400,
    "invalid place identifier accepted",
  );
  assert(calls === 0, "invalid requests reached Google");
});

Deno.test("address lookup checks the verified account's consumer access before calling providers", async () => {
  const denied = {
    ...admin,
    rpc: (name: string, args: { actor_id: string; required_role: string }) => {
      assert(name === "has_mobile_role", "unexpected access check");
      assert(args.actor_id === "test-user", "did not use the verified account");
      assert(
        args.required_role === "consumer",
        "did not require consumer access",
      );
      return Promise.resolve({ data: false, error: null });
    },
  };
  const handler = createAddressLocationHandler(denied, "server-secret", () => {
    throw new Error("Unauthorized request reached the location provider");
  });

  const response = await handler(
    request({ action: "autocomplete", input: "Daraga" }),
  );
  assert(
    response.status === 403,
    "account without consumer access was allowed",
  );
});

Deno.test("missing and rejected Google credentials return a safe error", async () => {
  const missing = createAddressLocationHandler(admin, undefined);
  const unavailable = await missing(
    request({ action: "autocomplete", input: "Daraga" }),
  );

  assert(unavailable.status === 503, "missing key should be unavailable");
  const handler = createAddressLocationHandler(
    admin,
    "private-secret",
    () =>
      reply({ error: { message: "key private-secret is rejected" } }, {
        status: 403,
      }),
  );
  const response = await handler(
    request({ action: "autocomplete", input: "Daraga" }),
  );

  assert(response.status === 503, "provider rejection should be unavailable");
  assert(
    !(await response.text()).includes("private-secret"),
    "provider error leaked",
  );
});

Deno.test("Places uses restricted fields and returns only place predictions", async () => {
  let sentBody: Record<string, unknown> = {};
  let sentHeaders = new Headers();
  const handler = createAddressLocationHandler(
    admin,
    "server-key",
    (url, options) => {
      assert(
        String(url) === "https://places.googleapis.com/v1/places:autocomplete",
        "wrong Places endpoint",
      );
      sentBody = JSON.parse(String((options as RequestInit | undefined)?.body));
      sentHeaders = new Headers((options as RequestInit | undefined)?.headers);
      return reply({
        suggestions: [
          {
            placePrediction: {
              placeId: "place_1",
              text: { text: "Daraga, Albay" },
            },
          },
          { queryPrediction: { text: { text: "unsupported query" } } },
        ],
      });
    },
  );
  const response = await handler(request({
    action: "autocomplete",
    input: " Daraga ",
    sessionToken: "session-1",
  }));
  const data = await response.json();

  assert(
    data.suggestions.length === 1 && data.suggestions[0].placeId === "place_1",
    "predictions not normalized",
  );
  assert(
    JSON.stringify(sentBody.includedRegionCodes) === '["ph"]',
    "country restriction missing",
  );
  assert(
    sentBody.input === "Daraga" && sentBody.sessionToken === "session-1",
    "input or session lost",
  );
  assert(
    sentHeaders.get("X-Goog-FieldMask")?.includes("placePrediction.placeId"),
    "field mask missing",
  );
});

Deno.test("selected predictions are geocoded and reverse lookup preserves exact pin", async () => {
  const urls: URL[] = [];
  const handler = createAddressLocationHandler(
    admin,
    "server-key",
    (url) => {
      urls.push(new URL(String(url)));
      return reply({ status: "OK", results: [result] });
    },
  );
  const resolved =
    await (await handler(request({ action: "resolve", placeId: "place_1" })))
      .json();

  assert(
    urls[0].searchParams.get("place_id") === "place_1",
    "place ID not geocoded",
  );
  assert(resolved.location.latitude === 13.15, "resolved coordinate missing");
  assert(
    resolved.address.street_address === "42 Rizal Street",
    "street not normalized",
  );
  assert(
    resolved.address.barangay === "Centro" &&
      resolved.address.city === "Daraga" &&
      resolved.address.province === "Albay",
    "locality fields not normalized",
  );

  const reversed = await (await handler(request({
    action: "reverse",
    latitude: 13.151,
    longitude: 123.712,
  }))).json();

  assert(
    urls[1].searchParams.get("latlng") === "13.151,123.712",
    "reverse coordinates missing",
  );
  assert(
    reversed.location.latitude === 13.151 &&
      reversed.location.longitude === 123.712,
    "selected pin moved to geocoded road",
  );
});

Deno.test("empty and foreign geocoding results remain actionable", async () => {
  const empty = createAddressLocationHandler(
    admin,
    "server-key",
    () => reply({ status: "ZERO_RESULTS", results: [] }),
  );

  assert(
    (await empty(request({ action: "resolve", placeId: "place_1" }))).status ===
      404,
    "empty result treated as address",
  );

  const foreign = createAddressLocationHandler(
    admin,
    "server-key",
    () =>
      reply({
        status: "OK",
        results: [{
          ...result,
          address_components: [{
            long_name: "Other country",
            short_name: "US",
            types: ["country"],
          }],
        }],
      }),
  );

  assert(
    (await foreign(
      request({ action: "reverse", latitude: 13, longitude: 123 }),
    )).status === 422,
    "foreign address accepted",
  );
});

Deno.test("Google denial falls back to Places Details and LocationIQ for missing address fields", async () => {
  const calls: string[] = [];
  const handler = createAddressLocationHandler(admin, "google-key", (url) => {
    const location = new URL(String(url));
    calls.push(location.hostname);

    if (location.hostname === "maps.googleapis.com") {
      return reply({ status: "REQUEST_DENIED" });
    }
    if (location.hostname === "places.googleapis.com") {
      return reply({
        formattedAddress: "Daraga, Albay, Philippines",
        location: { latitude: 13.15, longitude: 123.71 },
        addressComponents: [
          { longText: "Daraga", shortText: "Daraga", types: ["locality"] },
          {
            longText: "Albay",
            shortText: "Albay",
            types: ["administrative_area_level_2"],
          },
          { longText: "Philippines", shortText: "PH", types: ["country"] },
        ],
      });
    }

    assert(
      location.searchParams.get("key") === "locationiq-key",
      "wrong fallback key",
    );
    return reply({
      display_name: "Rizal Street, Centro, Daraga, Albay",
      address: {
        road: "Rizal Street",
        suburb: "Centro",
        town: "Daraga",
        state: "Albay",
        postcode: "4501",
        country_code: "ph",
      },
    });
  }, "locationiq-key");
  const response = await handler(
    request({ action: "resolve", placeId: "place_1" }),
  );
  const data = await response.json();

  assert(response.status === 200, "fallback failed");
  assert(
    data.address.street_address === "Rizal Street" &&
      data.address.barangay === "Centro",
    "fallback address not merged",
  );
  assert(
    data.location.latitude === 13.15 && data.address.province === "Albay",
    "Places values were lost",
  );
  assert(
    calls.join(",") ===
      "maps.googleapis.com,places.googleapis.com,us1.locationiq.com",
    "fallback sequence changed",
  );
});

Deno.test("reverse fallback retains the selected pin and protects provider errors", async () => {
  const handler = createAddressLocationHandler(admin, "google-key", (url) => {
    const location = new URL(String(url));

    return reply(
      location.hostname === "maps.googleapis.com"
        ? { status: "REQUEST_DENIED" }
        : {
          lat: "13.1",
          lon: "123.7",
          display_name: "Centro, Daraga, Albay",
          address: {
            village: "Centro",
            municipality: "Daraga",
            state: "Albay",
            country_code: "ph",
          },
        },
    );
  }, "locationiq-key");
  const response = await handler(
    request({ action: "reverse", latitude: 13.151, longitude: 123.712 }),
  );
  const data = await response.json();

  assert(
    data.location.latitude === 13.151 && data.location.longitude === 123.712,
    "fallback moved selected pin",
  );
  assert(
    data.address.city === "Daraga" && data.address.barangay === "Centro",
    "fallback locality not normalized",
  );

  const failed = createAddressLocationHandler(
    admin,
    "google-key",
    () => reply({ error: "secret-key" }, { status: 403 }),
    "locationiq-key",
  );
  const unavailable = await failed(
    request({ action: "reverse", latitude: 13.15, longitude: 123.71 }),
  );
  assert(
    unavailable.status === 503 &&
      !(await unavailable.text()).includes("secret-key"),
    "fallback provider error leaked",
  );
});
