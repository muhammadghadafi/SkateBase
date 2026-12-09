import { useEffect, useState } from "react"
import { socketContext } from "./initialContext"
import { socket } from "../socket/socket"
import useAuth from "../stores/useAuth"
import { toast } from "../helpers/toast"

// Satu koneksi socket untuk seluruh app. Status koneksi & jumlah online dibagikan lewat context
export default function SocketProvider({ children }) {
    const token = useAuth((state) => state.token)
    const [isConnected, setIsConnected] = useState(false)
    const [onlineCount, setOnlineCount] = useState(0)

    useEffect(() => {
        function handleConnect() {
            setIsConnected(true)
        }

        function handleDisconnect() {
            setIsConnected(false)
        }

        function handleOnline(count) {
            setOnlineCount(count)
        }

        // ada spot baru dari skater lain
        function handleSpotCreated(spot) {
            if (spot.createdBy === useAuth.getState().user?.id) return
            toast({ text: `New spot just dropped: ${spot.name}` })
        }

        // ngeset auth buat socketnya, server baca dari socket.handshake.auth
        socket.auth = { token }

        // connect manual supaya auth sudah ke-set sebelum connect
        socket.connect()

        socket.on("connect", handleConnect)
        socket.on("disconnect", handleDisconnect)
        socket.on("online:update", handleOnline)
        socket.on("spot:created", handleSpotCreated)

        // clean up supaya ga ada memory leak, connect ulang kalau user login / logout
        // off(event, handler) -> hanya lepas listener milik provider ini
        return () => {
            socket.off("connect", handleConnect)
            socket.off("disconnect", handleDisconnect)
            socket.off("online:update", handleOnline)
            socket.off("spot:created", handleSpotCreated)
            socket.disconnect()
        }
    }, [token])

    return (
        <>
            <socketContext.Provider value={{ isConnected, onlineCount }}>
                {children}
            </socketContext.Provider>
        </>
    )
}
