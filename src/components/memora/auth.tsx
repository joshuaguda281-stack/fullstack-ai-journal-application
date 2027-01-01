"use client";

import { useState, type FormEvent } from "react";
import { Feather, LockKeyhole } from "lucide-react";
import { useMemora } from "./context";
import { Button, Card, Field, Input } from "./ui";

export function AccountGate() {
  const { user, authLoading } = useMemora();
  if (authLoading) {
    return <main className="account-gate"><div className="app-loading"><div className="loading-brand"><Feather size={28} /></div><p>Opening your quiet corner…</p></div></main>;
  }
  return user ? null : <AccountForm />;
}

function AccountForm() {
  const { authenticate } = useMemora();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [adminToken, setAdminToken] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (mode === "register" && password !== confirmPassword) {
      setError("Those passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await authenticate(mode, email, password, adminToken);
      setAdminToken("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not access your account.");
    } finally {
      setSubmitting(false);
    }
  }

  return <main className="account-gate">
    <Card className="account-card">
      <div className="account-brand"><span className="brand-mark"><Feather size={22} /></span><span><strong>Memora</strong><small>Your inner world, organized</small></span></div>
      <p className="eyebrow">{mode === "register" ? "A space of your own" : "Welcome back"}</p>
      <h1>{mode === "register" ? "Create your account" : "Sign in to Memora"}</h1>
      <p className="page-subtitle">Your journal, plans, and reading shelf stay private to your account.</p>
      <form className="account-form" onSubmit={submit}>
        <Field label="Email address"><Input type="email" autoComplete="email" required maxLength={320} value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
        <Field label="Password" hint={mode === "register" ? "At least 12 characters" : undefined}><Input type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} required minLength={mode === "register" ? 12 : undefined} maxLength={1024} value={password} onChange={(event) => setPassword(event.target.value)} /></Field>
        {mode === "register" && <Field label="Confirm password"><Input type="password" autoComplete="new-password" required minLength={12} maxLength={1024} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></Field>}
        {mode === "register" && <Field label="Administrator setup code (designated admin only)"><Input type="password" autoComplete="off" value={adminToken} onChange={(event) => setAdminToken(event.target.value)} /></Field>}
        {error && <p className="account-error" role="alert">{error}</p>}
        <Button type="submit" disabled={submitting}><LockKeyhole size={16} /> {submitting ? "Please wait…" : mode === "register" ? "Create private account" : "Sign in"}</Button>
      </form>
      <button className="account-switch" onClick={() => { setError(""); setMode(mode === "register" ? "login" : "register"); }}>
        {mode === "register" ? "Already have an account? Sign in" : "New to Memora? Create an account"}
      </button>
    </Card>
  </main>;
}
