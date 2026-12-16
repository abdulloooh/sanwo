import React from "react";
import Joi from "joi-browser";
import { Link, Redirect } from "react-router-dom";
import { trackPromise } from "react-promise-tracker";
import authService from "../services/authService";
import { forgetPassword } from "../services/userService";
import Form from "./common/form";
import AuthSubmitButton from "./auth/AuthSubmitButton";
import "../styles/auth.scss";

class ForgetPassword extends Form {
  state = {
    data: { email: "" },
    errors: {},
    mailSent: "",
    submitting: false,
  };

  schema = {
    email: Joi.string().email({ minDomainSegments: 2 }).required().label("Email"),
  };

  handleSubmit = async (e) => {
    e.preventDefault();
    if (this.state.submitting) return;

    const errors = this.validate();
    this.setState({ errors: errors || {} });
    if (errors) return;

    this.setState({ submitting: true, mailSent: "" });
    try {
      await trackPromise(forgetPassword(this.state.data));
      this.setState({
        submitting: false,
        mailSent:
          "If that email is registered, a reset link has been sent. Follow it to set a new password.",
        data: { email: "" },
      });
    } catch (ex) {
      const next = { submitting: false };
      if (ex.response && ex.response.status === 400) {
        const raw = ex.response.data;
        next.errors = {
          ...this.state.errors,
          email:
            typeof raw === "string" && /username/i.test(raw)
              ? "Check your email and try again"
              : raw || "Check your email and try again",
        };
      } else {
        next.errors = {
          ...this.state.errors,
          email: "Could not send reset link. Try again.",
        };
      }
      this.setState(next);
    }
  };

  render() {
    if (authService.isLoggedIn()) return <Redirect to="/" />;
    const { submitting } = this.state;

    return (
      <div className="auth-page">
        <div className="auth-card">
          <Link to="/login" className="auth-card__logo">
            <span className="sanwo-logo-mark" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>
              sanwo<span className="dot">.</span>
            </span>
          </Link>
          <div className="auth-card__tag">Reset your password</div>
          {this.state.mailSent && (
            <div
              style={{
                background: "var(--sanwo-green-soft)",
                color: "var(--sanwo-green-text)",
                padding: "0.75rem",
                borderRadius: "8px",
                marginBottom: "1rem",
                fontSize: "0.9rem",
                textAlign: "left",
              }}
            >
              {this.state.mailSent}
            </div>
          )}
          <form onSubmit={this.handleSubmit}>
            <div className="sanwo-field">
              <label className="sanwo-label" htmlFor="forget-email">
                Email
              </label>
              <input
                id="forget-email"
                className="sanwo-input"
                name="email"
                type="email"
                value={this.state.data.email || ""}
                onChange={this.handleChange}
                placeholder="you@example.com"
                autoComplete="email"
                disabled={submitting}
              />
              {this.state.errors.email && (
                <div className="sanwo-error" role="alert">
                  {this.state.errors.email}
                </div>
              )}
            </div>
            <AuthSubmitButton
              pending={submitting}
              idleLabel="Send reset link"
              pendingLabel="Sending reset link…"
            />
          </form>
          <div className="auth-footer">
            <Link to="/login">Back to sign in</Link>
          </div>
        </div>
      </div>
    );
  }
}

export default ForgetPassword;
