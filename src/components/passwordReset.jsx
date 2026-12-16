import React from "react";
import Joi from "joi-browser";
import { toast } from "react-toastify";
import { Link, Redirect } from "react-router-dom";
import { trackPromise } from "react-promise-tracker";
import Form from "./common/form";
import authService from "../services/authService";
import { resetPassword } from "../services/userService";
import "../styles/auth.scss";

class PasswordReset extends Form {
  state = {
    data: { password: "", confirmPassword: "" },
    errors: {},
  };

  schema = {
    password: Joi.string().min(5).max(255).required().label("password"),
    confirmPassword: Joi.string()
      .valid(Joi.ref("password"))
      .required()
      .options({ language: { any: { allowOnly: "must match" } } })
      .label("password"),
    resetPasswordToken: Joi.string(),
  };

  componentDidMount() {
    const data = { ...this.state.data };
    data.resetPasswordToken = this.props.location.pathname.split("/")[2];
    this.setState({ data });
  }

  async doSubmit() {
    try {
      await trackPromise(
        resetPassword(this.state.data.password, this.state.data.resetPasswordToken)
      );
      toast.success("Password updated");
      setTimeout(() => {
        window.location = "/login";
      }, 300);
    } catch (ex) {
      if (ex.response && ex.response.status === 400) {
        const errors = { ...this.state.errors };
        errors.password = ex.response.data;
        this.setState({ errors });
      } else if (ex.response && ex.response.status === 401) {
        toast.error(ex.response.data);
        setTimeout(() => {
          window.location = "/login";
        }, 300);
      }
    }
  }

  render() {
    if (authService.isLoggedIn()) return <Redirect to="/" />;
    const { data, errors } = this.state;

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
          <div className="auth-card__tag">Create a new password</div>
          <form onSubmit={this.handleSubmit}>
            <div className="sanwo-field">
              <label className="sanwo-label">New password</label>
              <input
                className="sanwo-input"
                name="password"
                type="password"
                value={data.password}
                onChange={this.handleChange}
              />
              {errors.password && <div className="sanwo-error">{errors.password}</div>}
            </div>
            <div className="sanwo-field">
              <label className="sanwo-label">Confirm password</label>
              <input
                className="sanwo-input"
                name="confirmPassword"
                type="password"
                value={data.confirmPassword}
                onChange={this.handleChange}
              />
              {errors.confirmPassword && (
                <div className="sanwo-error">{errors.confirmPassword}</div>
              )}
            </div>
            <button type="submit" className="sanwo-btn sanwo-btn--primary sanwo-btn--block">
              Update password
            </button>
          </form>
        </div>
      </div>
    );
  }
}

export default PasswordReset;
