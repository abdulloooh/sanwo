import React, { Component } from "react";
import { trackPromise } from "react-promise-tracker";
import authService from "../../services/authService";

const CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID;

class GoogleButton extends Component {
  state = { pending: false };

  componentDidMount() {
    if (!CLIENT_ID) return;
    this.loadScript();
  }

  loadScript = () => {
    if (window.google && window.google.accounts) {
      this.init();
      return;
    }
    const existing = document.getElementById("google-gsi");
    if (existing) {
      existing.addEventListener("load", this.init);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.id = "google-gsi";
    script.onload = this.init;
    document.body.appendChild(script);
  };

  init = () => {
    if (!window.google || !window.google.accounts || !CLIENT_ID) return;
    window.google.accounts.id.initialize({
      client_id: CLIENT_ID,
      callback: this.handleCredential,
    });
  };

  setPending = (pending) => {
    this.setState({ pending });
    if (this.props.onPendingChange) this.props.onPendingChange(pending);
  };

  handleCredential = async (response) => {
    const { onError, onSuccess } = this.props;
    this.setPending(true);
    try {
      await trackPromise(authService.loginWithGoogle(response.credential));
      if (onSuccess) onSuccess();
      else window.location = "/";
    } catch (ex) {
      this.setPending(false);
      if (onError) onError((ex.response && ex.response.data) || "Google sign-in failed");
    }
  };

  click = () => {
    if (this.state.pending || this.props.disabled) return;
    if (!CLIENT_ID || !window.google || !window.google.accounts) {
      if (this.props.onError) this.props.onError("Google sign-in is not available");
      return;
    }
    window.google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        const parent = document.getElementById("google-btn-host");
        if (!parent) return;
        parent.innerHTML = "";
        window.google.accounts.id.renderButton(parent, {
          theme: "outline",
          size: "large",
          width: parent.offsetWidth || 320,
        });
        const btn = parent.querySelector("div[role=button]");
        if (btn) btn.click();
      }
    });
  };

  render() {
    if (!CLIENT_ID) return null;
    const pending = this.state.pending || this.props.disabled;

    return (
      <>
        <button
          type="button"
          className={`google-btn${this.state.pending ? " is-pending" : ""}`}
          onClick={this.click}
          disabled={pending}
          aria-busy={this.state.pending ? "true" : "false"}
        >
          {this.state.pending ? (
            <>
              <span className="btn-spinner" aria-hidden="true" />
              Signing in with Google…
            </>
          ) : (
            <>
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path
                  fill="#FFC107"
                  d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.5-.4-3.5z"
                />
                <path
                  fill="#FF3D00"
                  d="M6.3 14.7l6.6 4.8C14.7 16.1 19 13 24 13c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
                />
                <path
                  fill="#4CAF50"
                  d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.3 35.9 26.8 37 24 37c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.6 39.6 16.3 44 24 44z"
                />
                <path
                  fill="#1976D2"
                  d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.5l.1.1 6.2 5.2C39.1 37.1 44 32 44 24c0-1.3-.1-2.5-.4-3.5z"
                />
              </svg>
              Continue with Google
            </>
          )}
        </button>
        <div id="google-btn-host" style={{ position: "absolute", left: -9999, width: 320 }} />
      </>
    );
  }
}

export default GoogleButton;
