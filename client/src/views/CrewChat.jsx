import { useContext, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { socket } from "../socket/socket";
import { socketContext } from "../contexts/initialContext";
import useAuth from "../stores/useAuth";
import { Page, PageHeader, Card, EmptyState } from "../components/Page";
import Avatar from "../components/Avatar";
import Button from "../components/Button";
import Icon from "../components/Icon";
import { controlClass } from "../components/Field";

function formatTime(value) {
    return new Date(value).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
}

// Realtime chat untuk semua skater yang login (Socket.IO)
export default function CrewChat() {
    const [messageSent, setMessageSent] = useState("")
    const [messages, setMessages] = useState([])
    const { isConnected, onlineCount } = useContext(socketContext)
    const user = useAuth((state) => state.user)
    const listRef = useRef(null)

    function handleSubmit(e) {
        e.preventDefault()
        if (!messageSent.trim()) return

        socket.emit("message:new", messageSent)
        setMessageSent("")
    }

    useEffect(() => {
        socket.on("message:history", (history) => {
            setMessages(history)
        })

        socket.on("message:update", (newMessage) => {
            setMessages((current) => {
                return [...current, newMessage]
            })
        })

        // minta history, karena socket bisa saja sudah connect sebelum halaman ini dibuka
        socket.emit("message:load")

        // clean up listener saat pindah halaman (koneksi socket tetap dipegang SocketProvider)
        return () => {
            socket.off("message:history")
            socket.off("message:update")
        }
    }, [])

    // scroll ke pesan paling baru
    useEffect(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" })
    }, [messages])

    return (
        <Page width="max-w-4xl">
            <PageHeader
                eyebrow={isConnected ? `${onlineCount} skaters online` : "Connecting…"}
                title="Crew chat"
                description="Talk to every skater online right now. Plan a session, ask about a spot, or just hype each other up."
            />

            <Card className="flex h-[62vh] min-h-[420px] flex-col overflow-hidden">
                <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
                    {messages.length === 0 ? (
                        <div className="flex h-full items-center justify-center">
                            <EmptyState icon="message" title="No messages yet" description="Say hi and start the conversation." />
                        </div>
                    ) : (
                        <AnimatePresence initial={false}>
                            {messages.map((msg) => {
                                const isMine = msg.from.id === user?.id
                                const name = msg.from.displayName || msg.from.username

                                return (
                                    <motion.div
                                        key={msg.id}
                                        initial={{ opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className={`flex items-end gap-3 ${isMine ? "flex-row-reverse" : ""}`}
                                    >
                                        {!isMine && <Avatar src={msg.from.avatarUrl} name={name} className="size-8 text-[11px]" />}
                                        <div className={`max-w-[75%] ${isMine ? "text-right" : ""}`}>
                                            <p className="mb-1 text-xs text-mute">
                                                {isMine ? "You" : name} · {formatTime(msg.createdAt)}
                                            </p>
                                            <p
                                                className={`inline-block rounded-2xl px-4 py-2.5 text-left text-sm leading-relaxed break-words ${
                                                    isMine ? "rounded-br-md bg-accent text-ink" : "rounded-bl-md bg-panel-2 text-fg"
                                                }`}
                                            >
                                                {msg.message}
                                            </p>
                                        </div>
                                    </motion.div>
                                )
                            })}
                        </AnimatePresence>
                    )}
                </div>

                <form onSubmit={handleSubmit} className="flex gap-3 border-t border-line p-4">
                    <input
                        type="text"
                        value={messageSent}
                        onChange={(e) => setMessageSent(e.target.value)}
                        placeholder={isConnected ? "Type your message…" : "Connecting to the crew…"}
                        disabled={!isConnected}
                        maxLength={500}
                        className={`${controlClass} h-12 flex-1`}
                    />
                    <Button type="submit" size="icon" disabled={!isConnected || !messageSent.trim()} aria-label="Send message">
                        <Icon name="send" className="size-4" />
                    </Button>
                </form>
            </Card>
        </Page>
    )
}
