import { useEffect, useState, type FormEvent } from "react";
import { PasswordInput } from "../components/PasswordInput";
import { useTask } from "../components/useTask";
import { api, type Settings } from "../lib/api";
import { authClient, check } from "../lib/auth-client";
import { parse, signInSchema, signUpSchema } from "../lib/schemas";

type Props = { redirectError: string; startNew?: boolean; onBack?: () => void };

export function SignIn({ redirectError, startNew = false, onBack }: Props) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [isNew, setIsNew] = useState(startNew);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    inviteCode: "",
  });
  const { busy, error, run } = useTask();
  const set =
    (field: keyof typeof form) => (e: { target: { value: string } }) =>
      setForm({ ...form, [field]: e.target.value });
  useEffect(() => {
    run(async () => setSettings(await api.settings()));
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    // The session hook in App notices a successful sign-in and swaps the screen.
    run(async () => {
      if (isNew)
        check(await authClient.signUp.email(parse(signUpSchema, form)));
      else check(await authClient.signIn.email(parse(signInSchema, form)));
    });
  };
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
          />
        </label>
        {isNew && <p className="hint">At least 12 characters.</p>}
        {(error || redirectError) && (
          <p role="alert">{error || redirectError}</p>
        )}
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
