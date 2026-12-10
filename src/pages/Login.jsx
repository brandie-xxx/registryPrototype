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
    <div className="flex min-h-screen flex-col bg-ink-950">
      <div className="grid flex-1 bg-paper lg:grid-cols-[1.05fr_minmax(0,0.95fr)]">
        {/* Institutional panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-ink-950 px-12 py-10 lg:flex xl:px-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(120% 90% at 0% 0%, rgba(31,106,48,0.42) 0%, transparent 55%), radial-gradient(90% 70% at 100% 100%, rgba(191,151,28,0.16) 0%, transparent 60%)",
            }}
          />
          <div
            aria-hidden="true"
            className="texture-hatch pointer-events-none absolute inset-0 opacity-[0.06]"
          />

          <div className="relative flex items-center gap-4">
            <CoatOfArms size={56} className="ring-2 ring-white/25" />
            <div className="leading-tight">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-300">
                Government of Zimbabwe
              </p>
              <p className="text-[14px] font-semibold text-white">
                MICT&nbsp;EDMS · Registry of Record
              </p>
            </div>
          </div>

          <div className="relative max-w-lg">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-300/90">
              {ministry.systemLongName}
            </p>
            <h1 className="mt-4 font-serif text-[42px] font-semibold leading-[1.08] text-white">
              Every dispatch,
              <br />
              receipt and return —
              <br />
              <span className="text-gold-300">on the record.</span>
            </h1>
            <p className="mt-6 max-w-md text-[14px] leading-relaxed text-white/60">
              A single ledger for the Ministry&rsquo;s paper and digital records.
              Registry clerks issue and receive folders; departments acknowledge
              each dispatch; auditors see the full chain of custody without
              touching the shelf.
            </p>

            <dl className="mt-10 grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-white/10 bg-white/10">
              {[
                ["18,452", "Folders indexed"],
                ["242", "In active custody"],
                ["48", "Shelves mapped"],
              ].map(([value, label]) => (
                <div key={label} className="bg-ink-950/70 px-4 py-3.5">
                  <dt className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/40">
                    {label}
                  </dt>
                  <dd className="tabular mt-1 text-[22px] font-semibold text-white">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative flex items-center gap-2.5 text-[11.5px] text-white/35">
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} />
            <span>
              {ministry.address} · {ministry.phone}
            </span>
          </div>
        </div>

        {/* Sign-in panel */}
        <div className="relative flex flex-col justify-center bg-paper px-5 py-10 sm:px-10 lg:border-l lg:border-black/30 lg:px-14">
          <div className="texture-paper pointer-events-none absolute inset-0 opacity-60" />

          <div className="relative mx-auto w-full max-w-[400px]">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <CoatOfArms size={44} className="ring-2 ring-white shadow-card" />
              <div className="leading-tight">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-forest-700">
                  Government of Zimbabwe
                </p>
                <p className="text-[14px] font-semibold text-ink-900">MICT EDMS</p>
              </div>
            </div>

            <div className="mb-7">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest-700">
                {step === "credentials" ? "Secure sign-in" : "Identity verification"}
              </p>
              <h2 className="mt-1.5 font-serif text-[27px] font-semibold leading-tight text-ink-900">
                {step === "credentials"
                  ? "Sign in to the registry"
                  : "Enter your verification code"}
              </h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500">
                {step === "credentials"
                  ? "Officers sign in with their official Ministry address. Access is recorded in the audit ledger."
                  : `A six-digit code was issued to the authenticator registered to ${challenge?.email}.`}
              </p>
            </div>

            {error ? (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-lg border border-danger-500/25 bg-danger-50 px-3.5 py-3 text-[12.5px] font-medium text-danger-700"
              >
                <ShieldX className="mt-px h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            {step === "credentials" ? (
              <form onSubmit={handleCredentials} className="space-y-4">
                <Field label="Official email address" htmlFor="login-email" required>
                  <TextInput
                    id="login-email"
                    type="email"
                    autoComplete="username"
                    placeholder="name@mict.gov.zw"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="h-10"
                    required
                  />
                </Field>
                <Field label="Password" htmlFor="login-password" hint="Forgot password?" required>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300"
                      strokeWidth={1.8}
                    />
                    <TextInput
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="h-10 pl-9"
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
              <form onSubmit={handleVerify} className="space-y-5">
                <div>
                  <div className="mb-2 flex items-baseline justify-between gap-2">
                    <p className="text-[12.5px] font-semibold text-ink-700">
                      Six-digit code
                    </p>
                    {challenge?.demo_code ? (
                      <button
                        type="button"
                        onClick={() => {
                          const digits = challenge.demo_code.split("");
                          setOtp(digits);
                          otpRefs.current[5]?.focus();
                        }}
                        className="rounded bg-gold-100 px-1.5 py-0.5 font-mono text-[11.5px] font-semibold tracking-wider text-warn-700 ring-1 ring-inset ring-gold-500/30 transition hover:bg-gold-200"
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
                          "tabular h-12 w-full min-w-0 flex-1 rounded-control border bg-white text-center text-[19px] font-semibold text-ink-900 shadow-[inset_0_1px_1px_rgba(27,36,48,0.04)] transition focus:outline-none focus:ring-[3px]",
                          digit
                            ? "border-forest-500/60 focus:border-forest-500 focus:ring-forest-500/15"
                            : "border-paper-line-strong hover:border-ink-300 focus:border-forest-500 focus:ring-forest-500/15",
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

            <div className="mt-8 border-t border-paper-line pt-5">
              <p className="mb-2.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-400">
                Prototype directory · pick an officer
              </p>
              <div className="grid grid-cols-3 gap-2">
                {PROFILES.map((account) => (
                  <button
                    key={account.key}
                    type="button"
                    onClick={() => applyProfile(account)}
                    className={cx(
                      "rounded-lg border px-2.5 py-2 text-left transition",
                      profileKey === account.key
                        ? "border-forest-500/50 bg-forest-50"
                        : "border-paper-line-strong bg-white hover:border-ink-300 hover:bg-paper-raised",
                    )}
                  >
                    <span className="block text-[12px] font-semibold text-ink-800">
                      {account.label}
                    </span>
                    <span className="block text-[10.5px] leading-tight text-ink-400">
                      {account.detail}
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[10.5px] leading-snug text-ink-400">
                The shared prototype password is pre-filled. Your one-time code
                appears on the next screen.
              </p>
            </div>
          </div>

          <p className="relative mx-auto mt-10 w-full max-w-[400px] text-center text-[10.5px] leading-relaxed text-ink-400">
            Authorised use only. All access to Ministry records is logged in
            accordance with the Public Archives and Records Management Act.
          </p>
        </div>
      </div>
    </div>
  );
}
