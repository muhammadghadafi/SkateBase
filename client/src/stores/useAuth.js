import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

const TOKEN_KEY = "skatebase_token"
const USER_KEY = "skatebase_user"

function readUser() {
    try {
        return JSON.parse(localStorage.getItem(USER_KEY)) || null
    } catch {
        return null
    }
}

// Session user yang login. Dipakai di banyak component: useAuth((state) => state.user)
const useAuth = create(
    devtools((set) => ({
        token: localStorage.getItem(TOKEN_KEY),
        user: readUser(),

        // payload { access_token, user } dari endpoint register / login / google
        login: ({ access_token, user }) => {
            localStorage.setItem(TOKEN_KEY, access_token)
            localStorage.setItem(USER_KEY, JSON.stringify(user))
            set({ token: access_token, user }, false, "auth/login")
        },

        setUser: (user) => {
            localStorage.setItem(USER_KEY, JSON.stringify(user))
            set({ user }, false, "auth/setUser")
        },

        logout: () => {
            localStorage.removeItem(TOKEN_KEY)
            localStorage.removeItem(USER_KEY)
            set({ token: null, user: null }, false, "auth/logout")
        },
    }), { name: "auth" })
)

export default useAuth
