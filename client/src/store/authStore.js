import { create } from "zustand";

const TOKEN_KEY = "skatebase_token";
const USER_KEY = "skatebase_user";

function readUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY)) || null;
  } catch {
    return null;
  }
}

/** Session state. Components read it with selectors, e.g. useAuthStore((s) => s.user). */
const useAuthStore = create((set) => ({
  token: localStorage.getItem(TOKEN_KEY),
  user: readUser(),

  /** Store the { access_token, user } payload returned by the auth endpoints. */
  login: ({ access_token, user }) => {
    localStorage.setItem(TOKEN_KEY, access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    set({ token: access_token, user });
  },

  setUser: (user) => {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    set({ user });
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    set({ token: null, user: null });
  },
}));

export default useAuthStore;
