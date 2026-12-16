import React from "react";
import { NavLink } from "react-router-dom";
import { LayoutGrid, ClipboardList, SlidersHorizontal } from "lucide-react";

const links = [
  { to: "/", exact: true, label: "Overview", icon: LayoutGrid },
  { to: "/records", label: "Records", icon: ClipboardList },
  { to: "/settings", label: "Settings", icon: SlidersHorizontal },
];

export default function BottomNav() {
  return (
    <nav className="sanwo-bottom-nav" aria-label="Main">
      {links.map(({ to, exact, label, icon: Icon }) => (
        <NavLink key={to} to={to} exact={exact} activeClassName="active">
          <span className="icon-wrap">
            <Icon size={20} strokeWidth={2} />
          </span>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
