const localDate = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  month: "short",
  day: "numeric",
  year: "numeric",
});

const localDateTime = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export function formatDate(value: string | null, includeTime = false) {
  if (!value) return "Not provided";

  const normalized = value.replace(" ", "T");
  const date = new Date(
    normalized.includes("T") &&
      !/(?:Z|[+-]\d{2}(?::?\d{2})?)$/i.test(normalized)
      ? `${normalized}Z`
      : normalized,
  );

  if (Number.isNaN(date.getTime())) return "Not provided";

  return (includeTime ? localDateTime : localDate).format(date);
}
