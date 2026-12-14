import React from "react";
import { NavLink } from "react-router-dom";
import { LayoutGrid, ClipboardList, SlidersHorizontal, Shield } from "lucide-react";
import Logo from "./Logo";
import { getInitials } from "../../utils/debtHelpers";

const links = [
  { to: "/", exact: true, label: "Overview", icon: LayoutGrid },
  { to: "/records", label: "Records", icon: ClipboardList },
  { to: "/settings", label: "Settings", icon: SlidersHorizontal },
];

export default function DesktopSidebar({ displayName, email }) {
  return (
    <aside className="sanwo-sidebar">
      <Logo />
      <div className="sanwo-sidebar__workspace">
        <span className="sanwo-avatar">{getInitials(displayName)}</span>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>Personal workspace</div>
          <div
            style={{
              fontSize: "0.75rem",
              color: "var(--text-muted)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {email || displayName}
          </div>
        </div>
      </div>
      <div className="sanwo-sidebar__nav-label">Workspace</div>
      <nav className="sanwo-sidebar__nav">
        {links.map(({ to, exact, label, icon: Icon }) => (
          <NavLink key={to} to={to} exact={exact} activeClassName="active">
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="sanwo-sidebar__footer">
        <p style={{ margin: "0 0 0.75rem", fontSize: "0.8rem" }}>
          A little clarity goes a long way.
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <Shield size={14} />
          <span style={{ fontSize: "0.8rem" }}>{displayName}</span>
        </div>
      </div>
    </aside>
  );
}
