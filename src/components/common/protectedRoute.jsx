import React from "react";
import { Route, Redirect } from "react-router-dom";
import authService from "../../services/authService";

const ProtectedRoute = ({ path, component: Component, render, ...rest }) => {
  return (
    <Route
      {...rest}
      render={(props) => {
        if (!authService.isLoggedIn()) {
          const onboarded = localStorage.getItem("sanwo-onboarded") === "true";
          return (
            <Redirect
              to={{
                pathname: onboarded ? "/login" : "/onboarding",
                state: { from: props.location },
              }}
            />
          );
        }
        return Component ? <Component {...props} /> : render(props);
      }}
    />
  );
};

export default ProtectedRoute;
