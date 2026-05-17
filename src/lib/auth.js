const USERS_KEY = "duitku-users";

export function normalizeUsername(value) {
  return String(value || "").trim().toLowerCase();
}

export function isUsernameValid(value) {
  return /^[a-z0-9]{4,}$/.test(normalizeUsername(value));
}

export function isPasswordStrong(value) {
  return /^(?=.*[A-Z])(?=.*\d)(?=.*[#@$!%*?&^._-]).{8,}$/.test(String(value || ""));
}

export function isEmailValid(value) {
  if (!value) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function hashPassword(password, salt) {
  const encoder = new TextEncoder();
  const input = encoder.encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", input);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function findLocalUser(identifier) {
  const value = normalizeUsername(identifier);
  return getUsers().find((user) => user.username === value || normalizeUsername(user.email) === value);
}

export async function registerLocalUser({ username, email, password }) {
  const normalized = normalizeUsername(username);
  const users = getUsers();
  if (users.some((user) => user.username === normalized)) {
    throw new Error("Username sudah digunakan");
  }
  if (email && users.some((user) => normalizeUsername(user.email) === normalizeUsername(email))) {
    throw new Error("Email sudah digunakan");
  }

  const salt = crypto.randomUUID();
  const passwordHash = await hashPassword(password, salt);
  const user = {
    id: crypto.randomUUID(),
    displayName: "",
    username: normalized,
    email: email?.trim() || "",
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  saveUsers([...users, user]);
  return publicUser(user);
}

export async function loginLocalUser(identifier, password) {
  const user = findLocalUser(identifier);
  if (!user) {
    throw new Error("Akun tidak tersedia");
  }
  const passwordHash = await hashPassword(password, user.salt);
  if (passwordHash !== user.passwordHash) {
    throw new Error("Password salah");
  }
  return publicUser(user);
}

export async function updateLocalPassword(userId, password) {
  const users = getUsers();
  const index = users.findIndex((user) => user.id === userId);
  if (index < 0) throw new Error("Akun tidak tersedia");
  const salt = crypto.randomUUID();
  users[index] = {
    ...users[index],
    salt,
    passwordHash: await hashPassword(password, salt),
  };
  saveUsers(users);
}

export function updateLocalProfile(userId, patch) {
  const users = getUsers();
  const index = users.findIndex((user) => user.id === userId);
  if (index < 0) return null;
  users[index] = {
    ...users[index],
    ...patch,
    username: patch.username ? normalizeUsername(patch.username) : users[index].username,
  };
  saveUsers(users);
  return publicUser(users[index]);
}

export function deleteLocalUser(userId) {
  saveUsers(getUsers().filter((user) => user.id !== userId));
}

function publicUser(user) {
  return {
    id: user.id,
    displayName: user.displayName || "",
    username: user.username,
    email: user.email,
  };
}
