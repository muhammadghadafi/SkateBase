import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { motion } from "motion/react";
import { SplitText } from "../components/Motion";
import api, { errorMessage } from "../helpers/api";
import useAuth from "../stores/useAuth";
import { toast } from "../helpers/toast";
import { formatDate } from "../helpers/helpers";
import Icon from "../components/Icon";
import Avatar from "../components/Avatar";
import { LogoMark } from "../components/Logo";

const SUGGESTIONS = [
  "Build me a 3-day plan to land my first kickflip",
  "How do I get more pop on my ollie?",
  "I'm scared to drop in. Any tips?",
  "What should I practice as a beginner?",
];

// Training plans from /recommendations/training are stored as JSON messages.
function parsePlan(content) {
  if (typeof content !== "string" || !content.trim().startsWith("{")) return null;
  try {
    const plan = JSON.parse(content);
    return Array.isArray(plan?.weeklyPlan) ? plan : null;
  } catch {
    return null;
  }
}

function PlanList({ title, items }) {
  if (!items?.length) return null;
  return (
    <div>
      <p className="eyebrow mb-1.5">{title}</p>
      <ul className="list-disc space-y-1 pl-4 text-dim marker:text-mute">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function TrainingPlan({ plan }) {
  return (
    <div className="space-y-3">
      <p className="font-display text-2xl">Your training plan</p>
      {plan.weeklyPlan.map((day, i) => (
        <div key={i} className="space-y-3 rounded-lg border border-line bg-ink/40 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-semibold text-fg">{day.day}</p>
            {day.focus && <p className="text-xs font-semibold text-accent">{day.focus}</p>}
          </div>
          <PlanList title="Warm up" items={day.warmUp} />
          <PlanList
            title="Main session"
            items={(day.mainSession || []).map((ex) =>
              [ex.exercise, ex.sets && `${ex.sets} sets`, ex.reps, ex.notes && `— ${ex.notes}`].filter(Boolean).join(" · "),
            )}
          />
          <PlanList title="Cool down" items={day.coolDown} />
          <PlanList title="Safety" items={day.safetyTips} />
        </div>
      ))}
      {plan.progressionNotes && <p className="text-dim"><strong className="text-fg">Progression:</strong> {plan.progressionNotes}</p>}
      {plan.generalAdvice && <p className="text-dim"><strong className="text-fg">Advice:</strong> {plan.generalAdvice}</p>}
    </div>
  );
}

const markdown = {
  p: (props) => <p className="leading-relaxed" {...props} />,
  ul: (props) => <ul className="list-disc space-y-1 pl-5 marker:text-accent" {...props} />,
  ol: (props) => <ol className="list-decimal space-y-1 pl-5 marker:text-mute" {...props} />,
  h1: (props) => <p className="font-bold text-fg" {...props} />,
  h2: (props) => <p className="font-bold text-fg" {...props} />,
  h3: (props) => <p className="font-semibold text-fg" {...props} />,
  strong: (props) => <strong className="font-semibold text-fg" {...props} />,
  a: (props) => <a target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2" {...props} />,
  code: (props) => <code className="rounded bg-ink/60 px-1.5 py-0.5 text-[0.85em]" {...props} />,
};

function Message({ message, user }) {
  if (message.role === "user") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 30 }}
        className="flex origin-bottom-right justify-end gap-3"
      >
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-fg px-4 py-3 whitespace-pre-wrap text-ink sm:max-w-[75%]">
          {message.content}
        </div>
        <Avatar src={user?.avatarUrl} name={user?.displayName || user?.username} className="hidden size-8 text-[11px] sm:flex" />
      </motion.div>
    );
  }
  const plan = parsePlan(message.content);
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.2, 0.75, 0.2, 1] }}
      className="flex gap-3"
    >
      <LogoMark className="size-8 shrink-0" />
      <div className="min-w-0 max-w-[90%] space-y-3 rounded-2xl rounded-tl-md border border-line bg-panel px-4 py-3 text-[15px] text-fg/90 sm:max-w-[80%]">
        {plan ? <TrainingPlan plan={plan} /> : <ReactMarkdown components={markdown}>{message.content}</ReactMarkdown>}
      </div>
    </motion.div>
  );
}

export default function AICoach() {
  const user = useAuth((state) => state.user);
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  const [conversations, setConversations] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  // List riwayat chat di sidebar
  async function fetchConversations() {
    try {
      const { data } = await api.get("/conversations");

      setConversations(data.conversations || []);
    } catch {
      // riwayat cuma pelengkap, chat tetap bisa dipakai
    } finally {
      setLoadingHistory(false);
    }
  }

  useEffect(() => {
    fetchConversations();
  }, []); // fetch sekali saat halaman dibuka

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  // Grow the composer with its content, up to a limit.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  async function send(text = input) {
    const content = text.trim();
    if (!content || sending) return;

    const previous = messages;
    setMessages([...previous, { role: "user", content }]);
    setInput("");
    setSending(true);
    try {
      const { data } = await api.post("/recommendations/chat", {
        message: content,
        history: previous.slice(-20),
        conversationId,
      });
      setConversationId(data.conversationId);
      setMessages((list) => [...list, { role: "assistant", content: data.reply }]);
      fetchConversations();
    } catch (err) {
      setMessages(previous);
      setInput(content);
      toast({ text: errorMessage(err, "The coach couldn't reply. Please try again."), type: "error" });
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  function newChat() {
    setMessages([]);
    setConversationId(null);
    setShowHistory(false);
    inputRef.current?.focus();
  }

  async function openConversation(id) {
    setShowHistory(false);
    try {
      const { data } = await api.get(`/conversations/${id}`);
      setConversationId(id);
      setMessages((data.messages || []).map(({ role, content }) => ({ role, content })));
    } catch (err) {
      toast({ text: errorMessage(err, "Couldn't open that chat."), type: "error" });
    }
  }

  async function deleteConversation(id) {
    if (!window.confirm("Delete this conversation?")) return;
    try {
      await api.delete(`/conversations/${id}`);
      setConversations((list) => list.filter((c) => c.id !== id));
      if (id === conversationId) newChat();
    } catch (err) {
      toast({ text: errorMessage(err, "Couldn't delete the chat."), type: "error" });
    }
  }

  const firstName = (user?.displayName || user?.username || "skater").split(" ")[0];

  return (
    <div className="mx-auto flex h-[calc(100dvh-4rem)] max-w-7xl">
      {/* History sidebar (drawer on mobile) */}
      <aside
        className={`${showHistory ? "fixed inset-x-0 top-16 bottom-0 z-40 flex" : "hidden"} w-full flex-col border-r border-line bg-ink lg:static lg:flex lg:w-72`}
      >
        <div className="p-4">
          <button
            type="button"
            onClick={newChat}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent text-sm font-semibold text-ink transition-colors hover:bg-accent-hover"
          >
            <Icon name="plus" className="size-4" /> New chat
          </button>
        </div>
        <p className="eyebrow px-5 pt-2 pb-3">History</p>
        <div className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
          {loadingHistory && conversations.length === 0 ? (
            [1, 2, 3].map((i) => <div key={i} className="mx-2 my-2 h-10 animate-pulse rounded-lg bg-panel" />)
          ) : conversations.length === 0 ? (
            <p className="px-3 text-sm text-mute">Your chats will appear here.</p>
          ) : (
            conversations.map((c) => (
              <div
                key={c.id}
                className={`group flex items-center rounded-lg transition-colors ${c.id === conversationId ? "bg-panel-2" : "hover:bg-panel"}`}
              >
                <button type="button" onClick={() => openConversation(c.id)} className="min-w-0 flex-1 px-3 py-2.5 text-left">
                  <p className="truncate text-sm">{c.title}</p>
                  <p className="text-xs text-mute">{formatDate(c.updatedAt, { day: "numeric", month: "short" })}</p>
                </button>
                <button
                  type="button"
                  onClick={() => deleteConversation(c.id)}
                  aria-label={`Delete "${c.title}"`}
                  className="mr-1.5 flex size-8 items-center justify-center rounded-md text-mute opacity-100 transition hover:bg-danger/10 hover:text-danger lg:opacity-0 lg:group-hover:opacity-100 lg:focus:opacity-100"
                >
                  <Icon name="trash" className="size-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Chat */}
      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-line px-5 py-3 lg:hidden">
          <button type="button" onClick={() => setShowHistory((v) => !v)} className="flex items-center gap-2 text-sm text-dim">
            <Icon name={showHistory ? "x" : "menu"} className="size-4" /> History
          </button>
          <button type="button" onClick={newChat} className="flex items-center gap-1.5 text-sm font-semibold text-accent">
            <Icon name="plus" className="size-4" /> New
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-3xl px-5 py-10">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center pt-6 text-center sm:pt-16">
                <motion.div animate={{ y: [0, -10, 0], rotate: [0, -6, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}>
                  <LogoMark className="size-16" />
                </motion.div>
                <SplitText
                  key={firstName}
                  lines={[`Hey ${firstName},`, { text: "let's skate.", className: "text-accent" }]}
                  className="mt-6 font-display text-5xl sm:text-7xl"
                />
                <p className="mt-3 max-w-md text-dim">
                  Your AI coach knows your skill level and favorite tricks. Ask for tips, drills, or a full training plan.
                </p>
                <div className="mt-10 grid w-full gap-3 sm:grid-cols-2">
                  {SUGGESTIONS.map((s, i) => (
                    <motion.button
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 + i * 0.08, duration: 0.5, ease: [0.2, 0.75, 0.2, 1] }}
                      whileHover={{ y: -3 }}
                      key={s}
                      type="button"
                      onClick={() => send(s)}
                      className="group flex items-center justify-between gap-3 rounded-xl border border-line bg-panel p-4 text-left text-sm transition-colors hover:border-line-strong hover:bg-panel-2"
                    >
                      {s}
                      <Icon name="arrowUpRight" className="size-4 text-mute transition-colors group-hover:text-accent" />
                    </motion.button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {messages.map((m, i) => (
                  <Message key={i} message={m} user={user} />
                ))}
                {sending && (
                  <div className="flex gap-3">
                    <LogoMark className="size-8 shrink-0" />
                    <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-line bg-panel px-4 py-4">
                      {[0, 150, 300].map((delay) => (
                        <span key={delay} className="size-2 animate-bounce rounded-full bg-dim" style={{ animationDelay: `${delay}ms` }} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-line bg-ink px-5 py-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-line bg-panel p-2 transition-colors focus-within:border-line-strong"
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              maxLength={2000}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="Ask your coach anything…"
              aria-label="Message"
              className="max-h-44 flex-1 resize-none bg-transparent px-3 py-2.5 text-[15px] placeholder:text-mute focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-ink transition-colors hover:bg-accent-hover disabled:bg-panel-2 disabled:text-mute"
            >
              <Icon name="send" className="size-4" />
            </button>
          </form>
          <p className="mt-2 text-center text-[11px] text-mute">
            AI advice can be wrong. Always wear protection and skate within your limits.
          </p>
        </div>
      </section>
    </div>
  );
}
