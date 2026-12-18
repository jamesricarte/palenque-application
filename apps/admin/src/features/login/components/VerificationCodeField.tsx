type VerificationCodeFieldProps = {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
};

const positions = Array.from({ length: 6 }, (_, index) => index);

export function VerificationCodeField({
  value,
  onChange,
  disabled,
}: VerificationCodeFieldProps) {
  return (
    <div className="grid gap-2">
      <label className="font-medium" htmlFor="verification-code">
        Verification code
      </label>
      <div className="relative grid grid-cols-6 gap-2 rounded-lg focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-brand-strong sm:gap-3">
        <input
          id="verification-code"
          className="absolute inset-0 size-full cursor-text opacity-0"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          autoFocus
        />
        {positions.map((position) => (
          <span
            key={position}
            aria-hidden="true"
            className="grid h-14 min-w-0 place-items-center rounded-lg border border-border bg-white text-xl font-semibold"
          >
            {value[position] ?? ""}
          </span>
        ))}
      </div>
    </div>
  );
}
