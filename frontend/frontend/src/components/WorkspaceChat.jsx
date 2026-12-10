import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { disconnectSocket, getSocket } from "../socket.js";

const WorkspaceChat = ({ workspace, onClose }) => {
    const { user } = useAuth();
    const token = localStorage.getItem("token");
    const [messages, setMessages] = useState([]);
    const [draft, setDraft] = useState("");
    const [connection, setConnection] = useState(token ? "Connecting" : "Offline");
    const [error, setError] = useState(token ? "" : "Sign in again to use workspace chat.");
    const [sending, setSending] = useState(false);
    const socketRef = useRef(null);
    const messageListRef = useRef(null);

    useEffect(() => {
        if (!token) return undefined;

        const socket = getSocket(token);
        socketRef.current = socket;

        const handleConnect = () => {
            setConnection("Joining");
            socket.timeout(5000).emit("join_workspace", { workspaceId: workspace._id }, (timeoutError, response) => {
                if (timeoutError) {
                    setConnection("Offline");
                    setError("Could not join the chat. Check your connection and try again.");
                    return;
                }
                if (!response?.ok) {
                    setConnection("Offline");
                    setError(response?.error || "Could not join this workspace chat.");
                    return;
                }
                setError("");
                setConnection("Live");
            });
        };
        const handleMessage = (message) => {
            setMessages((current) => [...current, message]);
        };
        const handleAccessRevoked = (event) => {
            setConnection("Offline");
            setError(event?.message || "Your workspace access has ended.");
            socket.disconnect();
        };
        const handleDisconnect = () => setConnection("Offline");
        const handleConnectError = () => {
            setConnection("Offline");
            setError("Unable to connect to workspace chat.");
        };

        socket.on("connect", handleConnect);
        socket.on("workspace_message", handleMessage);
        socket.on("workspace_access_revoked", handleAccessRevoked);
        socket.on("disconnect", handleDisconnect);
        socket.on("connect_error", handleConnectError);
        socket.connect();

        return () => {
            socket.off("connect", handleConnect);
            socket.off("workspace_message", handleMessage);
            socket.off("workspace_access_revoked", handleAccessRevoked);
            socket.off("disconnect", handleDisconnect);
            socket.off("connect_error", handleConnectError);
            disconnectSocket(socket);
            socketRef.current = null;
        };
    }, [token, workspace._id]);

    useEffect(() => {
        messageListRef.current?.scrollTo({
            top: messageListRef.current.scrollHeight,
            behavior: "smooth",
        });
    }, [messages]);

    const sendMessage = (event) => {
        event.preventDefault();
        const text = draft.trim();
        if (!text || connection !== "Live" || sending || !socketRef.current) return;

        setError("");
        setSending(true);
        socketRef.current.timeout(5000).emit("workspace_message", { text }, (timeoutError, response) => {
            setSending(false);
            if (timeoutError) {
                setError("Message wasn’t sent. Please try again.");
            } else if (!response?.ok) {
                setError(response?.error || "Message wasn’t sent. Please try again.");
            } else {
                setDraft("");
            }
        });
    };

    return (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-3 sm:p-6" onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
        }}>
            <section role="dialog" aria-modal="true" aria-labelledby="workspace-chat-title" className="flex h-[min(680px,90vh)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#C5CEDB] bg-white shadow-2xl">
                <header className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
                    <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B7791F]">Workspace chat</p>
                        <h2 id="workspace-chat-title" className="mt-1 truncate text-lg font-bold text-[#1F3A5F]">{workspace.name}</h2>
                        <p className="mt-0.5 text-xs text-slate-500">Live messages · not saved after you leave</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                        <span className={`flex items-center gap-1.5 text-xs font-semibold ${connection === "Live" ? "text-emerald-700" : "text-slate-500"}`} aria-live="polite">
                            <span className={`size-2 rounded-full ${connection === "Live" ? "bg-emerald-500" : "bg-slate-300"}`} />
                            {connection}
                        </span>
                        <button type="button" onClick={onClose} aria-label="Close workspace chat" className="grid size-9 place-items-center rounded-lg text-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-[#C8963E]">
                            ×
                        </button>
                    </div>
                </header>

                <div ref={messageListRef} role="log" aria-label="Workspace messages" aria-live="polite" className="flex-1 space-y-4 overflow-y-auto bg-[#F7F9FC] px-4 py-5 sm:px-6">
                    {messages.length === 0 ? (
                        <div className="grid h-full place-items-center text-center">
                            <div>
                                <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#E4EBF3] text-[#1F3A5F]" aria-hidden="true">
                                    <svg viewBox="0 0 24 24" fill="none" className="size-6" stroke="currentColor" strokeWidth="1.7">
                                        <path d="M5 5.75A1.75 1.75 0 0 1 6.75 4h10.5A1.75 1.75 0 0 1 19 5.75v8.5A1.75 1.75 0 0 1 17.25 16H11l-4.5 4v-4h-.75A1.75 1.75 0 0 1 4 14.25v-8.5A1.75 1.75 0 0 1 5.75 4Z" strokeLinejoin="round" />
                                    </svg>
                                </div>
                                <p className="mt-3 font-semibold text-[#1F3A5F]">Start the conversation</p>
                                <p className="mt-1 text-sm text-slate-500">Messages from connected workspace members will appear here.</p>
                            </div>
                        </div>
                    ) : messages.map((message) => {
                        const isOwnMessage = message.userId === user?.id;
                        return (
                            <article key={message.id} className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}>
                                <div className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[75%] ${isOwnMessage ? "rounded-br-md bg-[#1F3A5F] text-white" : "rounded-bl-md border border-[#E1E7EF] bg-white text-slate-800"}`}>
                                    <div className={`flex items-baseline gap-3 ${isOwnMessage ? "text-blue-100" : "text-slate-500"}`}>
                                        <span className={`text-xs font-semibold ${isOwnMessage ? "text-white" : "text-[#1F3A5F]"}`}>{isOwnMessage ? "You" : message.userName}</span>
                                        <time className="text-[10px]" dateTime={message.createdAt}>
                                            {new Date(message.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                                        </time>
                                    </div>
                                    <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-5">{message.text}</p>
                                </div>
                            </article>
                        );
                    })}
                </div>

                <form onSubmit={sendMessage} className="border-t border-slate-100 bg-white p-4 sm:px-5">
                    {error && <p className="mb-2 text-sm text-[#9B2C2C]" role="alert">{error}</p>}
                    <div className="flex items-end gap-2">
                        <label className="min-w-0 flex-1">
                            <span className="sr-only">Write a message</span>
                            <textarea
                                value={draft}
                                onChange={(event) => setDraft(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" && !event.shiftKey) {
                                        event.preventDefault();
                                        event.currentTarget.form.requestSubmit();
                                    }
                                }}
                                maxLength={2000}
                                rows={2}
                                placeholder="Write a message…"
                                disabled={connection !== "Live"}
                                className="max-h-32 min-h-11 w-full resize-y rounded-xl border border-[#C5CEDB] px-3 py-2.5 text-sm focus:outline-2 focus:outline-[#C8963E] disabled:bg-slate-50"
                            />
                        </label>
                        <button type="submit" disabled={!draft.trim() || connection !== "Live" || sending} className="h-11 shrink-0 rounded-xl bg-[#1F3A5F] px-4 text-sm font-semibold text-white hover:bg-[#294c78] disabled:cursor-not-allowed disabled:opacity-50">
                            {sending ? "Sending…" : "Send"}
                        </button>
                    </div>
                    <p className="mt-2 text-[11px] text-slate-400">Enter to send · Shift + Enter for a new line</p>
                </form>
            </section>
        </div>
    );
};

export default WorkspaceChat;