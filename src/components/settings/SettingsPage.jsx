import React, { Component } from "react";
import { trackPromise } from "react-promise-tracker";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";
import {
  User,
  HeartHandshake,
  Moon,
  Sun,
  Trash2,
  Lock,
  LogOut,
  ChevronRight,
  Download,
  X,
  AlertTriangle,
  Mail,
  Shield,
} from "lucide-react";
import AppShell from "../layout/AppShell";
import MissingDetailsBanners from "../common/MissingDetailsBanners";
import PendingButton from "../common/PendingButton";
import PageLoading from "../common/PageLoading";
import { useTheme } from "../../contexts/ThemeContext";
import authService from "../../services/authService";
import { getUser, updateNextOfKin } from "../../services/userService";
import { getDebts, clearAllDebts } from "../../services/debtService";
import { exportDebtsCsv } from "../../utils/debtHelpers";
import "../../styles/settings.scss";

function AppearanceButton() {
  const { isDarkMode, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      className="sanwo-btn sanwo-btn--secondary"
      onClick={(e) => {
        e.stopPropagation();
        toggleTheme();
      }}
    >
      {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
      {isDarkMode ? "Light mode" : "Dark mode"}
    </button>
  );
}

class SettingsPage extends Component {
  state = {
    loading: true,
    user: {
      name: "",
      email: "",
      nextOfKin: "",
      backup1: "",
      backup2: "",
    },
    dialog: null,
    profile: { name: "", email: "" },
    contacts: { nextOfKin: "", backup1: "", backup2: "" },
    security: { old_password: "", new_password: "" },
    clearConfirm: "",
    saving: false,
    exporting: false,
    error: "",
    bannerKey: 0,
  };

  async componentDidMount() {
    try {
      const { data } = await trackPromise(getUser());
      authService.syncProfileFlags(data);
      const openContacts =
        this.props.location &&
        (this.props.location.pathname === "/nextofkin" ||
          (this.props.location.search || "").includes("contacts=1"));
      this.setState({
        loading: false,
        user: data,
        profile: {
          name: data.name || "",
          email: data.email || "",
        },
        contacts: {
          nextOfKin: data.nextOfKin || "",
          backup1: data.backup1 || "",
          backup2: data.backup2 || "",
        },
        dialog: openContacts ? "contacts" : null,
      });
    } catch (ex) {
      this.setState({ loading: false });
      toast.error("Could not load profile");
    }
  }

  open = (dialog) => {
    if (this.state.saving || this.state.exporting) return;
    this.setState({ dialog, error: "", clearConfirm: "" });
  };

  close = () => {
    if (this.state.saving || this.state.exporting) return;
    this.setState({ dialog: null, error: "", saving: false });
  };

  saveProfile = async (e) => {
    e.preventDefault();
    if (this.state.saving) return;
    this.setState({ saving: true, error: "" });
    try {
      const { profile } = this.state;
      await trackPromise(
        authService.patchUser({
          email: profile.email || undefined,
          name: profile.name || undefined,
        })
      );
      authService.saveCurrentUser({
        email: profile.email || "",
        name: profile.name || "",
        needsEmail: !String(profile.email || "").trim(),
      });
      toast.success("Profile updated");
      this.setState({
        saving: false,
        dialog: null,
        user: { ...this.state.user, ...profile },
        bannerKey: this.state.bannerKey + 1,
      });
    } catch (ex) {
      this.setState({
        saving: false,
        error: (ex.response && ex.response.data) || "Update failed",
      });
    }
  };

  saveContacts = async (e) => {
    e.preventDefault();
    if (this.state.saving) return;
    this.setState({ saving: true, error: "" });
    try {
      await trackPromise(updateNextOfKin(this.state.contacts));
      authService.saveCurrentUser({ nextOfKins: true });
      toast.success("Trusted contacts saved");
      this.setState({
        saving: false,
        dialog: null,
        bannerKey: this.state.bannerKey + 1,
      });
    } catch (ex) {
      this.setState({
        saving: false,
        error: (ex.response && ex.response.data) || "Could not save trusted contacts",
      });
    }
  };

  savePassword = async (e) => {
    e.preventDefault();
    if (this.state.saving) return;
    const { old_password, new_password } = this.state.security;
    if (!old_password || !new_password || new_password.length < 5) {
      this.setState({ error: "Enter current and new password (min 5 chars)" });
      return;
    }
    this.setState({ saving: true, error: "" });
    try {
      await trackPromise(authService.updatePassword(old_password, new_password));
      toast.success("Password updated");
      this.setState({
        saving: false,
        dialog: null,
        security: { old_password: "", new_password: "" },
      });
    } catch (ex) {
      this.setState({
        saving: false,
        error: (ex.response && ex.response.data) || "Password update failed",
      });
    }
  };

  exportCsv = async () => {
    if (this.state.exporting || this.state.saving) return;
    this.setState({ exporting: true, error: "" });
    try {
      const { data } = await trackPromise(getDebts(true));
      exportDebtsCsv(data || []);
      toast.success("CSV downloaded");
      this.setState({ exporting: false, dialog: null });
    } catch (ex) {
      this.setState({ exporting: false });
      toast.error("Export failed");
    }
  };

  clearAll = async () => {
    if (this.state.saving) return;
    if (this.state.clearConfirm.trim().toUpperCase() !== "CLEAR") {
      this.setState({ error: "Type CLEAR to confirm" });
      return;
    }
    this.setState({ saving: true, error: "" });
    try {
      await trackPromise(clearAllDebts());
      toast.success("All records cleared");
      this.setState({ saving: false, dialog: null, clearConfirm: "" });
      this.props.history.push("/");
    } catch (ex) {
      this.setState({
        saving: false,
        error: (ex.response && ex.response.data) || "Clear failed",
      });
    }
  };

  logout = () => {
    authService.logout();
    window.location = "/login";
  };

  deleteAccount = async () => {
    if (this.state.saving) return;
    if (this.state.clearConfirm.trim().toUpperCase() !== "DELETE") {
      this.setState({ error: "Type DELETE to confirm" });
      return;
    }
    this.setState({ saving: true, error: "" });
    try {
      await trackPromise(authService.deleteUser());
      window.location = "/login";
    } catch (ex) {
      this.setState({
        saving: false,
        error: (ex.response && ex.response.data) || "Could not delete account",
      });
    }
  };

  renderDialog() {
    const {
      dialog,
      profile,
      contacts,
      security,
      clearConfirm,
      saving,
      exporting,
      error,
    } = this.state;
    if (!dialog) return null;

    const wrap = (title, body) => (
      <div className="sanwo-modal-backdrop" onClick={this.close}>
        <div className="sanwo-modal" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="sanwo-icon-btn sanwo-modal__close"
            onClick={this.close}
            aria-label="Close"
            disabled={saving || exporting}
          >
            <X size={18} />
          </button>
          <h3 style={{ marginTop: 0 }}>{title}</h3>
          {body}
          {error && <div className="sanwo-error">{error}</div>}
        </div>
      </div>
    );

    if (dialog === "export") {
      return wrap(
        "Export CSV",
        <>
          <p style={{ color: "var(--text-secondary)", marginTop: 0 }}>
            Download all your records as a spreadsheet?
          </p>
          <PendingButton
            className="sanwo-btn sanwo-btn--primary sanwo-btn--block"
            pending={exporting}
            idleLabel={
              <>
                <Download size={16} /> Export
              </>
            }
            pendingLabel="Exporting…"
            onClick={this.exportCsv}
          />
        </>
      );
    }

    if (dialog === "profile") {
      return wrap(
        "Profile information",
        <form onSubmit={this.saveProfile}>
          <div className="sanwo-field">
            <label className="sanwo-label">Name</label>
            <input
              className="sanwo-input"
              value={profile.name}
              disabled={saving}
              onChange={(e) =>
                this.setState({ profile: { ...profile, name: e.target.value } })
              }
              placeholder="How should we address you?"
            />
          </div>
          <div className="sanwo-field">
            <label className="sanwo-label">Email</label>
            <input
              className="sanwo-input"
              type="email"
              value={profile.email}
              disabled={saving}
              onChange={(e) =>
                this.setState({ profile: { ...profile, email: e.target.value } })
              }
            />
          </div>
          <div className="settings-dialog-actions">
            <button
              type="button"
              className="sanwo-btn sanwo-btn--secondary sanwo-btn--block"
              onClick={this.close}
              disabled={saving}
            >
              Cancel
            </button>
            <PendingButton
              type="submit"
              className="sanwo-btn sanwo-btn--primary sanwo-btn--block"
              pending={saving}
              idleLabel="Save"
              pendingLabel="Saving…"
            />
          </div>
        </form>
      );
    }

    if (dialog === "contacts") {
      const contactLabels = {
        nextOfKin: "Main contact",
        backup1: "Second contact",
        backup2: "Third contact",
      };
      return wrap(
        "Trusted contacts",
        <form onSubmit={this.saveContacts}>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            If you don&apos;t open Sanwo for 60 days, we&apos;ll email these 3 people a
            list of your unsettled records (who owes you and who you owe), so nothing
            gets lost. They can&apos;t sign in or see anything else.
          </p>
          {["nextOfKin", "backup1", "backup2"].map((key) => (
            <div className="sanwo-field" key={key}>
              <label className="sanwo-label">{contactLabels[key]}</label>
              <input
                className="sanwo-input"
                type="email"
                value={contacts[key]}
                disabled={saving}
                placeholder="Email address"
                onChange={(e) =>
                  this.setState({
                    contacts: { ...contacts, [key]: e.target.value },
                  })
                }
                required
              />
            </div>
          ))}
          <div className="settings-dialog-actions">
            <button
              type="button"
              className="sanwo-btn sanwo-btn--secondary sanwo-btn--block"
              onClick={this.close}
              disabled={saving}
            >
              Cancel
            </button>
            <PendingButton
              type="submit"
              className="sanwo-btn sanwo-btn--primary sanwo-btn--block"
              pending={saving}
              idleLabel="Save"
              pendingLabel="Saving…"
            />
          </div>
        </form>
      );
    }

    if (dialog === "security") {
      return wrap(
        "Security",
        <form onSubmit={this.savePassword}>
          <div className="sanwo-field">
            <label className="sanwo-label">Current password</label>
            <input
              className="sanwo-input"
              type="password"
              value={security.old_password}
              disabled={saving}
              onChange={(e) =>
                this.setState({
                  security: { ...security, old_password: e.target.value },
                })
              }
            />
          </div>
          <div className="sanwo-field">
            <label className="sanwo-label">New password</label>
            <input
              className="sanwo-input"
              type="password"
              value={security.new_password}
              disabled={saving}
              onChange={(e) =>
                this.setState({
                  security: { ...security, new_password: e.target.value },
                })
              }
            />
          </div>
          <div className="settings-dialog-actions">
            <button
              type="button"
              className="sanwo-btn sanwo-btn--secondary sanwo-btn--block"
              onClick={this.close}
              disabled={saving}
            >
              Cancel
            </button>
            <PendingButton
              type="submit"
              className="sanwo-btn sanwo-btn--primary sanwo-btn--block"
              pending={saving}
              idleLabel="Update password"
              pendingLabel="Updating password…"
            />
          </div>
        </form>
      );
    }

    if (dialog === "clear") {
      return wrap(
        "Clear all data?",
        <>
          <p style={{ color: "var(--text-secondary)" }}>
            All your debt records and payment history will be removed. This cannot be undone.
          </p>
          <div className="sanwo-field">
            <label className="sanwo-label">Type CLEAR to confirm</label>
            <input
              className="sanwo-input"
              value={clearConfirm}
              disabled={saving}
              onChange={(e) => this.setState({ clearConfirm: e.target.value })}
              placeholder="CLEAR"
            />
          </div>
          <div className="settings-dialog-actions">
            <PendingButton
              className="sanwo-btn sanwo-btn--danger sanwo-btn--block"
              pending={saving}
              idleLabel="Yes, clear all"
              pendingLabel="Clearing…"
              onClick={this.clearAll}
            />
            <button
              type="button"
              className="sanwo-btn sanwo-btn--primary sanwo-btn--block"
              onClick={this.close}
              disabled={saving}
            >
              No
            </button>
          </div>
        </>
      );
    }

    if (dialog === "logout") {
      return wrap(
        "Sign out?",
        <>
          <p style={{ color: "var(--text-secondary)" }}>End your session on this device.</p>
          <div className="settings-dialog-actions">
            <button type="button" className="sanwo-btn sanwo-btn--secondary sanwo-btn--block" onClick={this.close}>
              Stay
            </button>
            <button type="button" className="sanwo-btn sanwo-btn--primary sanwo-btn--block" onClick={this.logout}>
              Sign out
            </button>
          </div>
        </>
      );
    }

    if (dialog === "delete") {
      return wrap(
        "Delete account?",
        <>
          <p style={{ color: "var(--text-secondary)" }}>
            This permanently deletes your account. Type DELETE to confirm.
          </p>
          <div className="sanwo-field">
            <label className="sanwo-label" htmlFor="delete-confirm">
              Type DELETE to confirm
            </label>
            <input
              id="delete-confirm"
              className="sanwo-input"
              value={clearConfirm}
              disabled={saving}
              onChange={(e) => this.setState({ clearConfirm: e.target.value })}
              placeholder="DELETE"
              aria-label="Type DELETE to confirm account deletion"
            />
          </div>
          <div className="settings-dialog-actions">
            <PendingButton
              className="sanwo-btn sanwo-btn--danger sanwo-btn--block"
              pending={saving}
              idleLabel="Delete account"
              pendingLabel="Deleting account…"
              onClick={this.deleteAccount}
            />
            <button
              type="button"
              className="sanwo-btn sanwo-btn--primary sanwo-btn--block"
              onClick={this.close}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </>
      );
    }

    if (dialog === "reminders") {
      return wrap(
        "Reminders",
        <p style={{ color: "var(--text-secondary)" }}>
          On the due date, we email you a list of records that are due. If you added the other
          person&apos;s email to a record, we also send them one reminder that day. You can preview
          that reminder from the add/edit form when their email is set. Records without their email
          stay private to you.
        </p>
      );
    }

    return null;
  }

  render() {
    const { loading, exporting, bannerKey } = this.state;

    return (
      <AppShell>
        <div className="sanwo-page">
          <MissingDetailsBanners
            key={bannerKey}
            onOpenContacts={() => this.open("contacts")}
          />
          <div className="sanwo-eyebrow">Make it yours</div>
          <h1 className="sanwo-page-title">
            Account settings
          </h1>
          <p className="sanwo-page-sub">Manage your profile and account preferences.</p>

          {loading ? (
            <PageLoading label="Loading settings…" />
          ) : (
            <div className="settings-list">
              <button type="button" className="settings-row" onClick={() => this.open("profile")}>
                <span className="icon">
                  <User size={18} />
                </span>
                <span className="body">
                  <p className="title">Profile information</p>
                  <p className="sub">Update your name and email</p>
                </span>
                <ChevronRight size={18} color="var(--text-muted)" />
              </button>

              <button type="button" className="settings-row" onClick={() => this.open("contacts")}>
                <span className="icon">
                  <HeartHandshake size={18} />
                </span>
                <span className="body">
                  <p className="title">Trusted contacts</p>
                  <p className="sub">Add 3 people we can notify if you go inactive.</p>
                </span>
                <ChevronRight size={18} color="var(--text-muted)" />
              </button>

              <button type="button" className="settings-row" onClick={() => this.open("reminders")}>
                <span className="icon">
                  <Mail size={18} />
                </span>
                <span className="body">
                  <p className="title">Reminders</p>
                  <p className="sub">Who we email when records are due</p>
                </span>
                <ChevronRight size={18} color="var(--text-muted)" />
              </button>

              <div className="settings-row" style={{ cursor: "default" }}>
                <span className="icon">
                  <Moon size={18} />
                </span>
                <span className="body">
                  <p className="title">Appearance</p>
                  <p className="sub">Choose how Sanwo looks</p>
                </span>
                <AppearanceButton />
              </div>

              <div className="settings-row" style={{ cursor: "default" }}>
                <span className="icon">
                  <Download size={18} />
                </span>
                <span className="body">
                  <p className="title">Export CSV</p>
                  <p className="sub">Download all debts as a spreadsheet</p>
                </span>
                <PendingButton
                  className="sanwo-btn sanwo-btn--secondary"
                  pending={exporting}
                  idleLabel="Export"
                  pendingLabel="Exporting…"
                  onClick={() => this.open("export")}
                />
              </div>

              <div className="settings-row" style={{ cursor: "default" }}>
                <span className="icon danger">
                  <Trash2 size={18} />
                </span>
                <span className="body">
                  <p className="title">Your data</p>
                  <p className="sub">Remove every record and repayment</p>
                </span>
                <button
                  type="button"
                  className="sanwo-btn sanwo-btn--danger"
                  onClick={() => this.open("clear")}
                  disabled={exporting}
                >
                  <Trash2 size={14} /> Clear
                </button>
              </div>

              <button type="button" className="settings-row" onClick={() => this.open("security")}>
                <span className="icon">
                  <Lock size={18} />
                </span>
                <span className="body">
                  <p className="title">Security</p>
                  <p className="sub">Keep your account safe</p>
                </span>
                <ChevronRight size={18} color="var(--text-muted)" />
              </button>

              <Link to="/privacy" className="settings-row">
                <span className="icon">
                  <Shield size={18} />
                </span>
                <span className="body">
                  <p className="title">Privacy policy</p>
                  <p className="sub">How Sanwo handles your data</p>
                </span>
                <ChevronRight size={18} color="var(--text-muted)" />
              </Link>

              <div className="settings-row" style={{ cursor: "default" }}>
                <span className="icon">
                  <LogOut size={18} />
                </span>
                <span className="body">
                  <p className="title">Sign out</p>
                  <p className="sub">End your session on this device</p>
                </span>
                <button
                  type="button"
                  className="sanwo-btn sanwo-btn--secondary"
                  onClick={() => this.open("logout")}
                >
                  Sign out
                </button>
              </div>

              <button type="button" className="settings-row" onClick={() => this.open("delete")}>
                <span className="icon danger">
                  <AlertTriangle size={18} />
                </span>
                <span className="body danger">
                  <p className="title">Danger zone</p>
                  <p className="sub">Delete your account permanently</p>
                </span>
                <ChevronRight size={18} color="var(--danger)" />
              </button>
            </div>
          )}
        </div>
        {this.renderDialog()}
      </AppShell>
    );
  }
}

export default SettingsPage;
