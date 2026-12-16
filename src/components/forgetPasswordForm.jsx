import React from "react";
import Joi from "joi-browser";
import { Link, Redirect } from "react-router-dom";
import { trackPromise } from "react-promise-tracker";
import authService from "../services/authService";
import { forgetPassword } from "../services/userService";
import Form from "./common/form";
import "../styles/auth.scss";

class ForgetPassword extends Form {
  state = {
    data: { email: "" },
    errors: {},
    mailSent: "",
  };

  schema = {
    email: Joi.string().email({ minDomainSegments: 2 }).required().label("Email"),
  };

  async doSubmit() {
    try {
      await trackPromise(forgetPassword(this.state.data));
      this.setState({
        mailSent:
          "If that email is registered, a reset link has been sent. Follow it to set a new password.",
        data: { email: "" },
      });
    } catch (ex) {
      if (ex.response && ex.response.status === 400) {
        const errors = { ...this.state.errors };
        const raw = ex.response.data;
        errors.email =
          typeof raw === "string" && /username/i.test(raw)
            ? "Check your email and try again"
            : raw || "Check your email and try again";
        this.setState({ errors });
      }
    }
  }

  render() {
    if (authService.isLoggedIn()) return <Redirect to="/" />;

    return (
      <div className="auth-page">
        <div className="auth-card">
          <Link to="/login" className="auth-card__logo">
            <span className="sanwo-logo-mark" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            sanwo<span className="dot">.</span>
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
              <label className="sanwo-label">Email</label>
              <input
                className="sanwo-input"
                name="email"
                type="email"
                value={this.state.data.email || ""}
                onChange={this.handleChange}
                placeholder="you@example.com"
                autoComplete="email"
              />
              {this.state.errors.email && (
                <div className="sanwo-error">{this.state.errors.email}</div>
              )}
            </div>
            <button type="submit" className="sanwo-btn sanwo-btn--primary sanwo-btn--block">
              Send reset link
            </button>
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
