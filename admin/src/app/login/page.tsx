import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/ui/Brand";
import { Notice } from "@/components/ui/Notice";
import { Spinner } from "@/components/ui/Spinner";
import { CountryCodeSelect } from "@/features/login/components/CountryCodeSelect";
import { VerificationCodeField } from "@/features/login/components/VerificationCodeField";
import { useLogin } from "@/features/login/hooks/useLogin";
import { formatPhone } from "@/utils/formatPhone";
import marketPhoto from "@market-assets/authBackground.jpg";

export function LoginPage({ message }: { message?: string }) {
  const login = useLogin();

  return (
    <div className="min-h-dvh bg-white">
      <header className="border-b border-border">
        <div className="mx-auto flex h-18 max-w-7xl items-center px-5 sm:px-8">
          <Brand />
        </div>
      </header>

      <main className="mx-auto grid min-h-[calc(100dvh-4.5rem)] max-w-7xl md:grid-cols-[1fr_1fr] md:items-center md:gap-14 md:px-8 xl:gap-24">
        <div className="h-47 overflow-hidden bg-brand-tint md:h-[clamp(30rem,72vh,39rem)] md:rounded-lg">
          <img
            src={marketPhoto}
            alt=""
            className="h-full w-full object-cover object-center"
          />
        </div>

        <section
          className="mx-auto w-full max-w-xl px-6 py-8 sm:px-10 md:px-0 md:py-14 xl:pr-12"
          aria-labelledby="login-title"
        >
          {login.phone ? (
            <button
              type="button"
              onClick={login.editPhone}
              disabled={!!login.busy}
              className="mb-5 inline-flex min-h-9 items-center gap-2 rounded-lg font-medium text-brand-strong hover:underline"
            >
              <ArrowLeft aria-hidden="true" className="size-4" /> Change phone
              number
            </button>
          ) : (
            <span className="mb-5 grid size-11 place-items-center rounded-lg bg-brand-tint text-brand-strong">
              <ShieldCheck aria-hidden="true" className="size-5" />
            </span>
          )}

          <h1
            id="login-title"
            className="text-[26px] leading-tight font-bold tracking-tight"
          >
            {login.phone
              ? "Enter your verification code"
              : "Log in to Palenque Admin"}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted">
            {login.phone
              ? `We sent a six-digit code to ${formatPhone(login.phone)}.`
              : "Use your staff mobile number to review vendor applications."}
          </p>

          <form
            className="mt-7 grid gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              if (login.phone) login.verify();
              else login.start();
            }}
          >
            {login.phone ? (
              <VerificationCodeField
                value={login.code}
                onChange={login.setCode}
                disabled={!!login.busy}
              />
            ) : (
              <div className="grid gap-2">
                <label htmlFor="mobile-number" className="font-medium">
                  Mobile number
                </label>
                <div className="flex gap-2">
                  <CountryCodeSelect
                    countries={login.phoneCountries.countries}
                    country={login.phoneCountries.country}
                    working={login.phoneCountries.working}
                    disabled={!!login.busy}
                    onChange={login.phoneCountries.setCountryId}
                  />
                  <input
                    id="mobile-number"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    className="field min-h-14"
                    placeholder={
                      login.phoneCountries.country?.country_code === "PH"
                        ? "917 123 4567"
                        : undefined
                    }
                    value={login.phoneInput}
                    onChange={(event) =>
                      login.setPhoneInput(event.target.value)
                    }
                    disabled={!!login.busy}
                    required
                  />
                </div>
              </div>
            )}

            {!login.phone && login.phoneCountries.error && (
              <Notice>
                {login.phoneCountries.error}{" "}
                <button
                  type="button"
                  className="font-medium underline"
                  onClick={login.phoneCountries.retry}
                >
                  Try again
                </button>
              </Notice>
            )}
            {(login.error || message) && (
              <Notice>{login.error || message}</Notice>
            )}

            <button
              type="submit"
              disabled={
                !!login.busy ||
                (login.phone
                  ? login.code.length !== 6
                  : !login.phoneInput.trim() || !login.phoneCountries.country)
              }
              className="action action-primary min-h-14 text-base"
            >
              {login.busy === "sending" || login.busy === "verifying" ? (
                <>
                  <Spinner /> {login.phone ? "Verifying…" : "Sending code…"}
                </>
              ) : (
                <>
                  {login.phone ? "Verify and log in" : "Send verification code"}{" "}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </>
              )}
            </button>

            {login.phone && (
              <button
                type="button"
                disabled={!!login.busy || login.remaining > 0}
                onClick={login.resend}
                className="action action-text justify-self-center"
              >
                {login.busy === "resending"
                  ? "Sending code…"
                  : login.remaining
                    ? `Resend code in ${login.countdown}`
                    : "Resend code"}
              </button>
            )}
          </form>
        </section>
      </main>
    </div>
  );
}
