import React, { Component } from "react";
import { Link, Redirect } from "react-router-dom";
import { trackPromise } from "react-promise-tracker";
import Joi from "joi-browser";
import authService from "../../services/authService";
import { register } from "../../services/userService";
import GoogleButton from "./GoogleButton";
import AuthSubmitButton from "./AuthSubmitButton";
import "../../styles/auth.scss";

class AuthPage extends Component {
  state = {
    mode: this.props.mode || "login",
    login: { identifier: "", password: "" },
    register: { email: "", password: "", name: "" },
    errors: {},
    formError: "",
    submitting: false,
  };

  loginSchema = {
    identifier: Joi.string()
      .email()
      .required()
      .label("Email")
      .options({ language: { any: { empty: "!!Enter your email" }, string: { email: "!!Enter a valid email" } } }),
    password: Joi.string()
      .min(5)
      .max(255)
      .required()
      .label("Password")
      .options({
        language: {
          any: { empty: "!!Enter your password" },
          string: { min: "!!Password must be at least 5 characters" },
        },
      }),
  };

  registerSchema = {
    email: Joi.string()
      .email()
      .required()
      .label("Email")
      .options({ language: { any: { empty: "!!Enter your email" }, string: { email: "!!Enter a valid email" } } }),
    password: Joi.string()
      .min(5)
      .max(255)
      .required()
      .label("Password")
      .options({
        language: {
          any: { empty: "!!Enter your password" },
          string: { min: "!!Password must be at least 5 characters" },
        },
      }),
    name: Joi.string().min(1).max(100).allow("").optional().label("Name"),
  };

  friendlyAuthError(raw) {
    const msg = typeof raw === "string" ? raw : "";
    if (!msg) return "Invalid email or password";
    if (/username/i.test(msg)) return "Invalid email or password";
    return msg;
  }

  setMode = (mode) => {
    if (this.state.submitting) return;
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
    if (this.state.submitting) return;

    const { error } = Joi.validate(this.state.login, this.loginSchema, {
      abortEarly: false,
    });
    if (error) {
      const errors = {};
      error.details.forEach((d) => {
        errors[d.path[0]] = d.message;
      });
      this.setState({ errors, formError: "" });
      return;
    }

    this.setState({ submitting: true, formError: "", errors: {} });
    try {
      await trackPromise(
        authService.login(this.state.login.identifier, this.state.login.password)
      );
      const { state } = this.props.location;
      window.location = state && state.from ? state.from.pathname : "/";
    } catch (ex) {
      this.setState({
        submitting: false,
        formError: this.friendlyAuthError(
          (ex.response && ex.response.data) ||
            (!ex.response && "Could not reach Sanwo. Please try again.") ||
            "Invalid email or password"
        ),
      });
    }
  };

  submitRegister = async (e) => {
    e.preventDefault();
    if (this.state.submitting) return;

    const { error } = Joi.validate(this.state.register, this.registerSchema, {
      abortEarly: false,
    });
    if (error) {
      const errors = {};
      error.details.forEach((d) => {
        errors[d.path[0]] = d.message;
      });
      this.setState({ errors, formError: "" });
      return;
    }

    this.setState({ submitting: true, formError: "", errors: {} });
    try {
      const { data } = await trackPromise(register(this.state.register));
      authService.saveCurrentUser(data);
      localStorage.setItem("sanwo-onboarded", "true");
      window.location = "/";
    } catch (ex) {
      this.setState({
        submitting: false,
        formError: this.friendlyAuthError(
          (ex.response && ex.response.data) ||
            (!ex.response && "Could not reach Sanwo. Please try again.") ||
            "Could not create account"
        ),
      });
    }
  };

  render() {
    if (authService.isLoggedIn()) return <Redirect to="/" />;

    const { mode, login, register: reg, errors, formError, submitting } = this.state;

    return (
      <div className="auth-page">
        <div className="auth-card">
          <Link to="/" className="auth-card__logo">
            <span className="sanwo-logo-mark" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>
              sanwo<span className="dot">.</span>
            </span>
          </Link>
          <div className="auth-card__tag">Your money, accounted for.</div>

          <div className="auth-tabs">
            <button
              type="button"
              className={mode === "login" ? "active" : ""}
              onClick={() => this.setMode("login")}
              disabled={submitting}
            >
              Sign in
            </button>
            <button
              type="button"
              className={mode === "register" ? "active" : ""}
              onClick={() => this.setMode("register")}
              disabled={submitting}
            >
              Create account
            </button>
          </div>

          {mode === "login" ? (
            <form onSubmit={this.submitLogin}>
              <div className="sanwo-field">
                <label className="sanwo-label" htmlFor="login-email">
                  Email
                </label>
                <input
                  id="login-email"
                  className="sanwo-input"
                  name="identifier"
                  type="email"
                  value={login.identifier}
                  onChange={this.handleLoginChange}
                  placeholder="you@example.com"
                  autoComplete="email"
                  disabled={submitting}
                />
                {errors.identifier && (
                  <div className="sanwo-error" role="alert">
                    {errors.identifier}
                  </div>
                )}
              </div>
              <div className="sanwo-field">
                <label className="sanwo-label" htmlFor="login-password">
                  Password
                </label>
                <input
                  id="login-password"
                  className="sanwo-input"
                  name="password"
                  type="password"
                  value={login.password}
                  onChange={this.handleLoginChange}
                  autoComplete="current-password"
                  disabled={submitting}
                />
                {errors.password && (
                  <div className="sanwo-error" role="alert">
                    {errors.password}
                  </div>
                )}
              </div>
              {formError && (
                <div className="sanwo-error" role="alert">
                  {formError}
                </div>
              )}
              <AuthSubmitButton
                pending={submitting}
                idleLabel="Sign in"
                pendingLabel="Signing in…"
              />
              <p style={{ textAlign: "center", marginTop: "0.85rem" }}>
                <Link to="/forgetpassword" style={{ color: "var(--sanwo-green-text)" }}>
                  Forgot your password?
                </Link>
              </p>
            </form>
          ) : (
            <form onSubmit={this.submitRegister}>
              <div className="sanwo-field">
                <label className="sanwo-label" htmlFor="register-name">
                  Name
                </label>
                <input
                  id="register-name"
                  className="sanwo-input"
                  name="name"
                  value={reg.name}
                  onChange={this.handleRegisterChange}
                  placeholder="e.g. Ada"
                  autoComplete="name"
                  disabled={submitting}
                />
                <p className="auth-helper">
                  Shown in the app; doesn&apos;t need to be unique.
                </p>
              </div>
              <div className="sanwo-field">
                <label className="sanwo-label" htmlFor="register-email">
                  Email
                </label>
                <input
                  id="register-email"
                  className="sanwo-input"
                  name="email"
                  type="email"
                  value={reg.email}
                  onChange={this.handleRegisterChange}
                  placeholder="you@example.com"
                  autoComplete="email"
                  disabled={submitting}
                />
                {errors.email && (
                  <div className="sanwo-error" role="alert">
                    {errors.email}
                  </div>
                )}
              </div>
              <div className="sanwo-field">
                <label className="sanwo-label" htmlFor="register-password">
                  Password
                </label>
                <input
                  id="register-password"
                  className="sanwo-input"
                  name="password"
                  type="password"
                  value={reg.password}
                  onChange={this.handleRegisterChange}
                  autoComplete="new-password"
                  disabled={submitting}
                />
                {errors.password && (
                  <div className="sanwo-error" role="alert">
                    {errors.password}
                  </div>
                )}
              </div>
              {formError && (
                <div className="sanwo-error" role="alert">
                  {formError}
                </div>
              )}
              <AuthSubmitButton
                pending={submitting}
                idleLabel="Create account"
                pendingLabel="Creating account…"
              />
            </form>
          )}

          {process.env.REACT_APP_GOOGLE_CLIENT_ID ? (
            <>
              <div className="auth-or">OR</div>
              <GoogleButton
                disabled={submitting}
                onPendingChange={(googlePending) => {
                  if (googlePending) this.setState({ submitting: true, formError: "" });
                }}
                onError={(msg) =>
                  this.setState({
                    formError: msg,
                    submitting: false,
                  })
                }
                onSuccess={() => {
                  localStorage.setItem("sanwo-onboarded", "true");
                  window.location = "/";
                }}
              />
            </>
          ) : null}

          <div className="auth-footer">
            {mode === "login" ? (
              <>
                New to Sanwo?{" "}
                <button
                  type="button"
                  onClick={() => this.setMode("register")}
                  disabled={submitting}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--sanwo-green-text)",
                    fontWeight: 600,
                    cursor: submitting ? "not-allowed" : "pointer",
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
                  disabled={submitting}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--sanwo-green-text)",
                    fontWeight: 600,
                    cursor: submitting ? "not-allowed" : "pointer",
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
