import React from "react";
import { Link } from "react-router-dom";
import Logo from "../layout/Logo";
import AppShell from "../layout/AppShell";
import authService from "../../services/authService";
import "../../styles/privacy.scss";

const CONTACT_EMAIL = "sanwomanager@gmail.com";

function PrivacyContent({ loggedIn }) {
  return (
    <article className="privacy-page__card sanwo-card">
      <div className="sanwo-eyebrow">Legal</div>
      <h1 className="sanwo-page-title">
        Privacy policy<span className="dot">.</span>
      </h1>
      <p className="sanwo-page-sub">
        How Sanwo handles your information. Last updated{" "}
        {new Date().toLocaleDateString("en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
        .
      </p>

      <section>
        <h2>What we store</h2>
        <ul>
          <li>Your name and email</li>
          <li>A hashed password (we never store your password in plain text)</li>
          <li>Your Google account id if you sign in with Google</li>
          <li>Debt records and repayments you create</li>
          <li>Emergency contact emails you add in Settings</li>
          <li>
            Optional debtor (party) emails you enter so we can send reminder
            previews or related notifications
          </li>
        </ul>
      </section>

      <section>
        <h2>Why we store it</h2>
        <p>
          We use this data to run your personal ledger — so you can track who
          owes whom — and to send due-date and inactivity reminder emails when
          those features apply.
        </p>
      </section>

      <section>
        <h2>Google sign-in</h2>
        <p>
          If you choose Continue with Google, we only use basic profile
          information (email and name) to create or sign in to your Sanwo
          account. We do not access your Google contacts, files, or other
          Google data.
        </p>
      </section>

      <section>
        <h2>Sharing</h2>
        <p>
          We do not sell your data. We do not share it with third parties for
          advertising. Data stays with Sanwo so we can provide the service
          (including email delivery for reminders you rely on).
        </p>
      </section>

      <section>
        <h2>Your choices</h2>
        <ul>
          <li>
            Delete every debt and repayment from{" "}
            <strong>Settings → Your data → Clear</strong> (type CLEAR to
            confirm).
          </li>
          <li>
            Request full account deletion by emailing us (see Contact below).
            You can also start account deletion from Settings → Danger zone.
          </li>
        </ul>
      </section>

      <section>
        <h2>Contact</h2>
        <p>
          Questions about privacy or account deletion:{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
      </section>

      <p className="privacy-page__back">
        {loggedIn ? (
          <Link to="/">Back to app</Link>
        ) : (
          <Link to="/login">Back to sign in</Link>
        )}
      </p>
    </article>
  );
}

export default function PrivacyPage() {
  const loggedIn = authService.isLoggedIn();

  if (loggedIn) {
    return (
      <AppShell>
        <div className="sanwo-page privacy-page privacy-page--in-app">
          <PrivacyContent loggedIn />
        </div>
      </AppShell>
    );
  }

  return (
    <div className="privacy-page">
      <header className="privacy-page__header">
        <Logo to="/login" />
        <Link to="/login" className="sanwo-btn sanwo-btn--ghost">
          Sign in
        </Link>
      </header>
      <PrivacyContent loggedIn={false} />
    </div>
  );
}
