import { ChevronDown } from "lucide-react";
import philippinesFlag from "@market-assets/philippineFlag.png";
import { supabaseConfig } from "@/config/supabase";
import type { CountryCallingCode } from "@palenque/shared-types";

type CountryCodeSelectProps = {
  countries: CountryCallingCode[];
  country?: CountryCallingCode;
  working: boolean;
  disabled: boolean;
  onChange: (id: number) => void;
};

export function CountryCodeSelect({
  countries,
  country,
  working,
  disabled,
  onChange,
}: CountryCodeSelectProps) {
  const path = country?.flag_path.split("/").map(encodeURIComponent).join("/");
  const flag =
    path && supabaseConfig
      ? `${supabaseConfig.url}/storage/v1/object/public/country-flags/${path}`
      : undefined;

  return (
    <div className="relative flex min-w-31 shrink-0 items-center">
      {flag && (
        <img
          key={flag}
          src={flag}
          alt=""
          className="pointer-events-none absolute z-1 left-3 w-5 rounded-xs"
          onError={(event) => {
            if (
              country?.country_code === "PH" &&
              !event.currentTarget.src.endsWith(philippinesFlag)
            ) {
              event.currentTarget.src = philippinesFlag;
            } else {
              event.currentTarget.hidden = true;
            }
          }}
        />
      )}
      <select
        aria-label="Country calling code"
        value={country?.id ?? ""}
        onChange={(event) => onChange(Number(event.target.value))}
        className={`field h-14 appearance-none pr-8 text-sm font-medium ${flag ? "pl-10" : "pl-3"}`}
        disabled={disabled || !countries.length}
      >
        {!countries.length && (
          <option value="">{working ? "Loading…" : "Code"}</option>
        )}
        {countries.map((entry) => (
          <option key={entry.id} value={entry.id}>
            {entry.country_code} {entry.calling_code}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 size-4 text-muted"
      />
    </div>
  );
}
