import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import ReactMarkdown from "react-markdown";
import api from "@/lib/api";
import Button from "@/components/Button";
import Icon from "@/components/Icon";

const INPUT = "w-full rounded-lg border border-slate-700/70 bg-[#17232e] px-4 py-3 text-sm text-slate-100 outline-none focus:!border-slate-400 focus:!outline-none focus:!ring-0 focus:!shadow-none resize-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

function tryParsePlan(content) {
  if (typeof content !== "string") return null;
  const trimmed = content.trim();
  if (!trimmed.startsWith("{")) return null;
  try {
    const obj = JSON.parse(trimmed);
    if (obj && Array.isArray(obj.weeklyPlan)) return obj;
    return null;
  } catch {
    return null;
  }
}

function renderPlan(plan) {
  return (
    <div className="space-y-4">
      <h3 className="text-base font-bold text-text">Training Plan</h3>
      {plan.weeklyPlan.map((day, idx) => (
        <div key={idx} className="rounded-xl border border-skate-border bg-skate-surface p-4 sm:p-5">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-semibold text-text">{day.day}</h4>
            {day.focus && <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Focus: {day.focus}</span>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-1">Warm Up</p>
              <ul className="text-sm text-text-secondary space-y-1 list-disc list-inside">
                {(day.warmUp || []).map((item, i) => (<li key={i}>{item}</li>))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-1">Cool Down</p>
              <ul className="text-sm text-text-secondary space-y-1 list-disc list-inside">
                {(day.coolDown || []).map((item, i) => (<li key={i}>{item}</li>))}
              </ul>
            </div>
          </div>
          <div className="mb-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-1">Main Session</p>
            <ul className="text-sm text-text-secondary space-y-1 list-disc list-inside">
              {(day.mainSession || []).map((ex, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-slate-300 font-bold">•</span>
                  <span>{ex.exercise}</span>{ex.sets ? ` — ${ex.sets} sets` : ""}{ex.reps ? `, ${ex.reps}` : ""}
                  {ex.notes && <span className="block text-xs text-text-muted mt-0.5">» {ex.notes}</span>}
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-black/20 rounded-lg p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-1">Safety Tips</p>
            <ul className="text-sm text-text-secondary space-y-1 list-disc list-inside">
              {(day.safetyTips || []).map((item, i) => (<li key={i}>{item}</li>))}
            </ul>
          </div>
        </div>
      ))}
      {plan.progressionNotes && <p className="text-sm text-text-secondary"><span className="font-semibold text-text">Progression: </span>{plan.progressionNotes}</p>}
      {plan.generalAdvice && <p className="text-sm text-text-secondary"><span className="font-semibold text-text">Advice: </span>{plan.generalAdvice}</p>}
    </div>
  );
}

export default function AIRecommendations() {
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [error, setError] = useState("");
  const scrollRef = useRef(null);
  const navigate = useNavigate();

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await api.get("/conversations");
      setConversations(data.conversations || []);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    (async () => {
      await loadConversations();
    })();
  }, [loadConversations]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, chatLoading]);

  async function sendMessage(raw) {
    const text = (raw ?? chatInput).trim();
    if (!text || chatLoading) return;
    const nextMessages = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setChatInput("");
    setChatLoading(true);
    setError("");
    try {
      const { data } = await api.post("/recommendations/chat", {
        message: text,
        history: nextMessages.slice(0, -1),
        conversationId: activeConversationId,
      });
      if (!activeConversationId && data.conversationId) setActiveConversationId(data.conversationId);
      setMessages([...nextMessages, { role: "assistant", content: data.reply }]);
      loadConversations();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to get a reply.");
    } finally {
      setChatLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function resetChat() {
    setMessages([]);
    setChatInput("");
    setError("");
    setActiveConversationId(null);
  }

  async function openConversation(id) {
    try {
      const { data } = await api.get(`/conversations/${id}`);
      setActiveConversationId(id);
      setMessages((data.messages || []).map((m) => ({ role: m.role, content: m.content })));
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to open conversation.");
    }
  }

  async function deleteConversation(id) {
    if (!window.confirm("Delete this conversation?")) return;
    try {
      await api.delete(`/conversations/${id}`);
      if (activeConversationId === id) resetChat();
      loadConversations();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete conversation.");
    }
  }

  return (
    <div className="min-h-screen bg-[#17232e] px-6 py-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate("/")}>
            <Icon name="chevronLeft" className="w-4 h-4 mr-1.5" /> Back
          </Button>
        </div>
        <h1 className="font-display text-4xl font-bold text-text mb-2">AI Coach</h1>
        <p className="text-text-muted text-sm mb-10">Your Personal Skateboarding Coach</p>

        <div className="rounded-2xl border border-slate-700/70 bg-[#10191f] p-6 sm:p-8 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">Chat</p>
              <p className="text-sm text-text-secondary">Ask your AI Coach anything...</p>
            </div>
            <Button variant="ghost" onClick={resetChat} className="text-xs px-3 py-1.5">New Chat</Button>
          </div>

          {conversations.length > 0 && (
            <div className="mb-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">History</p>
              {conversations.map((c) => (
                <div key={c.id} className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${activeConversationId === c.id ? "border-slate-400 bg-slate-400/10" : "border-skate-border bg-skate-surface-2"}`}>
                  <button type="button" onClick={() => openConversation(c.id)} className="flex-1 text-left min-w-0">
                    <p className="text-sm text-text truncate">{c.title}</p>
                    <p className="text-[11px] text-text-muted">{new Date(c.updatedAt).toLocaleString()}</p>
                  </button>
                  <button type="button" onClick={() => deleteConversation(c.id)} className="text-xs text-red-400 hover:text-red-300 px-2 py-1">Delete</button>
                </div>
              ))}
            </div>
          )}

          <div ref={scrollRef} className="max-h-96 overflow-y-auto space-y-3 mb-4 pr-1">
            {messages.length === 0 && !chatLoading && (
              <p className="text-sm text-text-muted text-center py-6">Chat with your skateboarding coach. Ask anything or request a training plan.</p>
            )}
            {messages.map((m, i) => {
              const plan = m.role === "assistant" ? tryParsePlan(m.content) : null;
              return (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${m.role === "user" ? "bg-slate-200 text-[#17232e] whitespace-pre-wrap" : "bg-skate-surface-2 text-text border border-skate-border"}`}>
                    {m.role === "user" ? m.content : plan ? renderPlan(plan) : (
                      <div className="space-y-2 leading-relaxed">
                        <ReactMarkdown
                          components={{
                            h1: ({ children }) => <h1 className="text-base font-bold text-text mt-2 mb-1">{children}</h1>,
                            h2: ({ children }) => <h2 className="text-sm font-bold text-text mt-2 mb-1">{children}</h2>,
                            h3: ({ children }) => <h3 className="text-sm font-semibold text-text mt-2 mb-1">{children}</h3>,
                            p: ({ children }) => <p className="text-sm text-text-secondary">{children}</p>,
                            ul: ({ children }) => <ul className="list-disc list-inside text-sm text-text-secondary space-y-1">{children}</ul>,
                            ol: ({ children }) => <ol className="list-decimal list-inside text-sm text-text-secondary space-y-1">{children}</ol>,
                            li: ({ children }) => <li className="text-sm text-text-secondary">{children}</li>,
                            strong: ({ children }) => <strong className="font-bold text-text">{children}</strong>,
                            em: ({ children }) => <em className="italic text-text-secondary">{children}</em>,
                            code: ({ children }) => <code className="bg-black/30 text-slate-300 px-1 py-0.5 rounded text-xs">{children}</code>,
                            pre: ({ children }) => <pre className="bg-black/30 rounded-lg p-3 overflow-x-auto text-xs text-text-secondary">{children}</pre>,
                            a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer" className="text-slate-300 hover:underline">{children}</a>,
                          }}
                        >
                          {m.content}
                        </ReactMarkdown>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {chatLoading && (
              <div className="flex justify-start">
                <div className="max-w-[85%] rounded-2xl px-4 py-2.5 text-sm bg-skate-surface-2 text-text border border-skate-border">
                  <span className="inline-flex gap-1">
                    <span className="w-2 h-2 rounded-full bg-slate-300 animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-2 h-2 rounded-full bg-slate-300 animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-2 h-2 rounded-full bg-slate-300 animate-bounce" style={{ animationDelay: "300ms" }} />
                  </span>
                </div>
              </div>
            )}
          </div>

          {error && <div className="rounded-lg border border-red-900/50 bg-red-900/10 p-3 text-red-300 text-sm mb-3">{error}</div>}

          <div className="flex items-end gap-2">
            <textarea
              rows="1"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask your AI Coach anything..."
              className={`${INPUT} h-11 flex-1`}
              style={{
                outline: "none",
                boxShadow: "none",
                caretColor: "#cbd5e1",
              }}
            />
            <Button onClick={() => sendMessage()} loading={chatLoading} className="px-4">
              <Icon name="send" className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}