"use client";

import { useState } from "react";

const ROLES = ["HOTEL_APPROVER", "RECEIVING_CLERK", "FINANCE", "SUPPLIER", "CARRIER", "ADMIN"] as const;

export default function DevLogin() {
  const [key, setKey] = useState("");
  const [role, setRole] = useState<(typeof ROLES)[number]>("ADMIN");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/dev/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, role }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(body.error ?? "SIGN_IN_FAILED");
        return;
      }
      window.location.href = "/dashboard";
    } catch {
      setError("SIGN_IN_FAILED");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="hv-auth-form-panel" style={{ maxWidth: 460, margin: "8vh auto", padding: 24 }}>
      <h1>Local audit sign-in</h1>
      <p>Development only. Maps to an existing server-bound role identity.</p>
      <label htmlFor="dev-key">Audit key</label>
      <input id="dev-key" type="password" value={key} onChange={(event) => setKey(event.target.value)} />
      <fieldset>
        <legend>Role</legend>
        {ROLES.map((item) => (
          <label key={item} style={{ display: "block" }}>
            <input type="radio" name="role" value={item} checked={role === item} onChange={() => setRole(item)} />
            {item}
          </label>
        ))}
      </fieldset>
      {error ? <p role="alert">{error}</p> : null}
      <button type="button" disabled={busy || !key} onClick={() => void submit()}>Open workspace</button>
    </main>
  );
}
