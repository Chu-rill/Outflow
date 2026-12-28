import { useEffect, useRef, useState, type FormEvent } from "react";
import { CodeInput } from "../components/CodeInput";
import { PasswordInput } from "../components/PasswordInput";
import { useTask } from "../components/useTask";
import { api, type Settings } from "../lib/api";
import { AuthError, authClient, check } from "../lib/auth-client";
import {
  codeSchema,
  emailSchema,
  parse,
  passwordRules,
  resetSchema,
  signInSchema,
  signUpSchema,
} from "../lib/schemas";

/** The form, then the code steps: confirming a new email, or resetting a forgotten password. */
type Step = "form" | "verify" | "forgot" | "reset";
const RESEND_SECONDS = 30;

/**
 * Which code step is open, and for which email, kept for this tab only. Someone switching to their email app and back
 * (or reloading) returns to the code they were entering, not to an empty form. Never holds the password.
 */
const SAVED = "outflow.code-step";
type Saved = { step: Step; email: string; isNew: boolean };
const loadSaved = (): Saved | null => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SAVED) ?? "null") as Saved | null;
    return saved && ["verify", "reset"].includes(saved.step) && typeof saved.email === "string" ? saved : null;
  } catch {
    return null;
  }
};

type Props = { redirectError: string; startNew?: boolean; onBack?: () => void };

export function SignIn({ redirectError, startNew = false, onBack }: Props) {
  const [saved] = useState(loadSaved);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [isNew, setIsNew] = useState(saved?.isNew ?? startNew);
  const [form, setForm] = useState({
    name: "",
    email: saved?.email ?? "",
    password: "",
    inviteCode: "",
  });
  const [step, setStep] = useState<Step>(saved?.step ?? "form");
  const [invalid, setInvalid] = useState(false);
  const passwordField = useRef<HTMLInputElement>(null);
  const codeInput = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState("");
  const [wait, setWait] = useState(0);
  const { busy, error, run } = useTask();
  // The field is disabled while a code is checked, which drops focus. After a wrong one, put it back for the retry.
  useEffect(() => {
    if (invalid && !busy) codeInput.current?.focus();
  }, [invalid, busy]);
  // Counts down the pause before another code can be sent.
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);
  const go = (next: Step, message = "") => {
    setStep(next);
    setCode("");
    setInvalid(false);
    setNotice(message);
    if (next === "verify" || next === "reset")
      sessionStorage.setItem(SAVED, JSON.stringify({ step: next, email: form.email.trim(), isNew } satisfies Saved));
    else sessionStorage.removeItem(SAVED);
  };
  /** Runs a code check; a wrong or expired code empties the boxes for another try. */
  const tryCode = (action: () => Promise<void>) =>
    run(async () => {
      try {
        await action();
        sessionStorage.removeItem(SAVED);
      } catch (e) {
        if (e instanceof AuthError && ["INVALID_OTP", "OTP_EXPIRED", "TOO_MANY_ATTEMPTS"].includes(e.code ?? "")) {
          setCode("");
          setInvalid(true);
        }
        throw e;
      }
    });
  const set =
    (field: keyof typeof form) => (e: { target: { value: string } }) =>
      setForm({ ...form, [field]: e.target.value });
  useEffect(() => {
    run(async () => setSettings(await api.settings()));
  }, []);

  // The session hook in App notices a successful sign-in, including after a code is confirmed, and swaps the screen.
  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      if (isNew) {
        check(await authClient.signUp.email(parse(signUpSchema, form)));
        setWait(RESEND_SECONDS);
        go("verify", `We sent a 6-digit code to ${form.email.trim()}.`);
        return;
      }
      try {
        check(await authClient.signIn.email(parse(signInSchema, form)));
      } catch (e) {
        // The password was right but the email isn't confirmed yet. The server has just sent a code.
        if (!(e instanceof AuthError) || e.code !== "EMAIL_NOT_VERIFIED") throw e;
        setWait(RESEND_SECONDS);
        go("verify", `Confirm your email to finish signing in. We sent a 6-digit code to ${form.email.trim()}.`);
      }
    });
  };
  const email = form.email.trim();
  const verify = (otp = code) =>
    tryCode(async () => check(await authClient.emailOtp.verifyEmail({ email, otp: parse(codeSchema, otp) })));
  const resend = (type: "email-verification" | "forget-password") =>
    run(async () => {
      if (type === "forget-password") check(await authClient.emailOtp.requestPasswordReset({ email }));
      else check(await authClient.emailOtp.sendVerificationOtp({ email, type }));
      setCode("");
      setInvalid(false);
      setWait(RESEND_SECONDS);
      setNotice(`We sent a new code to ${email}.`);
    });
  const forgot = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      check(await authClient.emailOtp.requestPasswordReset({ email: parse(emailSchema, email) }));
      setForm({ ...form, password: "" });
      setWait(RESEND_SECONDS);
      // The same words whether or not the email has an account, so the form doesn't reveal who uses Outflow.
      go("reset", `If ${email} has an Outflow account, we sent it a 6-digit code.`);
    });
  };
  const reset = (e: FormEvent) => {
    e.preventDefault();
    tryCode(async () => {
      const values = parse(resetSchema, { email, otp: code, password: form.password });
      check(await authClient.emailOtp.resetPassword(values));
      check(await authClient.signIn.email({ email, password: values.password }));
    });
  };
  const rules = passwordRules(form.password, form.email);
  const checklist = (
    <ul className="rules" id="rules" aria-label="Password needs">
      {rules.map((rule) => (
        <li key={rule.text} className={rule.ok ? "ok" : undefined}>
          {rule.text}
          <span className="sr-only">{rule.ok ? ", done" : ", not yet"}</span>
        </li>
      ))}
    </ul>
  );
  const alert = (error || redirectError) && <p role="alert">{error || redirectError}</p>;
  const back = (
    <button type="button" className="link back" onClick={() => go("form")}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      {isNew ? "Back to create account" : "Back to sign in"}
    </button>
  );
  const codeField = (onComplete: (code: string) => void) => (
    <div className="field">
      <label htmlFor="code">6-digit code</label>
      <CodeInput
        ref={codeInput}
        id="code"
        value={code}
        onChange={(value) => {
          setCode(value);
          if (value) setInvalid(false);
        }}
        onComplete={onComplete}
        invalid={invalid}
        disabled={busy}
        autoFocus
      />
    </div>
  );
  const resendButton = (type: "email-verification" | "forget-password") => (
    <button type="button" className="link" disabled={busy || wait > 0} onClick={() => resend(type)}>
      {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
    </button>
  );

  if (step === "verify")
    return (
      <main className="login">
        <form onSubmit={(e) => { e.preventDefault(); verify(); }}>
          {back}
          <h1>Check your email</h1>
          <p className="hint" role="status">{notice || `Enter the 6-digit code we sent to ${email}.`}</p>
          {codeField(verify)}
          <p className="hint">The code works for 10 minutes. Check your spam folder if it hasn’t arrived.</p>
          {alert}
          <button className="btn" disabled={busy || code.length !== 6}>Confirm email</button>
          {resendButton("email-verification")}
        </form>
      </main>
    );

  if (step === "forgot")
    return (
      <main className="login">
        <form onSubmit={forgot}>
          {back}
          <h1>Reset your password</h1>
          <p className="hint">Enter your account’s email and we’ll send you a code.</p>
          <label>
            Email
            <input id="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} autoFocus />
          </label>
          {alert}
          <button className="btn" disabled={busy}>Send code</button>
        </form>
      </main>
    );

  if (step === "reset")
    return (
      <main className="login">
        <form onSubmit={reset}>
          {back}
          <h1>Choose a new password</h1>
          <p className="hint" role="status">{notice || `Enter the 6-digit code we sent to ${email}.`}</p>
          {codeField(() => passwordField.current?.focus())}
          <label>
            New password
            <PasswordInput
              ref={passwordField}
              id="password"
              autoComplete="new-password"
              value={form.password}
              onChange={set("password")}
              aria-describedby="rules"
            />
          </label>
          {checklist}
          <p className="hint">This signs you out on your other devices.</p>
          {alert}
          <button className="btn" disabled={busy}>Set password and sign in</button>
          {resendButton("forget-password")}
        </form>
      </main>
    );
  const google = () =>
    run(async () => {
      if (isNew && settings?.inviteRequired && !form.inviteCode.trim())
        throw new Error("Enter your invite code first.");
      check(
        await authClient.signIn.social({
          provider: "google",
          callbackURL: "/",
          errorCallbackURL: "/",
          additionalData: isNew
            ? { inviteCode: form.inviteCode.trim() }
            : undefined,
        }),
      );
    });

  return (
    <main className="login">
      <form onSubmit={submit}>
        {onBack && (
          <button type="button" className="link back" onClick={onBack}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
            About Outflow
          </button>
        )}
        <h1>{isNew ? "Create your account" : "Sign in to Outflow"}</h1>
        {isNew && settings?.inviteRequired && (
          <label>
            Invite code
            <input
              id="invite"
              autoComplete="off"
              value={form.inviteCode}
              onChange={set("inviteCode")}
            />
          </label>
        )}
        {settings?.google && (
          <>
            <button
              type="button"
              className="google"
              disabled={busy}
              onClick={google}
            >
              Continue with Google
            </button>
            <p className="or">or use your email</p>
          </>
        )}
        {isNew && (
          <label>
            Name
            <input
              id="name"
              autoComplete="name"
              value={form.name}
              onChange={set("name")}
            />
          </label>
        )}
        <label>
          Email
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={set("email")}
          />
        </label>
        <label>
          Password
          <PasswordInput
            id="password"
            autoComplete={isNew ? "new-password" : "current-password"}
            value={form.password}
            onChange={set("password")}
            aria-describedby={isNew ? "rules" : undefined}
          />
        </label>
        {isNew ? checklist : (
          <button type="button" className="link forgot" onClick={() => go("forgot")}>
            Forgot your password?
          </button>
        )}
        {alert}
        <button className="btn" disabled={busy}>
          {isNew ? "Create account" : "Sign in"}
        </button>
        <button type="button" className="link" onClick={() => setIsNew(!isNew)}>
          {isNew ? "I already have an account" : "Create account"}
        </button>
      </form>
    </main>
  );
}
