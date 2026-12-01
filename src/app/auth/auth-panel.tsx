"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";

type AccountRole = "end_user" | "vendor";
type AuthMode = "sign-in" | "sign-up";

function safeNextPath(value: string | null) {
  if (!value) return "/account";
  try {
    const destination = new URL(value, window.location.origin);
    return destination.origin === window.location.origin
      ? `${destination.pathname}${destination.search}${destination.hash}`
      : "/account";
  } catch {
    return "/account";
  }
}

export default function AuthPanel() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [role, setRole] = useState<AccountRole>("end_user");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const configured = hasSupabaseConfig();

  function beginGoogleSignIn() {
    setMessage("");
    startTransition(async () => {
      try {
        const supabase = createClient();
        const callback = new URL("/auth/callback", window.location.origin);
        callback.searchParams.set("next", safeNextPath(searchParams.get("next")));
        if (mode === "sign-up") callback.searchParams.set("role", role);

        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: callback.toString() },
        });
        if (error) setMessage(error.message);
      } catch {
        setMessage("Supabase sign in is not configured yet.");
      }
    });
  }

  function requestCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    startTransition(async () => {
      try {
        const supabase = createClient();
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: {
            shouldCreateUser: mode === "sign-up",
            ...(mode === "sign-up" ? { data: { requested_role: role } } : {}),
          },
        });

        if (error) {
          setMessage(error.message);
          return;
        }
        setCodeSent(true);
        setMessage(`Enter the verification code sent to ${email.trim()}.`);
      } catch {
        setMessage("Supabase sign in is not configured yet.");
      }
    });
  }

  function verifyCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    startTransition(async () => {
      try {
        const supabase = createClient();
        const { error } = await supabase.auth.verifyOtp({
          email: email.trim(),
          token: token.trim(),
          type: "email",
        });
        if (error) {
          setMessage(error.message);
          return;
        }
        router.replace(safeNextPath(searchParams.get("next")));
        router.refresh();
      } catch {
        setMessage("Supabase sign in is not configured yet.");
      }
    });
  }

  return (
    <section className="auth-card" aria-labelledby="auth-title">
      <p className="eyebrow">A good place to begin</p>
      <h1 id="auth-title">{mode === "sign-in" ? "Welcome back" : "Create your ShaadiHub account"}</h1>
      <p className="auth-intro">
        {mode === "sign-in"
          ? "Sign in to contact vendors and keep your plans together."
          : "Join as someone planning a celebration or as a wedding vendor."}
      </p>

      <div className="auth-mode" role="group" aria-label="Account action">
        <button type="button" aria-pressed={mode === "sign-in"} onClick={() => { setMode("sign-in"); setCodeSent(false); setMessage(""); }}>
          Sign in
        </button>
        <button type="button" aria-pressed={mode === "sign-up"} onClick={() => { setMode("sign-up"); setCodeSent(false); setMessage(""); }}>
          Create account
        </button>
      </div>

      {mode === "sign-up" && (
        <label className="auth-label">
          I’m joining as
          <select value={role} onChange={(event) => setRole(event.target.value as AccountRole)}>
            <option value="end_user">Someone planning a celebration</option>
            <option value="vendor">A wedding vendor</option>
          </select>
        </label>
      )}

      <button className="button button-outline button-block google-button" type="button" onClick={beginGoogleSignIn} disabled={!configured || isPending}>
        <span aria-hidden="true">G</span> Continue with Google
      </button>

      <div className="auth-divider"><span>or use an email code</span></div>

      {!codeSent ? (
        <form className="auth-form" onSubmit={requestCode}>
          <label className="auth-label">
            Email address
            <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
          </label>
          <button className="button button-primary button-block" type="submit" disabled={!configured || isPending}>
            {isPending ? "Sending code…" : "Send email code"}
          </button>
        </form>
      ) : (
        <form className="auth-form" onSubmit={verifyCode}>
          <label className="auth-label">
            Verification code
            <input inputMode="numeric" autoComplete="one-time-code" required minLength={6} maxLength={8} value={token} onChange={(event) => setToken(event.target.value)} placeholder="Enter the code from your email" />
          </label>
          <button className="button button-primary button-block" type="submit" disabled={isPending}>
            {isPending ? "Verifying…" : "Verify and continue"}
          </button>
          <button className="auth-text-button" type="button" onClick={() => { setCodeSent(false); setToken(""); setMessage(""); }}>
            Use a different email
          </button>
        </form>
      )}

      {message && <p className="auth-message" role="status">{message}</p>}
      {!configured && (
        <p className="auth-setup-note">Authentication setup is pending. Add your Supabase project URL and publishable key to enable sign in.</p>
      )}
      <p className="auth-terms">Use Google sign in or enter the one-time code sent to your email inbox.</p>
    </section>
  );
}
