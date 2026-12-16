import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { trackPromise } from "react-promise-tracker";
import { Mail, HeartHandshake } from "lucide-react";
import authService from "../../services/authService";
import { getUser } from "../../services/userService";
import PendingButton from "./PendingButton";

/**
 * Restores the old app's missing-detail prompts:
 * - Add your email (derived from /users/one; API never returned needsEmail)
 * - Trusted contacts (was on the debts home list when nextOfKins !== true)
 */
export default function MissingDetailsBanners({ onOpenContacts }) {
  const [ready, setReady] = useState(false);
  const [showEmail, setShowEmail] = useState(false);
  const [showContacts, setShowContacts] = useState(false);
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await getUser();
        if (cancelled) return;
        const flags = authService.syncProfileFlags(data);
        setShowEmail(flags.needsEmail);
        setShowContacts(flags.needsTrustedContacts);
        setEmail(flags.email || "");
      } catch (_) {
        if (cancelled) return;
        // Fall back to whatever login already stored.
        setShowEmail(authService.needsEmail());
        setShowContacts(authService.needsTrustedContacts());
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready || (!showEmail && !showContacts)) return null;

  const saveEmail = async (e) => {
    e.preventDefault();
    if (saving) return;
    setError("");
    const value = (email || "").trim();
    if (!value || !value.includes("@")) {
      setError("Enter a valid email");
      return;
    }
    setSaving(true);
    try {
      await trackPromise(authService.patchUser({ email: value }));
      // PATCH responses may omit needsEmail/email — clear the flag locally.
      authService.saveCurrentUser({ email: value, needsEmail: false });
      toast.success("Email saved");
      setShowEmail(false);
      setSaving(false);
    } catch (ex) {
      setError((ex.response && ex.response.data) || "Could not save email");
      setSaving(false);
    }
  };

  const contactsAction = onOpenContacts ? (
    <PendingButton
      type="button"
      className="sanwo-btn sanwo-btn--primary"
      idleLabel="Set them up"
      onClick={onOpenContacts}
    />
  ) : (
    <Link to="/nextofkin" className="sanwo-btn sanwo-btn--primary">
      Set them up
    </Link>
  );

  return (
    <div className="missing-details">
      {showEmail && (
        <div className="missing-details__card">
          <div className="missing-details__icon" aria-hidden="true">
            <Mail size={18} />
          </div>
          <div className="missing-details__body">
            <strong>Add your email</strong>
            <p>So we can send debt reminders and help you recover your account.</p>
            <form onSubmit={saveEmail} className="missing-details__form">
              <input
                className="sanwo-input"
                type="email"
                placeholder="you@example.com"
                value={email}
                disabled={saving}
                onChange={(e) => setEmail(e.target.value)}
              />
              <PendingButton
                type="submit"
                className="sanwo-btn sanwo-btn--primary"
                pending={saving}
                idleLabel="Save email"
                pendingLabel="Saving…"
              />
            </form>
            {error && <div className="sanwo-error">{error}</div>}
          </div>
        </div>
      )}

      {showContacts && (
        <div className="missing-details__card">
          <div className="missing-details__icon" aria-hidden="true">
            <HeartHandshake size={18} />
          </div>
          <div className="missing-details__body">
            <strong>Add your trusted contacts</strong>
            <p>Add 3 people we can notify if you go inactive for 60 days.</p>
            <div className="missing-details__actions">{contactsAction}</div>
          </div>
        </div>
      )}
    </div>
  );
}
