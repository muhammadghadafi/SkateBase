import { createContext } from 'react'

// initial skeleton, dipakai untuk destructuring useContext(socketContext)
export const socketContext = createContext({
    isConnected: false,
    onlineCount: 0
})
