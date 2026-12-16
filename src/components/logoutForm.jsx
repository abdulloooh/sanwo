import React, { Component } from "react";
import { logout } from "../services/authService";
import { trackPromise } from "react-promise-tracker";
import PageLoading from "./common/PageLoading";

class Logout extends Component {
  async componentDidMount() {
    await trackPromise(logout());
    window.location = "/login";
  }

  render() {
    return (
      <div className="auth-page">
        <PageLoading label="Signing out…" />
      </div>
    );
  }
}

export default Logout;
