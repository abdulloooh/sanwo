import React from "react";
import { Link } from "react-router-dom";

const NotFound = () => {
  return (
    <div className="not-found-container">
      <div>
        <div className="sanwo-logo-mark" style={{ margin: "0 auto 1rem", height: 24 }} aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <h1 className="not-found-title">Page not found</h1>
        <p style={{ color: "var(--text-secondary)" }}>
          That link doesn&apos;t lead anywhere in Sanwo.
        </p>
        <div className="not-found-actions">
          <Link to="/" className="sanwo-btn sanwo-btn--primary">
            Go home
          </Link>
          <button
            type="button"
            className="sanwo-btn sanwo-btn--secondary"
            onClick={() => window.history.back()}
          >
            Go back
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
