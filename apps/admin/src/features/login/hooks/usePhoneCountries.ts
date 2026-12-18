import { useEffect, useState } from "react";
import { fetchCountryCallingCodes } from "@/services/authService";
import type { CountryCallingCode } from "@palenque/shared-types";

export function usePhoneCountries() {
  const [countries, setCountries] = useState<CountryCallingCode[]>([]);
  const [countryId, setCountryId] = useState<number>();
  const [working, setWorking] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    setWorking(true);
    setError("");

    void fetchCountryCallingCodes(request.signal)
      .then((options) => {
        if (request.signal.aborted) return;

        setCountries(options);
        if (!options.length) setError("No country codes are available.");
      })
      .catch(() => {
        if (!request.signal.aborted) setError("Couldn't load country codes.");
      })
      .finally(() => {
        if (!request.signal.aborted) setWorking(false);
      });

    return () => request.abort();
  }, [retryCount]);

  const country =
    countries.find((entry) => entry.id === countryId) ??
    countries.find((entry) => entry.country_code === "PH") ??
    countries[0];

  return {
    countries,
    country,
    setCountryId,
    working,
    error,
    retry: () => setRetryCount((count) => count + 1),
  };
}
