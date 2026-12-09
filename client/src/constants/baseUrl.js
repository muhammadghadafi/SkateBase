// Development: Vite proxy /api & /socket.io ke localhost:3000 (lihat vite.config.js)
// Production: Vercel proxy /api ke server AWS (lihat vercel.json)
const baseUrl = import.meta.env.VITE_API_BASE || "/api"

// Socket.IO tidak bisa lewat proxy Vercel, jadi di production butuh URL server langsung
export const socketUrl = import.meta.env.VITE_SOCKET_URL || undefined

export default baseUrl
