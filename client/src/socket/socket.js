import { io } from "socket.io-client"
import { socketUrl } from "../constants/baseUrl"

// autoConnect false -> supaya bisa set socket.auth dulu sebelum connect (lihat SocketProvider)
export const socket = io(socketUrl, {
    autoConnect: false
})
