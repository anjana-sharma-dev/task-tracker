import { useState } from "react";
import { login, signup } from "./api";
import "./AuthForm.css";

export default function AuthForm({ onLoggedIn }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);

    try {
      const cleanEmail = email.trim().toLowerCase();
      if (mode === "signup") {
        await signup(name.trim(), cleanEmail, password);
      }
      await login(cleanEmail, password);
      await onLoggedIn();
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h2>{mode === "login" ? "Welcome back" : "Create account"}</h2>
        <p className="auth-sub">
          {mode === "login" ? "Login to Team Task Tracker" : "Sign up to get started"}
        </p>
        {error && <div className="auth-error">{error}</div>}
        {mode === "signup" && (
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
        )}
        <input
          required
          type="email"
          autoCapitalize="none"
          autoCorrect="off"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
        />
        <input
          required
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
        />
        <button type="submit" className="auth-primary" disabled={submitting}>
          {submitting
            ? mode === "login"
              ? "Logging in..."
              : "Creating account..."
            : mode === "login"
            ? "Login"
            : "Create account"}
        </button>
        <button
          type="button"
          className="auth-link"
          onClick={() => {
            setError("");
            setMode(mode === "login" ? "signup" : "login");
          }}
        >
          {mode === "login" ? "New here? Sign up" : "Have an account? Login"}
        </button>
      </form>
    </div>
  );
}
