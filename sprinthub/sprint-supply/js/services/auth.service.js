import { storage } from "../core/storage.js";

const USERS_KEY = "users";
const SESSION_KEY = "auth_session";
const ITERATIONS = 120000;

function normalizeEmail(email) { return String(email || "").trim().toLowerCase(); }
function bytesToBase64(bytes) { return btoa(String.fromCharCode(...new Uint8Array(bytes))); }
function base64ToBytes(value) { return Uint8Array.from(atob(value), char => char.charCodeAt(0)); }

async function derivePassword(password, salt) {
  if (!crypto?.subtle) throw new Error("Secure browser cryptography is unavailable. Open this site using localhost or HTTPS.");
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS }, material, 256);
}

export async function registerUser({ fullName, email, password }) {
  const users = storage.get(USERS_KEY, []);
  const normalizedEmail = normalizeEmail(email);
  if (users.some(user => user.email === normalizedEmail)) throw new Error("An account with this email already exists.");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const passwordHash = await derivePassword(password, salt);
  const user = {
    id: crypto.randomUUID(), fullName: String(fullName).trim(), email: normalizedEmail,
    passwordSalt: bytesToBase64(salt), passwordHash: bytesToBase64(passwordHash),
    createdAt: new Date().toISOString()
  };
  if (!storage.set(USERS_KEY, [...users, user])) throw new Error("Could not save your account in this browser. Check storage settings.");
  return { id: user.id, fullName: user.fullName, email: user.email };
}

export async function loginUser(email, password) {
  const normalizedEmail = normalizeEmail(email);
  const user = storage.get(USERS_KEY, []).find(item => item.email === normalizedEmail);
  if (!user) throw new Error("Email or password is incorrect.");
  const candidate = await derivePassword(password, base64ToBytes(user.passwordSalt));
  const candidateHash = bytesToBase64(candidate);
  if (candidateHash !== user.passwordHash) throw new Error("Email or password is incorrect.");
  const session = { token: crypto.randomUUID(), userId: user.id, signedInAt: new Date().toISOString() };
  if (!storage.set(SESSION_KEY, session)) throw new Error("Could not keep your session in this browser.");
  return getCurrentUser();
}

export function getCurrentUser() {
  const session = storage.get(SESSION_KEY);
  if (!session?.userId) return null;
  const user = storage.get(USERS_KEY, []).find(item => item.id === session.userId);
  if (!user) { storage.remove(SESSION_KEY); return null; }
  return { id: user.id, fullName: user.fullName, email: user.email, createdAt: user.createdAt };
}

export function isAuthenticated() { return Boolean(getCurrentUser()); }
export function logoutUser() { storage.remove(SESSION_KEY); }

export function updateProfile({ fullName }) {
  const current = getCurrentUser();
  if (!current) throw new Error("Please sign in again.");
  const name = String(fullName || "").trim();
  if (name.length < 2) throw new Error("Enter your full name.");
  const users = storage.get(USERS_KEY, []).map(user => user.id === current.id ? { ...user, fullName: name } : user);
  if (!storage.set(USERS_KEY, users)) throw new Error("Could not save your changes in this browser.");
  return getCurrentUser();
}

export async function changePassword(currentPassword, newPassword) {
  const current = getCurrentUser();
  if (!current) throw new Error("Please sign in again.");
  const users = storage.get(USERS_KEY, []);
  const record = users.find(user => user.id === current.id);
  const candidate = bytesToBase64(await derivePassword(currentPassword, base64ToBytes(record.passwordSalt)));
  if (candidate !== record.passwordHash) throw new Error("Your current password is incorrect.");
  if (String(newPassword).length < 8) throw new Error("Use a new password with at least 8 characters.");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivePassword(newPassword, salt);
  const updated = users.map(user => user.id === current.id
    ? { ...user, passwordSalt: bytesToBase64(salt), passwordHash: bytesToBase64(hash) } : user);
  if (!storage.set(USERS_KEY, updated)) throw new Error("Could not save your new password in this browser.");
}

function adminUserId() {
  const users = storage.get(USERS_KEY, []);
  if (!users.length) return null;
  const flagged = users.find(user => user.isAdmin);
  return (flagged || [...users].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0]).id;
}

// The first account created in this browser is the store administrator.
// Browser storage can be edited by anyone using the browser, so this is a convenience gate, not security.
export function isAdminUser() {
  const user = getCurrentUser();
  return Boolean(user) && user.id === adminUserId();
}

export function getCustomerCount() {
  return Math.max(0, storage.get(USERS_KEY, []).length - 1);
}
