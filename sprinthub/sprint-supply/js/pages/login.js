import { loginUser, getCurrentUser, logoutUser } from "../services/auth.service.js";
import { storage } from "../core/storage.js";

const form = document.querySelector("#login-form");
const message = document.querySelector("#form-message");
const submit = document.querySelector("#login-submit");
const params = new URLSearchParams(location.search);
const requestedNext = params.get("next");
const safeNext = requestedNext && requestedNext.startsWith("./") && !requestedNext.startsWith("//") ? requestedNext : "./index.html";

function setTheme(theme) { document.documentElement.dataset.theme = theme; storage.set("theme", theme); }
setTheme(storage.get("theme", "light"));
document.querySelector("#theme-toggle").addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));
document.querySelectorAll("[data-toggle-password]").forEach(button => button.addEventListener("click", () => {
  const input = document.getElementById(button.dataset.togglePassword);
  const visible = input.type === "password";
  input.type = visible ? "text" : "password";
  button.textContent = visible ? "HIDE" : "SHOW";
  button.setAttribute("aria-label", visible ? "Hide password" : "Show password");
}));

const existingUser = getCurrentUser();
if (existingUser) {
  message.classList.add("success");
  message.textContent = `You're already signed in as ${existingUser.email}.`;
  submit.textContent = "CONTINUE SHOPPING ↗";
  submit.type = "button";
  submit.addEventListener("click", () => location.href = safeNext);
  const signOut = document.createElement("button");
  signOut.type = "button"; signOut.className = "text-link auth-signout"; signOut.textContent = "SIGN OUT OF THIS ACCOUNT";
  signOut.addEventListener("click", () => { logoutUser(); location.reload(); });
  form.append(signOut);
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (getCurrentUser()) { location.href = safeNext; return; }
  message.classList.remove("success"); message.textContent = "";
  const email = form.email.value.trim();
  const password = form.password.value;
  if (!email || !form.email.validity.valid) { message.textContent = "Enter a valid email address."; form.email.focus(); return; }
  if (password.length < 8) { message.textContent = "Password must be at least 8 characters."; form.password.focus(); return; }
  submit.disabled = true; submit.textContent = "SIGNING IN...";
  try {
    const user = await loginUser(email, password);
    message.classList.add("success"); message.textContent = `Welcome back, ${user.fullName}!`;
    setTimeout(() => location.href = safeNext, 450);
  } catch (error) {
    message.textContent = error.message || "Unable to sign in. Please try again.";
    submit.disabled = false; submit.innerHTML = 'SIGN IN <span>↗</span>';
  }
});
