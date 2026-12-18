import type { CountryCallingCode } from "@palenque/shared-types";

export function normalizePhone(value: string, country: CountryCallingCode) {
  const digits = value.replace(/\D/g, "");
  const prefix = country.calling_code.slice(1);

  if (country.country_code === "PH") {
    if (value.trim().startsWith("+") && !digits.startsWith(prefix)) return null;

    const local = digits.replace(/^(?:0063|63|0)(?=9)/, "");
    return /^9\d{9}$/.test(local) ? `+63${local}` : null;
  }

  const international = value.trim().startsWith("+")
    ? digits
    : digits.startsWith("00")
      ? digits.slice(2)
      : `${prefix}${digits}`;

  return international.startsWith(prefix) &&
    digits.length > prefix.length &&
    /^[1-9]\d{6,14}$/.test(international)
    ? `+${international}`
    : null;
}

export function formatPhone(value: string | null) {
  if (!value) return "Not provided";

  const digits = value.replace(/\D/g, "");
  const local = /^(?:63|0)(9\d{2})(\d{3})(\d{4})$/.exec(digits);

  if (local) return `+63 ${local[1]} ${local[2]} ${local[3]}`;

  return value;
}
