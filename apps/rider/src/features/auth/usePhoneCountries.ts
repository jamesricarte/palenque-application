import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/src/config/supabaseClient";

export type PhoneCountry = {
  id: number;
  countryCode: string;
  callingCode: string;
  flagUrl: string;
};

export function usePhoneCountries(enabled = true) {
  const [countries, setCountries] = useState<PhoneCountry[]>([]);
  const [selectedId, setCountryId] = useState<number>();
  const [isLoadingCountries, setIsLoadingCountries] = useState(true);
  const [countryError, setCountryError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const country =
    countries.find((entry) => entry.id === selectedId) ??
    countries.find((entry) => entry.countryCode === "PH") ??
    countries[0];

  const retryCountries = useCallback(() => {
    setCountryError("");
    setIsLoadingCountries(true);
    setAttempt((previous) => previous + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let current = true;

    const loadCountries = async () => {
      try {
        const { data, error } = await supabase
          .from("country_calling_codes")
          .select("id, country_code, calling_code, flag_path")
          .order("country_code");

        if (error) throw error;
        if (!current) return;

        const available = (data ?? []).map(
          (row: {
            id: number;
            country_code: string;
            calling_code: string;
            flag_path: string;
          }) => ({
            id: row.id,
            countryCode: row.country_code,
            callingCode: row.calling_code,
            flagUrl: supabase.storage
              .from("country-flags")
              .getPublicUrl(row.flag_path).data.publicUrl,
          }),
        );

        setCountries(available);
        if (!available.length)
          setCountryError("No country codes are available.");
      } catch {
        if (current) setCountryError("Couldn't load country codes. Try again.");
      } finally {
        if (current) setIsLoadingCountries(false);
      }
    };

    void loadCountries();

    return () => {
      current = false;
    };
  }, [attempt, enabled]);

  return {
    countries,
    country,
    setCountryId,
    isLoadingCountries,
    countryError,
    retryCountries,
  };
}
