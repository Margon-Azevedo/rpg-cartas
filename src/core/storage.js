import { validateState } from "./state.js";

export const STORAGE_KEY = "rpg-cartas:v2";

export function saveState(state, key = STORAGE_KEY) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadState(key = STORAGE_KEY) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return validateState(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function clearState(key = STORAGE_KEY) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
