const PREFIX = "sprint_";
export const storage = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) {
      console.warn(`Could not read ${key} from storage.`, error);
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Could not save ${key} to storage.`, error);
      return false;
    }
  },
  remove(key) {
    localStorage.removeItem(PREFIX + key);
  }
};
