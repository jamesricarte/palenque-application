import { Search, X } from "lucide-react";

type ApplicationSearchProps = {
  value: string;
  suggestions: string[];
  suggestionsOpen: boolean;
  onChange: (value: string) => void;
  onSuggestionsOpen: (value: boolean) => void;
  onSearch: (value: string) => void;
};

export function ApplicationSearch({
  value,
  suggestions,
  suggestionsOpen,
  onChange,
  onSuggestionsOpen,
  onSearch,
}: ApplicationSearchProps) {
  return (
    <form
      role="search"
      className="relative w-full xl:w-72"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(value);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          onSuggestionsOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") onSuggestionsOpen(false);
      }}
    >
      <label htmlFor="application-search" className="sr-only">
        Search vendor applications
      </label>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-brand-strong"
      />
      <input
        type="text"
        id="application-search"
        autoComplete="off"
        maxLength={100}
        placeholder="Search applications"
        value={value}
        onFocus={() => onSuggestionsOpen(true)}
        onChange={(event) => {
          onChange(event.target.value);
          onSuggestionsOpen(true);
        }}
        className="field min-h-11 rounded-full bg-surface py-2 pr-11 pl-10 text-sm"
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onSearch("")}
          className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-border"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      )}
      {suggestionsOpen && suggestions.length > 0 && (
        <ul
          className="absolute z-10 mt-2 w-full rounded-lg border border-border bg-white p-1 shadow-md"
          aria-label="Search suggestions"
        >
          {suggestions.map((suggestion) => (
            <li key={suggestion}>
              <button
                type="button"
                onClick={() => onSearch(suggestion)}
                className="flex min-h-10 w-full items-center gap-2 rounded-md px-3 py-2 text-left hover:bg-surface"
              >
                <Search
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-muted"
                />
                <span className="break-all">{suggestion}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
