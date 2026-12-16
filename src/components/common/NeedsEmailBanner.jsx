import React, { useState } from "react";
import { toast } from "react-toastify";
import { trackPromise } from "react-promise-tracker";
import authService from "../../services/authService";

export default function NeedsEmailBanner() {
  const [open, setOpen] = useState(authService.needsEmail());
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const save = async (e) => {
    e.preventDefault();
    setError("");
    if (!email || !email.includes("@")) {
      setError("Enter a valid email");
      return;
    }
    setSaving(true);
    try {
      await trackPromise(authService.patchUser({ email }));
      toast.success("Email saved");
      setOpen(false);
    } catch (ex) {
      setError((ex.response && ex.response.data) || "Could not save email");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      style={{
        background: "var(--warning-soft)",
        border: "1px solid var(--warning)",
        borderRadius: "var(--radius-md)",
        padding: "0.85rem 1rem",
        marginBottom: "1rem",
      }}
    >
      <strong style={{ color: "var(--text-primary)" }}>Add your email</strong>
      <p style={{ margin: "0.35rem 0 0.75rem", color: "var(--text-secondary)", fontSize: "0.9rem" }}>
        So we can send debt reminders and help you recover your account.
      </p>
      <form onSubmit={save} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <input
          className="sanwo-input"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ flex: "1 1 180px" }}
        />
        <button type="submit" className="sanwo-btn sanwo-btn--primary" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </button>
      </form>
      {error && <div className="sanwo-error">{error}</div>}
    </div>
  );
}
