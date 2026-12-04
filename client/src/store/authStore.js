/**
 * authStore — lightweight store for authentication state.
 *
 * Persists the JWT and user profile in localStorage so state survives page
 * reloads. Components import the functions below instead of touching
 * localStorage directly, keeping auth concerns in one place.
 */
const TOKEN_KEY = 'skatebase_token';
const USER_KEY = 'skatebase_user';

const authStore = {
  getToken() {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(TOKEN_KEY);
  },

  setToken(token) {
    if (typeof localStorage === 'undefined') return;
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  },

  getUser() {
    if (typeof localStorage === 'undefined') return null;
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  setUser(user) {
    if (typeof localStorage === 'undefined') return;
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  },

  isAuthenticated() {
    return !!this.getToken();
  },

  clear() {
    this.setToken(null);
    this.setUser(null);
  },
};

export default authStore;