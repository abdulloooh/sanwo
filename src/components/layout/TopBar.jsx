import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Moon, Sun, Share2 } from "lucide-react";
import Logo from "./Logo";
import { useTheme } from "../../contexts/ThemeContext";
import { getInitials } from "../../utils/debtHelpers";

export default function TopBar({ displayName }) {
  const { isDarkMode, toggleTheme } = useTheme();
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = window.location.origin;
    const title = "Sanwo — track money both ways";
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (e) {
        /* fall through */
      }
    }
    setShareOpen(true);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (e) {
      /* ignore */
    }
  };

  return (
    <header className="sanwo-topbar">
      <div className="sanwo-topbar__brand">
        <Logo />
      </div>
      <div className="sanwo-topbar__actions">
        <button type="button" className="sanwo-icon-btn" onClick={share} aria-label="Share">
          <Share2 size={18} />
        </button>
        <button
          type="button"
          className="sanwo-icon-btn"
          onClick={toggleTheme}
          aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
        >
          {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <Link to="/settings" className="sanwo-avatar" aria-label="Settings">
          {getInitials(displayName)}
        </Link>
      </div>

      {shareOpen && (
        <div className="sanwo-modal-backdrop" onClick={() => setShareOpen(false)}>
          <div className="sanwo-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="sanwo-icon-btn sanwo-modal__close"
              onClick={() => setShareOpen(false)}
              aria-label="Close"
            >
              ×
            </button>
            <h3 style={{ marginTop: 0 }}>Share Sanwo</h3>
            <p style={{ color: "var(--text-secondary)" }}>
              Invite someone to track money both ways.
            </p>
            <button type="button" className="sanwo-btn sanwo-btn--primary sanwo-btn--block" onClick={copy}>
              {copied ? "Copied!" : "Copy link"}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
