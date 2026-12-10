import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  KeyRound,
  Lock,
  ShieldCheck,
  ShieldX,
} from "lucide-react";
import { cx } from "../lib/cx";
import { ApiError, auth } from "../lib/api";
import { ministry } from "../data/registry";
import { CoatOfArms } from "../components/CoatOfArms";
import Button from "../components/Button";
import { Field, TextInput } from "../components/Input";
import { Spinner } from "../components/States";
import { ThemeToggle } from "../components/ThemeToggle";

// Directory profiles for the preview. These mirror the accounts seeded by the
// API (backend/app/seed.py) and share one prototype password.
const PROFILES = [
  {
    key: "registry",
    label: "Registry",
    detail: "Full custody desk",
    email: "t.moyo@mict.gov.zw",
  },
  {
    key: "department",
    label: "Department",
    detail: "Secure inbox",
    email: "e.kanyemba@mict.gov.zw",
  },
  {
    key: "audit",
    label: "Audit",
    detail: "Read-only oversight",
    email: "r.nyandoro@mict.gov.zw",
  },
];

const PROFILE_PASSWORD = "demo123";

export default function Login({ onLogin }) {
  const [step, setStep] = useState("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [challenge, setChallenge] = useState(null);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [profileKey, setProfileKey] = useState(null);
  const [busy, setBusy] = useState(false);
  const otpRefs = useRef([]);

  const handleCredentials = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await auth.signIn(email.trim(), password);
      setChallenge(result);
      setOtp(["", "", "", "", "", ""]);
      setStep("verify");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Sign-in is unavailable right now. Try again in a moment.",
      );
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (step === "verify") otpRefs.current[0]?.focus();
  }, [step]);

  const handleVerify = async (event) => {
    event.preventDefault();
    if (!challenge) return;
    setBusy(true);
    setError("");
    try {
      const result = await auth.verify(challenge.challenge_id, otp.join(""));
      onLogin(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Verification failed. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const applyProfile = (account) => {
    setProfileKey(account.key);
    setEmail(account.email);
    setPassword(PROFILE_PASSWORD);
    setError("");
  };

  const handleOtpChange = (index, value) => {
    const digits = value.replace(/\D/g, "");
    if (!digits) {
      setOtp((prev) => prev.map((digit, i) => (i === index ? "" : digit)));
      return;
    }
    setOtp((prev) => {
      const next = [...prev];
      digits
        .slice(0, 6 - index)
        .split("")
        .forEach((digit, offset) => {
          next[index + offset] = digit;
        });
      return next;
    });
    otpRefs.current[Math.min(index + digits.length, 5)]?.focus();
  };

  const handleOtpKey = (index, event) => {
    if (event.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
    if (event.key === "ArrowLeft" && index > 0) otpRefs.current[index - 1]?.focus();
    if (event.key === "ArrowRight" && index < 5) otpRefs.current[index + 1]?.focus();
  };

return (
    <div className="grid min-h-screen bg-surface-sunken lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
      {/* Institutional panel */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-ink-950 px-12 py-9 lg:flex xl:px-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(115% 85% at 0% 0%, rgba(31,106,48,0.5) 0%, transparent 55%), radial-gradient(80% 60% at 100% 100%, rgba(191,151,28,0.18) 0%, transparent 60%)",
          }}
        />
        <div
          aria-hidden="true"
          className="texture-hatch pointer-events-none absolute inset-0 opacity-[0.05]"
        />

        <div className="relative flex items-center gap-3.5">
          <CoatOfArms size="xl" tone="ink" />
          <div className="leading-tight">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-gold-300">
              Government of Zimbabwe
            </p>
            <p className="text-[13.5px] font-semibold text-white">
              MICT&nbsp;EDMS · Registry of Record
            </p>
          </div>
        </div>

        <div className="relative max-w-lg">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold-300/90">
            {ministry.systemLongName}
          </p>
          <h1 className="mt-3 font-serif text-[38px] font-semibold leading-[1.06] text-white">
            Every dispatch,
            <br />
            receipt and return —
            <br />
            <span className="text-gold-300">on the record.</span>
          </h1>
          <p className="mt-5 max-w-md text-[13px] leading-relaxed text-white/55">
            A single ledger for the Ministry&rsquo;s paper and digital records.
            Registry clerks issue and receive folders; departments acknowledge each
            dispatch; auditors see the full chain of custody without touching the shelf.
          </p>

          <dl className="mt-8 grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-white/10 bg-white/10">
            {[
              ["18,452", "Folders indexed"],
              ["242", "In active custody"],
              ["48", "Shelves mapped"],
            ].map(([value, label]) => (
              <div key={label} className="bg-ink-950/70 px-3.5 py-3">
                <dt className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-white/40">
                  {label}
                </dt>
                <dd className="tabular mt-1 text-[20px] font-semibold text-white">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative flex items-center gap-2 text-[11px] text-white/30">
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} />
          <span>
            {ministry.address} · {ministry.phone}
          </span>
        </div>
      </section>

      {/* Sign-in panel */}
      <section className="relative flex flex-col justify-center border-l border-line px-5 py-8 sm:px-10 lg:px-12">
        <div className="absolute right-4 top-4 hidden lg:block">
          <ThemeToggle />
        </div>

        <div className="mx-auto w-full max-w-[368px]">
          <div className="mb-7 flex items-center justify-between gap-3 lg:hidden">
            <div className="flex items-center gap-2.5">
              <CoatOfArms size="md" />
              <div className="leading-tight">
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-forest-700">
                  Government of Zimbabwe
                </p>
                <p className="text-[13px] font-semibold text-fg">MICT EDMS</p>
              </div>
            </div>
            <ThemeToggle />
          </div>

          <div className="mb-6">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-forest-700">
              {step === "credentials" ? "Secure sign-in" : "Identity verification"}
            </p>
            <h2 className="mt-1 font-serif text-[24px] font-semibold leading-tight text-fg">
              {step === "credentials"
                ? "Sign in to the registry"
                : "Enter your verification code"}
            </h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-fg-muted">
              {step === "credentials"
                ? "Officers sign in with their official Ministry address. Access is recorded in the audit ledger."
                : `A six-digit code was issued to the authenticator registered to ${challenge?.email}.`}
            </p>
          </div>

          {error ? (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-control border border-danger-500/25 bg-danger-50 px-3 py-2.5 text-[12px] font-medium text-danger-700"
            >
              <ShieldX className="mt-px h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {step === "credentials" ? (
            <form onSubmit={handleCredentials} className="space-y-3.5">
              <Field label="Official email address" htmlFor="login-email" required>
                <TextInput
                  id="login-email"
                  type="email"
                  autoComplete="username"
                  placeholder="name@mict.gov.zw"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="h-9.5"
                  required
                />
              </Field>
              <Field label="Password" htmlFor="login-password" hint="Forgot password?" required>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-subtle"
                    strokeWidth={1.9}
                  />
                  <TextInput
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="h-9.5 pl-8"
                    required
                  />
                </div>
              </Field>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                className="mt-1"
                disabled={busy}
                icon={busy ? Spinner : undefined}
                iconRight={busy ? undefined : ArrowRight}
              >
                {busy ? "Checking credentials" : "Continue"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              <div>
                <div className="mb-2 flex items-baseline justify-between gap-2">
                  <p className="text-[12px] font-semibold text-fg-muted">Six-digit code</p>
                  {challenge?.demo_code ? (
                    <button
                      type="button"
                      onClick={() => {
                        setOtp(challenge.demo_code.split(""));
                        otpRefs.current[5]?.focus();
                      }}
                      className="rounded-[6px] bg-gold-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-warn-700 ring-1 ring-inset ring-gold-500/30 transition hover:bg-gold-200"
                      title="Fill this prototype code"
                    >
                      One-time code · {challenge.demo_code}
                    </button>
                  ) : null}
                </div>
                <div className="flex gap-2" role="group" aria-label="Verification code">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      ref={(node) => {
                        otpRefs.current[index] = node;
                      }}
                      inputMode="numeric"
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      maxLength={6}
                      aria-label={`Digit ${index + 1}`}
                      value={digit}
                      onChange={(event) => handleOtpChange(index, event.target.value)}
                      onKeyDown={(event) => handleOtpKey(index, event)}
                      className={cx(
                        "tabular h-11 w-full min-w-0 flex-1 rounded-control border bg-surface text-center text-[17px] font-semibold text-fg transition focus:outline-none focus:ring-[3px]",
                        digit
                          ? "border-accent/60 focus:border-accent focus:ring-accent/20"
                          : "border-line-strong focus:border-accent focus:ring-accent/20",
                      )}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setStep("credentials");
                    setError("");
                  }}
                  aria-label="Back to sign-in"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  className="flex-1"
                  disabled={otp.join("").length !== 6 || busy}
                  icon={busy ? Spinner : KeyRound}
                >
                  {busy ? "Verifying" : "Verify and sign in"}
                </Button>
              </div>
            </form>
          )}

          <div className="mt-7 border-t border-line pt-4">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
              Prototype directory · pick an officer
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {PROFILES.map((account) => (
                <button
                  key={account.key}
                  type="button"
                  onClick={() => applyProfile(account)}
                  className={cx(
                    "rounded-control border px-2 py-1.5 text-left transition",
                    profileKey === account.key
                      ? "border-accent/50 bg-forest-50"
                      : "border-line-strong bg-surface hover:border-fg-subtle/50 hover:bg-surface-hover",
                  )}
                >
                  <span className="block text-[11.5px] font-semibold text-fg">{account.label}</span>
                  <span className="block text-[10px] leading-tight text-fg-subtle">
                    {account.detail}
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-2.5 text-[10px] leading-snug text-fg-subtle">
              The shared prototype password is pre-filled. Your one-time code appears on the
              next screen.
            </p>
          </div>
        </div>

        <p className="mx-auto mt-8 w-full max-w-[368px] text-center text-[10px] leading-relaxed text-fg-subtle">
          Authorised use only. All access to Ministry records is logged in accordance with
          the Public Archives and Records Management Act.
        </p>
      </section>
    </div>
  );
}
