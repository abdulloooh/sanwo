import React, { Component } from "react";
import { Link, Redirect } from "react-router-dom";
import { trackPromise } from "react-promise-tracker";
import Joi from "joi-browser";
import authService from "../../services/authService";
import { register } from "../../services/userService";
import GoogleButton from "./GoogleButton";
import "../../styles/auth.scss";

class AuthPage extends Component {
  state = {
    mode: this.props.mode || "login",
    login: { identifier: "", password: "" },
    register: { email: "", password: "", name: "" },
    errors: {},
    formError: "",
  };

  loginSchema = {
    identifier: Joi.string().email().required().label("Email"),
    password: Joi.string().min(5).max(255).required().label("Password"),
  };

  registerSchema = {
    email: Joi.string().email().required().label("Email"),
    password: Joi.string().min(5).max(255).required().label("Password"),
    name: Joi.string().min(1).max(100).allow("").optional().label("Name"),
  };

  friendlyAuthError(raw) {
    const msg = typeof raw === "string" ? raw : "";
    if (!msg) return "Invalid email or password";
    if (/username/i.test(msg)) return "Invalid email or password";
    return msg;
  }

  setMode = (mode) => {
    this.setState({ mode, errors: {}, formError: "" });
    this.props.history.replace(mode === "login" ? "/login" : "/register");
  };

  handleLoginChange = ({ currentTarget: input }) => {
    const login = { ...this.state.login };
    login[input.name] = input.value;
    this.setState({ login });
  };

  handleRegisterChange = ({ currentTarget: input }) => {
    const registerData = { ...this.state.register };
    registerData[input.name] = input.value;
    this.setState({ register: registerData });
  };

  submitLogin = async (e) => {
    e.preventDefault();
    const { error } = Joi.validate(this.state.login, this.loginSchema, {
      abortEarly: false,
    });
    if (error) {
      const errors = {};
      error.details.forEach((d) => {
        errors[d.path[0]] = d.message;
      });
      this.setState({ errors });
      return;
    }
    try {
      await trackPromise(
        authService.login(this.state.login.identifier, this.state.login.password)
      );
      const { state } = this.props.location;
      window.location = state && state.from ? state.from.pathname : "/";
    } catch (ex) {
      this.setState({
        formError: this.friendlyAuthError(
          (ex.response && ex.response.data) || "Invalid email or password"
        ),
      });
    }
  };

  submitRegister = async (e) => {
    e.preventDefault();
    const { error } = Joi.validate(this.state.register, this.registerSchema, {
      abortEarly: false,
    });
    if (error) {
      const errors = {};
      error.details.forEach((d) => {
        errors[d.path[0]] = d.message;
      });
      this.setState({ errors });
      return;
    }
    try {
      const { data } = await trackPromise(register(this.state.register));
      authService.saveCurrentUser(data);
      localStorage.setItem("sanwo-onboarded", "true");
      window.location = "/";
    } catch (ex) {
      this.setState({
        formError: this.friendlyAuthError(
          (ex.response && ex.response.data) || "Could not create account"
        ),
      });
    }
  };

  render() {
    if (authService.isLoggedIn()) return <Redirect to="/" />;

    const { mode, login, register: reg, errors, formError } = this.state;
    const seenOnboarding = localStorage.getItem("sanwo-onboarded") === "true";
    if (!seenOnboarding && this.props.location.pathname !== "/onboarding") {
      // show onboarding first for brand-new visitors landing on auth
    }

    return (
      <div className="auth-page">
        <div className="auth-card">
          <Link to="/" className="auth-card__logo">
            <span className="sanwo-logo-mark" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            sanwo<span className="dot">.</span>
          </Link>
          <div className="auth-card__tag">Your money, accounted for.</div>

          <div className="auth-tabs">
            <button
              type="button"
              className={mode === "login" ? "active" : ""}
              onClick={() => this.setMode("login")}
            >
              Sign in
            </button>
            <button
              type="button"
              className={mode === "register" ? "active" : ""}
              onClick={() => this.setMode("register")}
            >
              Create account
            </button>
          </div>

          {mode === "login" ? (
            <form onSubmit={this.submitLogin}>
              <div className="sanwo-field">
                <label className="sanwo-label">Email</label>
                <input
                  className="sanwo-input"
                  name="identifier"
                  type="email"
                  value={login.identifier}
                  onChange={this.handleLoginChange}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
                {errors.identifier && (
                  <div className="sanwo-error">{errors.identifier}</div>
                )}
              </div>
              <div className="sanwo-field">
                <label className="sanwo-label">Password</label>
                <input
                  className="sanwo-input"
                  name="password"
                  type="password"
                  value={login.password}
                  onChange={this.handleLoginChange}
                  autoComplete="current-password"
                />
                {errors.password && <div className="sanwo-error">{errors.password}</div>}
              </div>
              {formError && <div className="sanwo-error">{formError}</div>}
              <button type="submit" className="sanwo-btn sanwo-btn--primary sanwo-btn--block">
                Sign in
              </button>
              <p style={{ textAlign: "center", marginTop: "0.85rem" }}>
                <Link to="/forgetpassword" style={{ color: "var(--sanwo-green-text)" }}>
                  Forgot your password?
                </Link>
              </p>
            </form>
          ) : (
            <form onSubmit={this.submitRegister}>
              <div className="sanwo-field">
                <label className="sanwo-label">Name</label>
                <input
                  className="sanwo-input"
                  name="name"
                  value={reg.name}
                  onChange={this.handleRegisterChange}
                  placeholder="e.g. Ada"
                  autoComplete="name"
                />
                <p className="auth-helper">
                  Shown in the app; doesn&apos;t need to be unique.
                </p>
              </div>
              <div className="sanwo-field">
                <label className="sanwo-label">Email</label>
                <input
                  className="sanwo-input"
                  name="email"
                  type="email"
                  value={reg.email}
                  onChange={this.handleRegisterChange}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
                {errors.email && <div className="sanwo-error">{errors.email}</div>}
              </div>
              <div className="sanwo-field">
                <label className="sanwo-label">Password</label>
                <input
                  className="sanwo-input"
                  name="password"
                  type="password"
                  value={reg.password}
                  onChange={this.handleRegisterChange}
                  autoComplete="new-password"
                />
                {errors.password && <div className="sanwo-error">{errors.password}</div>}
              </div>
              {formError && <div className="sanwo-error">{formError}</div>}
              <button type="submit" className="sanwo-btn sanwo-btn--primary sanwo-btn--block">
                Create account
              </button>
            </form>
          )}

          <div className="auth-or">OR</div>
          <GoogleButton
            onError={(msg) => this.setState({ formError: msg })}
            onSuccess={() => {
              localStorage.setItem("sanwo-onboarded", "true");
              window.location = "/";
            }}
          />

          <div className="auth-footer">
            {mode === "login" ? (
              <>
                New to Sanwo?{" "}
                <button
                  type="button"
                  onClick={() => this.setMode("register")}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--sanwo-green-text)",
                    fontWeight: 600,
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  Create a free account
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => this.setMode("login")}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--sanwo-green-text)",
                    fontWeight: 600,
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  Sign in
                </button>
              </>
            )}
            <div style={{ marginTop: "0.85rem" }}>
              <Link to="/privacy">Privacy policy</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default AuthPage;
