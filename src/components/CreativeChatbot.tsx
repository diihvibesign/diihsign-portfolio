import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  X,
  Zap,
  Compass,
} from "lucide-react";

interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  latencyMs?: number;
}

interface CreativeChatbotProps {
  isOpen: boolean;
  onToggle: (open: boolean) => void;
  initialPrompt?: string | null;
  onConsumedInitialPrompt?: () => void;
}

const STARTER_PROMPTS = [
  "Recommend a package for paid Meta ads",
  "Outline a 5-slide carousel for a skincare brand",
  "Tighten an ad headline for higher CTR",
];

const INITIAL_GREETING: ChatMessage = {
  id: "welcome",
  role: "model",
  text: "Hello — I’m the Studio Advisor for Diihsign. Ask about packages, turnaround times, or share your brand to map out an ad creative or 5-slide carousel.",
};

export function CreativeChatbot({
  isOpen,
  onToggle,
  initialPrompt,
  onConsumedInitialPrompt,
}: CreativeChatbotProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_GREETING]);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<"fast" | "strategy">("fast");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const threadRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (isOpen && initialPrompt) {
      setInput(initialPrompt);
      onConsumedInitialPrompt?.();
    }
  }, [isOpen, initialPrompt, onConsumedInitialPrompt]);

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || streaming) return;

    setError(null);
    setInput("");

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: content,
    };
    const modelMsgId = `m-${Date.now() + 1}`;
    const historyToSend = messages
      .filter((m) => m.id !== "welcome")
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: modelMsgId, role: "model", text: "" },
    ]);
    setStreaming(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: content,
          history: historyToSend,
          mode,
        }),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.error || "Unable to respond right now.");
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Stream unavailable.");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const event of events) {
          const line = event.trim();
          if (!line.startsWith("data:")) continue;
          const payload = JSON.parse(line.slice(5).trim()) as {
            delta?: string;
            done?: boolean;
            latencyMs?: number;
            error?: string;
          };

          if (payload.error) {
            throw new Error(payload.error);
          }

          if (payload.delta) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === modelMsgId
                  ? { ...m, text: m.text + payload.delta }
                  : m
              )
            );
          }

          if (payload.done && payload.latencyMs) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === modelMsgId
                  ? { ...m, latencyMs: payload.latencyMs }
                  : m
              )
            );
          }
        }
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Connection error. Please retry.";
      setError(msg);
      setMessages((prev) =>
        prev.filter((m) => !(m.id === modelMsgId && m.text.trim() === ""))
      );
    } finally {
      setStreaming(false);
    }
  };

  const resetChat = () => {
    setMessages([INITIAL_GREETING]);
    setError(null);
  };

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => onToggle(true)}
          aria-label="Open Studio Advisor"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[var(--v)] hover:bg-[#6A3DE8] text-white text-sm font-semibold shadow-[0_14px_34px_-8px_rgba(122,77,245,0.65)] transition-transform duration-150 hover:-translate-y-0.5 active:scale-95 cursor-pointer whitespace-nowrap"
        >
          <MessageSquare className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">Studio Advisor</span>
        </button>
      )}

      <AnimatePresence>
        {isOpen && (
          <motion.aside
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Diihsign Studio Advisor"
            className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[390px] h-[520px] max-h-[82vh] z-50 rounded-2xl overflow-hidden bg-[var(--surface-card)] text-[var(--ink)] border border-[var(--line)] shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="px-4 py-3.5 bg-[var(--surface)] border-b border-[var(--line)] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-display text-base font-bold leading-tight truncate">
                  Studio Advisor
                </p>
                <p className="text-[11px] text-[var(--mute)] truncate">
                  <span className="text-[#7a4df5] font-semibold">Diih</span>
                  <span className="text-[var(--ink)]">sign</span> · Creative Brief &amp; Rates
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={resetChat}
                  title="Reset conversation"
                  aria-label="Reset conversation"
                  className="w-8 h-8 rounded-lg hover:bg-black/6 dark:hover:bg-white/10 text-[var(--mute)] hover:text-[var(--ink)] inline-flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggle(false)}
                  aria-label="Close advisor"
                  className="w-8 h-8 rounded-lg hover:bg-black/6 dark:hover:bg-white/10 text-[var(--mute)] hover:text-[var(--ink)] inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Mode Switch */}
            <div className="px-4 py-2 border-b border-[var(--line)] flex items-center justify-between gap-2">
              <span className="text-[11px] text-[var(--mute)]">
                Response mode
              </span>
              <div className="inline-flex items-center p-0.5 rounded-lg bg-black/5 dark:bg-white/8 text-[11px]">
                <button
                  type="button"
                  onClick={() => setMode("fast")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    mode === "fast"
                      ? "bg-[var(--v)] text-white"
                      : "text-[var(--mute)]"
                  }`}
                >
                  <Zap className="w-3 h-3" />
                  <span>Fast</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode("strategy")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    mode === "strategy"
                      ? "bg-[var(--v)] text-white"
                      : "text-[var(--mute)]"
                  }`}
                >
                  <Compass className="w-3 h-3" />
                  <span>Strategic</span>
                </button>
              </div>
            </div>

            {/* Scrollable Thread */}
            <div
              ref={threadRef}
              className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === "user"
                        ? "bg-[var(--v)] text-white rounded-br-sm"
                        : "bg-[var(--surface)] text-[var(--ink)] rounded-bl-sm"
                    }`}
                  >
                    {msg.text || (
                      <span className="inline-flex items-center gap-1.5 text-xs opacity-70">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Thinking...
                      </span>
                    )}
                  </div>
                  {msg.latencyMs && (
                    <span className="mt-1 text-[10px] font-mono-tabular text-[var(--mute)]">
                      {(msg.latencyMs / 1000).toFixed(2)}s
                    </span>
                  )}
                </div>
              ))}

              {messages.length === 1 && !streaming && (
                <div className="pt-2 space-y-1.5">
                  <p className="text-[11px] text-[var(--mute)]">Quick asks:</p>
                  <div className="flex flex-col gap-1.5">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        className="text-left px-3 py-2 rounded-xl border border-[var(--line)] hover:border-[var(--v)] text-xs text-[var(--ink)] transition-colors cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {error && (
                <p className="text-xs text-rose-500 px-1">{error}</p>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="p-3 border-t border-[var(--line)] flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={streaming}
                placeholder="Ask about packages, briefs or hooks..."
                className="flex-1 px-3.5 py-2.5 text-sm rounded-xl bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--v)]"
              />
              <button
                type="submit"
                disabled={streaming || !input.trim()}
                aria-label="Send message"
                className="w-10 h-10 rounded-xl bg-[var(--v)] hover:bg-[#6A3DE8] disabled:opacity-45 text-white inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                {streaming ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
