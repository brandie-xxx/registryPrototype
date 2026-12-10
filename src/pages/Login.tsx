import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Lock,
  ShieldCheck,
  ShieldX,
  UserRound,
} from "lucide-react";
import { cx } from "../lib/cx";
import { ApiError, accessRequests as accessRequestsApi, auth } from "../lib/api";
import type { Challenge, Session } from "../lib/types";
import { ministry } from "../data/registry";
import { CoatOfArms } from "../components/CoatOfArms";
import Button from "../components/Button";
import { Field, Select, TextInput } from "../components/Input";
import { Spinner } from "../components/States";
import ThemeToggle from "../components/ThemeToggle";
import MotionIcon from "../components/MotionIcon";

// Directory profiles for the preview. These mirror the accounts seeded by the
// API (backend/app/seed.py) and share one prototype password.
const PROFILES = [
  { key: "registry", label: "Registry", detail: "Full custody desk", email: "t.moyo@mict.gov.zw" },
  { key: "department", label: "Department", detail: "Secure inbox", email: "e.kanyemba@mict.gov.zw" },
  { key: "audit", label: "Audit", detail: "Read-only oversight", email: "r.nyandoro@mict.gov.zw" },
];

const PROFILE_PASSWORD = "demo123";

const DEPARTMENTS = [
  "Central Computing Services (Director)",
  "Cybersecurity Division",
  "Office of the Permanent Secretary",
  "Registry & Records Management",
  "Finance & Administration",
  "Human Resources",
];

interface LoginProps {
  onLogin: (session: Session) => void;
}

interface RequestForm {
  name: string;
  email: string;
  department: string;
  staffNumber: string;
  reason: string;
}

export default function Login({ onLogin }: LoginProps) {
  const [mode, setMode] = useState("signin"); // "signin" | "signup"
  const [step, setStep] = useState("credentials"); // credentials | verify | sent
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [profileKey, setProfileKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Sign-up (design only for now — no endpoint yet)
  const [request, setRequest] = useState<RequestForm>({
    name: "",
    email: "",
    department: DEPARTMENTS[0],
    staffNumber: "",
    reason: "",
  });

  const setRequestValue = (key: keyof RequestForm) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setRequest((prev) => ({ ...prev, [key]: event.target.value }));

  const handleCredentials = async (event: React.FormEvent<HTMLFormElement>) => {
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
        err instanceof ApiError ? err.message : "Sign-in is unavailable right now. Try again in a moment.",
      );
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (step === "verify") otpRefs.current[0]?.focus();
  }, [step]);

  const handleVerify = async (event: React.FormEvent<HTMLFormElement>) => {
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

  const applyProfile = (account: (typeof PROFILES)[number]) => {
    setProfileKey(account.key);
    setEmail(account.email);
    setPassword(PROFILE_PASSWORD);
    setError("");
  };

  const handleOtpChange = (index: number, value: string) => {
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
        .forEach((digit: string, offset: number) => {
          next[index + offset] = digit;
        });
      return next;
    });
    otpRefs.current[Math.min(index + digits.length, 5)]?.focus();
  };

  const handleOtpKey = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && !otp[index] && index > 0) otpRefs.current[index - 1]?.focus();
    if (event.key === "ArrowLeft" && index > 0) otpRefs.current[index - 1]?.focus();
    if (event.key === "ArrowRight" && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const switchMode = (next: "signin" | "signup") => {
    setMode(next);
    setStep("credentials");
    setError("");
    setChallenge(null);
  };

  const requestComplete = Boolean(
    request.name.trim() && request.email.trim() && request.staffNumber.trim(),
  );
  const [submitting, setSubmitting] = useState(false);
  const [reference, setReference] = useState<string | null>(null);

  const submitRequest = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!requestComplete || submitting) {
      if (!requestComplete) {
        setError("Add your name, official email and staff number so the registry can verify you.");
      }
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const created = await accessRequestsApi.submit({
        name: request.name.trim(),
        email: request.email.trim(),
        department: request.department,
        staff_number: request.staffNumber.trim(),
        reason: request.reason.trim(),
      });
      setReference(created.reference);
      setStep("sent");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "The request could not be sent. Try again in a moment.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-surface-sunken lg:grid-cols-[minmax(0,1fr)_minmax(0,540px)]">
      {/* Institutional panel — bg precedes the utility so it survives the
          display utility in Tailwind's cascade order. */}
      <section
        className="relative hidden flex-col justify-between overflow-hidden bg-ink-950 px-12 py-9 lg:flex xl:px-16"
        style={{ animation: "fadeIn 400ms ease-out both" }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(115% 85% at 0% 0%, rgba(31,106,48,0.5) 0%, transparent 55%), radial-gradient(80% 60% at 100% 100%, rgba(191,151,28,0.18) 0%, transparent 60%)",
          }}
        />
        <div aria-hidden="true" className="texture-hatch pointer-events-none absolute inset-0 opacity-[0.05]" />

        <div className="relative flex items-center gap-3.5 motion-safe:animate-[reveal_500ms_var(--ease-out-soft)_120ms_both]">
          <CoatOfArms size="xl" tone="ink" />
          <div className="leading-tight">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-gold-300">
              Government of Zimbabwe
            </p>
            <p className="text-[13.5px] font-semibold text-white">MICT&nbsp;EDMS · Registry of Record</p>
          </div>
        </div>

        <div className="relative max-w-lg">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold-300/90 motion-safe:animate-[reveal_500ms_var(--ease-out-soft)_180ms_both]">
            {ministry.systemLongName}
          </p>
          <h1 className="mt-3 font-serif text-[38px] font-semibold leading-[1.06] text-white motion-safe:animate-[reveal_560ms_var(--ease-out-soft)_240ms_both]">
            Every dispatch,
            <br />
            receipt and return —
            <br />
            <span className="text-gold-300">on the record.</span>
          </h1>
          <p className="mt-5 max-w-md text-[13px] leading-relaxed text-white/55 motion-safe:animate-[reveal_560ms_var(--ease-out-soft)_300ms_both]">
            A single ledger for the Ministry&rsquo;s paper and digital records. Registry clerks
            issue and receive folders; departments acknowledge each dispatch; auditors see the
            full chain of custody without touching the shelf.
          </p>

          <dl className="mt-8 grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-white/10 bg-white/10 motion-safe:animate-[reveal_560ms_var(--ease-out-soft)_360ms_both]">
            {[
              ["18,452", "Folders indexed"],
              ["242", "In active custody"],
              ["48", "Shelves mapped"],
            ].map(([value, label]) => (
              <div key={label} className="bg-ink-950/70 px-3.5 py-3">
                <dt className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-white/40">{label}</dt>
                <dd className="tabular mt-1 text-[20px] font-semibold text-white">{value}</dd>
              </div>
            ))}
          </dl>

          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[11.5px] text-white/50 motion-safe:animate-[reveal_560ms_var(--ease-out-soft)_420ms_both]">
            <li className="flex items-center gap-1.5">
              <MotionIcon name="scan" size={15} className="text-gold-300" /> Intake &amp; routing
            </li>
            <li className="flex items-center gap-1.5">
              <MotionIcon name="folder" size={15} className="text-gold-300" /> Custody desk
            </li>
            <li className="flex items-center gap-1.5">
              <MotionIcon name="mail" size={15} className="text-gold-300" /> Read receipts
            </li>
            <li className="flex items-center gap-1.5">
              <MotionIcon name="shield" size={15} className="text-gold-300" /> Audit trail
            </li>
          </ul>
        </div>

        <div className="relative flex items-center gap-2 text-[11px] text-white/30">
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} />
          <span>
            {ministry.address} · {ministry.phone}
          </span>
        </div>
      </section>

      {/* Sign-in / sign-up panel */}
      <section className="relative flex flex-col justify-center border-l border-line px-5 py-8 sm:px-10 lg:px-12">
        <div className="absolute right-4 top-4 hidden lg:block">
          <ThemeToggle />
        </div>

        <div className="mx-auto w-full max-w-[380px]">
          <div className="mb-6 flex items-center justify-between gap-3 lg:hidden">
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

          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Sign in or request access"
            className="mb-6 grid grid-cols-2 gap-1 rounded-control border border-line bg-surface-sunken p-1"
          >
            {[
              ["signin", "Sign in"],
              ["signup", "Request access"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={mode === key}
                onClick={() => switchMode(key as "signin" | "signup")}
                className={cx(
                  "h-8 rounded-[7px] text-[12.5px] font-semibold transition",
                  mode === key
                    ? "bg-surface text-fg shadow-card ring-1 ring-inset ring-line-strong"
                    : "text-fg-subtle hover:text-fg",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {error ? (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-control border border-danger-500/25 bg-danger-50 px-3 py-2.5 text-[12px] font-medium text-danger-700 motion-safe:animate-[shake_360ms_ease-out]"
            >
              <ShieldX className="mt-px h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {/* ---------------------------------------------------- sign in */}
          {mode === "signin" && step === "credentials" ? (
            <form onSubmit={handleCredentials} className="motion-safe:animate-[reveal_360ms_var(--ease-out-soft)_both] space-y-3.5">
              <header className="mb-4">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-forest-700">Secure sign-in</p>
                <h2 className="mt-1 font-serif text-[24px] font-semibold leading-tight text-fg">Sign in to the registry</h2>
                <p className="mt-1 text-[12.5px] leading-relaxed text-fg-muted">
                  Officers sign in with their official Ministry address. Access is recorded in the audit ledger.
                </p>
              </header>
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
                  <Lock className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-subtle" strokeWidth={1.9} />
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
              <Button type="submit" variant="primary" size="lg" fullWidth className="mt-1" disabled={busy} icon={busy ? Spinner : undefined} iconRight={busy ? undefined : ArrowRight}>
                {busy ? "Checking credentials" : "Continue"}
              </Button>
              <div className="border-t border-line pt-4">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">Prototype directory · pick an officer</p>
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
                      <span className="block text-[10px] leading-tight text-fg-subtle">{account.detail}</span>
                    </button>
                  ))}
                </div>
              </div>
            </form>
          ) : null}

          {/* ---------------------------------------------------- verify */}
          {mode === "signin" && step === "verify" ? (
            <form onSubmit={handleVerify} className="motion-safe:animate-[reveal_360ms_var(--ease-out-soft)_both] space-y-4">
              <header className="mb-2 flex items-start gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-forest-50 text-forest-700 ring-1 ring-inset ring-forest-600/20">
                  <MotionIcon name="shield" size={18} />
                </span>
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-forest-700">Identity verification</p>
                  <h2 className="mt-0.5 font-serif text-[22px] font-semibold leading-tight text-fg">Enter your code</h2>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-fg-muted">
                    A six-digit code was issued to the authenticator registered to {challenge?.email}.
                  </p>
                </div>
              </header>
              <div>
                <div className="mb-2 flex items-baseline justify-between gap-2">
                  <p className="text-[12px] font-semibold text-fg-muted">Six-digit code</p>
                  {challenge?.demo_code ? (
                    <button
                      type="button"
                      onClick={() => {
                        setOtp((challenge.demo_code ?? "").split(""));
                        otpRefs.current[5]?.focus();
                      }}
                      className="rounded-[6px] bg-gold-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-warn-700 ring-1 ring-inset ring-gold-500/30 transition hover:bg-gold-200"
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
                        digit ? "border-accent/60 focus:border-accent focus:ring-accent/20" : "border-line-strong focus:border-accent focus:ring-accent/20",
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
                <Button type="submit" variant="primary" className="flex-1" disabled={otp.join("").length !== 6 || busy} icon={busy ? Spinner : undefined}>
                  {busy ? "Verifying" : "Verify and sign in"}
                </Button>
              </div>
            </form>
          ) : null}

          {/* ---------------------------------------------------- sign up */}
          {mode === "signup" && step !== "sent" ? (
            <form onSubmit={submitRequest} className="motion-safe:animate-[reveal_360ms_var(--ease-out-soft)_both] space-y-3">
              <header className="mb-3 flex items-start gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-gold-100 text-warn-700 ring-1 ring-inset ring-gold-500/30">
                  <MotionIcon name="people" size={18} />
                </span>
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-forest-700">New officer</p>
                  <h2 className="mt-0.5 font-serif text-[22px] font-semibold leading-tight text-fg">Request registry access</h2>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-fg-muted">
                    Accounts are issued by the registry. Send your details and the Registrar will verify you.
                  </p>
                </div>
              </header>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Full name" htmlFor="req-name" required className="sm:col-span-2">
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-subtle" strokeWidth={1.9} />
                    <TextInput id="req-name" value={request.name} onChange={setRequestValue("name")} placeholder="e.g. Tatenda Moyo" className="pl-8" required />
                  </div>
                </Field>
                <Field label="Official email" htmlFor="req-email" required className="sm:col-span-2">
                  <TextInput id="req-email" type="email" value={request.email} onChange={setRequestValue("email")} placeholder="name@mict.gov.zw" required />
                </Field>
                <Field label="Department" htmlFor="req-dept">
                  <Select id="req-dept" value={request.department} onChange={setRequestValue("department")}>
                    {DEPARTMENTS.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Staff number" htmlFor="req-staff" required>
                  <TextInput id="req-staff" value={request.staffNumber} onChange={setRequestValue("staffNumber")} placeholder="e.g. 48120" className="tabular" required />
                </Field>
                <Field label="Why do you need access?" htmlFor="req-reason" className="sm:col-span-2">
                  <TextInput id="req-reason" value={request.reason} onChange={setRequestValue("reason")} placeholder="e.g. Departmental inbox and read receipts" />
                </Field>
              </div>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                className="mt-1"
                iconRight={submitting ? undefined : ArrowRight}
                icon={submitting ? Spinner : undefined}
                disabled={!requestComplete || submitting}
              >
                {submitting ? "Sending request" : "Send request"}
              </Button>
              <p className="text-[10.5px] leading-snug text-fg-subtle">
                Requests are reviewed within two working days. You will receive sign-in details by
                email once approved.
              </p>
            </form>
          ) : null}

          {mode === "signup" && step === "sent" ? (
            <div className="motion-safe:animate-[reveal_360ms_var(--ease-out-soft)_both] space-y-4 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-forest-50 text-forest-700 ring-1 ring-inset ring-forest-600/20">
                <MotionIcon name="check" size={24} />
              </span>
              <div>
                <h2 className="font-serif text-[22px] font-semibold leading-tight text-fg">Request sent</h2>
                <p className="mx-auto mt-1 max-w-[300px] text-[12.5px] leading-relaxed text-fg-muted">
                  Thank you, {request.name.split(" ")[0] || "officer"}. The registry will review your
                  request and contact {request.email} with sign-in details.
                </p>
                {reference ? (
                  <p className="mx-auto mt-3 inline-flex items-center gap-2 rounded-control bg-surface-hover px-3 py-1.5 text-[12px] text-fg-muted ring-1 ring-inset ring-line">
                    Your reference
                    <span className="tabular font-mono font-semibold text-fg">{reference}</span>
                  </p>
                ) : null}
              </div>
              <Button variant="secondary" fullWidth icon={ArrowLeft} onClick={() => switchMode("signin")}>
                Back to sign in
              </Button>
            </div>
          ) : null}

          <div className="mt-7 flex items-center justify-center gap-2 border-t border-line pt-4 text-[10px] text-fg-subtle">
            <BadgeCheck className="h-3.5 w-3.5" strokeWidth={1.9} />
            <span>Authorised use only · every access is logged</span>
          </div>
        </div>
      </section>
    </div>
  );
}
