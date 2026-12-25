import { hasAuthenticatedRole } from "../_shared/sessionClaims.ts";

type AuthClient = {
  auth: {
    getUser: (token: string) => Promise<{
      data: { user: { id: string } | null };
      error: unknown;
    }>;
  };
  rpc: (
    name: "has_mobile_role",
    args: { actor_id: string; required_role: "consumer" },
  ) => PromiseLike<{ data: unknown; error: unknown }>;
};

type Coordinates = { latitude: number; longitude: number };
type AddressComponent = {
  long_name: string;
  short_name: string;
  types: string[];
};
type GeocodingResult = {
  address_components: AddressComponent[];
  formatted_address: string;
  geometry: { location: { lat: number; lng: number } };
};

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};

const respond = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers });

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const validCoordinate = (value: unknown, minimum: number, maximum: number) =>
  typeof value === "number" && Number.isFinite(value) && value >= minimum &&
  value <= maximum;

const validText = (value: unknown, minimum: number, maximum: number) =>
  typeof value === "string" && value.trim().length >= minimum &&
  value.length <= maximum;

const getAddress = (
  result: GeocodingResult,
  selectedLocation?: Coordinates,
) => {
  const components = result.address_components ?? [];
  const component = (...types: string[]) =>
    types.map((type) =>
      components.find((entry) => entry.types.includes(type))?.long_name
    ).find(Boolean) ?? "";
  const country = components.find((entry) => entry.types.includes("country"));

  if (country?.short_name !== "PH") return null;

  const city = component(
    "locality",
    "postal_town",
    "administrative_area_level_3",
  );
  const location = selectedLocation ?? {
    latitude: result.geometry?.location?.lat,
    longitude: result.geometry?.location?.lng,
  };

  if (
    !validCoordinate(location.latitude, -90, 90) ||
    !validCoordinate(location.longitude, -180, 180)
  ) return null;

  return {
    location,
    address: {
      street_address: [
        component("street_number"),
        component("route"),
        component("premise"),
      ].filter(Boolean).join(" "),
      barangay: component(
        "sublocality_level_1",
        "sublocality",
        "neighborhood",
      ),
      city: city || component("administrative_area_level_2"),
      province: city
        ? component(
          "administrative_area_level_2",
          "administrative_area_level_1",
        )
        : component("administrative_area_level_1"),
      postal_code: component("postal_code") || null,
    },
    formattedAddress: result.formatted_address,
  };
};

const unavailableMessage =
  "Location search is unavailable right now. Please try again later.";

const reverseWithLocationIq = async (
  location: Coordinates,
  apiKey: string | undefined,
  requestProvider: typeof fetch,
) => {
  if (!apiKey?.trim()) return null;

  const url = new URL("https://us1.locationiq.com/v1/reverse");
  url.searchParams.set("key", apiKey);
  url.searchParams.set("lat", String(location.latitude));
  url.searchParams.set("lon", String(location.longitude));
  url.searchParams.set("format", "json");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("accept-language", "en");

  const response = await requestProvider(url, {
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  const result = response?.ok ? await response.json().catch(() => null) : null;

  if (!result?.address || typeof result.display_name !== "string") return null;

  const address = result.address;

  if (address.country_code?.toLowerCase() !== "ph") {
    return respond(
      { error: "Choose a delivery address in the Philippines." },
      422,
    );
  }

  return {
    location,
    address: {
      street_address: [address.house_number, address.road].filter(Boolean).join(
        " ",
      ),
      barangay: address.suburb || address.village || address.neighbourhood ||
        address.hamlet || "",
      city: address.city || address.town || address.municipality || "",
      province: address.county || address.state || "",
      postal_code: address.postcode || null,
    },
    formattedAddress: result.display_name,
  };
};

const geocodingFallback = async (
  input: Record<string, unknown>,
  googleKey: string,
  locationIqKey: string | undefined,
  requestProvider: typeof fetch,
) => {
  if (input.action === "reverse") {
    const result = await reverseWithLocationIq(
      {
        latitude: input.latitude as number,
        longitude: input.longitude as number,
      },
      locationIqKey,
      requestProvider,
    );

    return result instanceof Response
      ? result
      : result
      ? respond(result)
      : respond({ error: unavailableMessage }, 503);
  }

  const url = new URL(
    `https://places.googleapis.com/v1/places/${
      encodeURIComponent(input.placeId as string)
    }`,
  );
  const response = await requestProvider(url, {
    headers: {
      "X-Goog-Api-Key": googleKey,
      "X-Goog-FieldMask": "location,addressComponents,formattedAddress",
    },
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  const result = response?.ok ? await response.json().catch(() => null) : null;

  if (!result?.location || !Array.isArray(result.addressComponents)) {
    return respond({ error: unavailableMessage }, 503);
  }

  const normalized = getAddress({
    address_components: result.addressComponents.map((component: {
      longText: string;
      shortText: string;
      types: string[];
    }) => ({
      long_name: component.longText,
      short_name: component.shortText,
      types: component.types,
    })),
    formatted_address: result.formattedAddress,
    geometry: {
      location: {
        lat: result.location.latitude,
        lng: result.location.longitude,
      },
    },
  });

  if (!normalized) {
    const country = result.addressComponents.find((
      component: { types: string[] },
    ) => component.types.includes("country"));
    return respond({
      error: country && country.shortText !== "PH"
        ? "Choose a delivery address in the Philippines."
        : unavailableMessage,
    }, country && country.shortText !== "PH" ? 422 : 503);
  }

  if (
    !normalized.address.street_address || !normalized.address.barangay ||
    !normalized.address.city || !normalized.address.province
  ) {
    const fallback = await reverseWithLocationIq(
      normalized.location,
      locationIqKey,
      requestProvider,
    );
    if (fallback && !(fallback instanceof Response)) {
      return respond({
        ...normalized,
        address: {
          street_address: normalized.address.street_address ||
            fallback.address.street_address,
          barangay: normalized.address.barangay || fallback.address.barangay,
          city: normalized.address.city || fallback.address.city,
          province: normalized.address.province || fallback.address.province,
          postal_code: normalized.address.postal_code ||
            fallback.address.postal_code,
        },
      });
    }
  }

  return respond(normalized);
};

export const createAddressLocationHandler = (
  admin: AuthClient,
  apiKey: string | undefined,
  requestGoogle: typeof fetch = fetch,
  locationIqKey?: string,
) =>
async (request: Request) => {
  if (request.method === "OPTIONS") return respond({ ok: true });
  if (request.method !== "POST") {
    return respond({ error: "Method not allowed." }, 405);
  }

  try {
    const token = request.headers.get("authorization")
      ?.match(/^Bearer\s+(\S+)$/i)?.[1];

    if (!token || !hasAuthenticatedRole(token)) {
      return respond({ error: "Sign in to manage your addresses." }, 401);
    }

    const authentication = await admin.auth.getUser(token);

    if (authentication.error || !authentication.data.user) {
      return respond({ error: "Sign in to manage your addresses." }, 401);
    }

    const contentLength = Number(request.headers.get("content-length") ?? 0);

    if (contentLength > 8192) {
      return respond({ error: "Check your location and try again." }, 400);
    }

    const body = await request.text();

    if (body.length > 8192) {
      return respond({ error: "Check your location and try again." }, 400);
    }

    const input: unknown = (() => {
      try {
        return JSON.parse(body);
      } catch {
        return null;
      }
    })();

    if (!isObject(input)) {
      return respond({ error: "Check your location and try again." }, 400);
    }

    const access = await admin.rpc("has_mobile_role", {
      actor_id: authentication.data.user.id,
      required_role: "consumer",
    });

    if (access.error) throw access.error;
    if (access.data !== true) {
      return respond({ error: "Consumer access is required." }, 403);
    }

    const validAutocomplete = input.action === "autocomplete" &&
      validText(input.input, 2, 250) &&
      (input.sessionToken === undefined ||
        (typeof input.sessionToken === "string" &&
          /^[A-Za-z0-9_-]{1,36}$/.test(input.sessionToken)));
    const validResolve = input.action === "resolve" &&
      validText(input.placeId, 1, 256) &&
      /^[A-Za-z0-9_-]+$/.test(input.placeId as string);
    const validReverse = input.action === "reverse" &&
      validCoordinate(input.latitude, -90, 90) &&
      validCoordinate(input.longitude, -180, 180);

    if (!validAutocomplete && !validResolve && !validReverse) {
      return respond({ error: "Check your location and try again." }, 400);
    }

    if (!apiKey?.trim()) {
      return respond({ error: unavailableMessage }, 503);
    }

    if (validAutocomplete) {
      const response = await requestGoogle(
        "https://places.googleapis.com/v1/places:autocomplete",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": apiKey,
            "X-Goog-FieldMask":
              "suggestions.placePrediction.placeId,suggestions.placePrediction.text.text",
          },
          body: JSON.stringify({
            input: (input.input as string).trim(),
            includedRegionCodes: ["ph"],
            regionCode: "PH",
            languageCode: "en",
            ...(input.sessionToken ? { sessionToken: input.sessionToken } : {}),
          }),
          signal: AbortSignal.timeout(10000),
        },
      );

      if (!response.ok) return respond({ error: unavailableMessage }, 503);

      const data = await response.json();

      if (data.error) return respond({ error: unavailableMessage }, 503);

      const suggestions =
        (Array.isArray(data.suggestions) ? data.suggestions : []).flatMap(
          (suggestion: {
            placePrediction?: { placeId?: string; text?: { text?: string } };
          }) => {
            const prediction = suggestion.placePrediction;

            return prediction?.placeId && prediction.text?.text
              ? [{
                placeId: prediction.placeId,
                description: prediction.text.text,
              }]
              : [];
          },
        ).slice(0, 5);

      return respond({ suggestions });
    }

    const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");

    url.searchParams.set("key", apiKey);
    url.searchParams.set("language", "en");
    url.searchParams.set("region", "ph");

    if (validResolve) {
      url.searchParams.set("place_id", input.placeId as string);
    } else {
      url.searchParams.set("latlng", `${input.latitude},${input.longitude}`);
    }

    const response = await requestGoogle(url, {
      signal: AbortSignal.timeout(10000),
    }).catch(() => null);
    const data = response?.ok ? await response.json().catch(() => null) : null;

    if (data?.status === "ZERO_RESULTS") {
      return respond({
        error: "An address could not be found here. Try another location.",
      }, 404);
    }
    if (data?.status !== "OK" || !Array.isArray(data.results)) {
      return geocodingFallback(input, apiKey, locationIqKey, requestGoogle);
    }

    const result = data.results
      .map((entry: GeocodingResult) =>
        getAddress(
          entry,
          validReverse
            ? {
              latitude: input.latitude as number,
              longitude: input.longitude as number,
            }
            : undefined,
        )
      ).find(Boolean);

    return result ? respond(result) : respond({
      error: "Choose a delivery address in the Philippines.",
    }, 422);
  } catch {
    return respond({ error: unavailableMessage }, 503);
  }
};
