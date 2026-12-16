import React from "react";
import { Switch, Route, Redirect } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import { ThemeProvider } from "./contexts/ThemeContext";
import OverviewPage from "./components/overview/OverviewPage";
import RecordsPage from "./components/records/RecordsPage";
import SettingsPage from "./components/settings/SettingsPage";
import DebtDetailPage from "./components/debt/DebtDetailPage";
import DebtFormPage from "./components/debt/DebtFormPage";
import AuthPage from "./components/auth/AuthPage";
import Onboarding from "./components/onboarding/Onboarding";
import forgetPasswordForm from "./components/forgetPasswordForm";
import passwordReset from "./components/passwordReset";
import Logout from "./components/logoutForm";
import ProtectedRoute from "./components/common/protectedRoute";
import NotFound from "./components/notFound";
import PrivacyPage from "./components/privacy/PrivacyPage";
import authService from "./services/authService";
import "react-toastify/dist/ReactToastify.css";
import "./styles/App.scss";
import "./styles/shell.scss";

function RootRedirect() {
  if (authService.isLoggedIn()) return <Redirect to="/" />;
  if (localStorage.getItem("sanwo-onboarded") === "true") return <Redirect to="/login" />;
  return <Redirect to="/onboarding" />;
}

function App() {
  return (
    <ThemeProvider>
      <div className="app-content">
        <ToastContainer position="top-center" autoClose={3000} hideProgressBar />
        <Switch>
          <Route path="/onboarding" component={Onboarding} />
          <Route path="/privacy" component={PrivacyPage} />
          <Route path="/register" render={(props) => <AuthPage {...props} mode="register" />} />
          <Route path="/login" render={(props) => <AuthPage {...props} mode="login" />} />
          <Route path="/forgetpassword" component={forgetPasswordForm} />
          <Route path="/password-reset" component={passwordReset} />
          <Route path="/logout" component={Logout} />

          <ProtectedRoute path="/debts/new" component={DebtFormPage} />
          <ProtectedRoute path="/debts/:id/edit" component={DebtFormPage} />
          <ProtectedRoute path="/debts/:id" component={DebtDetailPage} />
          <ProtectedRoute path="/records" component={RecordsPage} />
          <ProtectedRoute path="/settings" component={SettingsPage} />
          <ProtectedRoute path="/nextofkin" component={SettingsPage} />
          <ProtectedRoute exact path="/" component={OverviewPage} />

          <Redirect path="/debts" to="/records" />

          <Route path="/not-found" component={NotFound} />
          <Route exact path="/welcome" component={RootRedirect} />
          <Redirect to="/not-found" />
        </Switch>
      </div>
    </ThemeProvider>
  );
}

export default App;
