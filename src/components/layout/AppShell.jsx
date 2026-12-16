import React from "react";
import TopBar from "./TopBar";
import BottomNav from "./BottomNav";
import DesktopSidebar from "./DesktopSidebar";
import InstallPrompt from "../common/InstallPrompt";
import authService from "../../services/authService";
import "../../styles/shell.scss";

export default function AppShell({ children }) {
  const displayName = authService.getDisplayName();
  const email = authService.getStoredEmail();

  return (
    <div className="sanwo-shell">
      <DesktopSidebar displayName={displayName} email={email} />
      <div className="sanwo-main">
        <TopBar displayName={displayName} />
        <InstallPrompt />
        {children}
        <BottomNav />
      </div>
    </div>
  );
}
