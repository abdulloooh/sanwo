import _ from "lodash";
import http from "./httpService";

const loginApiEndpoint = "/auth";
const tokenKey = "tukrn";

http.setJwt(getJwt());

function persistAuthPayload(data) {
  const payload = data || {};
  if (!payload.nextOfKins && payload.nextOfKins !== false) payload.nextOfKins = false;
  // API login historically omits needsEmail; derive it when email is present.
  if (payload.needsEmail === undefined && Object.prototype.hasOwnProperty.call(payload, "email")) {
    payload.needsEmail = !String(payload.email || "").trim();
  }
  saveCurrentUser(
    _.pick(payload, [
      "username",
      "name",
      "email",
      "needsEmail",
      "token",
      "nextOfKins",
    ])
  );
  if (payload.token) http.setJwt(payload.token);
}

/** Sync local flags from GET /users/one (or any user profile payload). */
export function syncProfileFlags(user) {
  const profile = user || {};
  const email = profile.email || "";
  const hasContacts = Boolean(
    profile.nextOfKin && profile.backup1 && profile.backup2
  );
  saveCurrentUser({
    name: profile.name,
    email,
    needsEmail: !String(email).trim(),
    nextOfKins: hasContacts,
  });
  return {
    needsEmail: !String(email).trim(),
    needsTrustedContacts: !hasContacts,
    email,
  };
}

export function needsTrustedContacts() {
  return localStorage.getItem("nextOfKins") !== "true";
}

export async function login(identifier, password) {
  const { data } = await http.post(loginApiEndpoint, { identifier, password });
  persistAuthPayload(data);
  return data;
}

export async function loginWithGoogle(idToken) {
  const { data } = await http.post(`${loginApiEndpoint}/google`, { idToken });
  persistAuthPayload(data);
  return data;
}

export async function updateUser(payload) {
  const { data } = await http.put("/users", payload);
  persistAuthPayload(data);
  return data;
}

export async function patchUser(payload) {
  const { data } = await http.patch("/users", payload);
  persistAuthPayload(data);
  return data;
}

export async function updatePassword(old_password, new_password) {
  const { data } = await http.put("/auth/password", {
    old_password,
    new_password,
  });
  if (data && data.token) saveCurrentUser({ token: data.token });
  return data;
}

export async function deleteUser() {
  await http.delete("/users");
  clearSession();
}

export async function logout() {
  clearSession();
}

function clearSession() {
  localStorage.removeItem(tokenKey);
  localStorage.removeItem("username");
  localStorage.removeItem("name");
  localStorage.removeItem("email");
  localStorage.removeItem("needsEmail");
  localStorage.removeItem("nextOfKins");
}

export function getJwt() {
  return localStorage.getItem(tokenKey);
}

export function saveCurrentUser({
  username,
  name,
  email,
  needsEmail,
  token,
  nextOfKins,
}) {
  if (token) localStorage.setItem(tokenKey, token);

  if (username !== undefined) {
    if (username) localStorage.setItem("username", username);
    else localStorage.removeItem("username");
  }
  if (name !== undefined) {
    if (name) localStorage.setItem("name", name);
    else localStorage.removeItem("name");
  }
  if (email !== undefined) {
    if (email) localStorage.setItem("email", email);
    else localStorage.removeItem("email");
  }
  if (needsEmail !== undefined) {
    localStorage.setItem("needsEmail", needsEmail ? "true" : "false");
  }

  if (nextOfKins === true || nextOfKins === "true") {
    localStorage.setItem("nextOfKins", "true");
  } else if (nextOfKins === false || nextOfKins === "false") {
    localStorage.removeItem("nextOfKins");
  }
}

/** Display name for UI (name → email local-part → username fallback). */
export function getDisplayName() {
  return (
    localStorage.getItem("name") ||
    (localStorage.getItem("email") || "").split("@")[0] ||
    localStorage.getItem("username") ||
    "Sanwo"
  );
}

/** Legacy: returns a display string if present; prefer getDisplayName / isLoggedIn. */
export function getCurrentUser() {
  return localStorage.getItem("name") || localStorage.getItem("username") || null;
}

export function isLoggedIn() {
  return !!getJwt();
}

export function needsEmail() {
  return localStorage.getItem("needsEmail") === "true";
}

export function getStoredEmail() {
  return localStorage.getItem("email") || "";
}

const authService = {
  login,
  loginWithGoogle,
  logout,
  getCurrentUser,
  getDisplayName,
  isLoggedIn,
  needsEmail,
  needsTrustedContacts,
  syncProfileFlags,
  getStoredEmail,
  saveCurrentUser,
  getJwt,
  updateUser,
  patchUser,
  deleteUser,
  updatePassword,
};

export default authService;
