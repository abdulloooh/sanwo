import React from "react";
import { Link } from "react-router-dom";

export default function Logo({ to = "/", className = "" }) {
  return (
    <Link to={to} className={`sanwo-sidebar__brand ${className}`.trim()}>
      <span className="sanwo-logo-mark" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span>
        sanwo<span className="dot">.</span>
      </span>
    </Link>
  );
}
