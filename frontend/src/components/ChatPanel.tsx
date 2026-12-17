"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { ChatMessage } from "@/lib/useDocumentChat";
import { baseInputClass } from "./styles";

/** The longest message the backend accepts (backend/app/api/chat.py). */
const MAX_MESSAGE_LENGTH = 4000;

interface ChatPanelProps {
  messages: ChatMessage[];
  pending: boolean;
  error: string | null;
  onSend: (text: string) => void;
  onRetry: () => void;
  onReset: () => void;
}

/** The conversation with the AI assistant: messages, a typing indicator, and a message box. */
export function ChatPanel({ messages, pending, error, onSend, onRetry, onReset }: ChatPanelProps) {
  const [draft, setDraft] = useState("");
  const logRef = useRef<HTMLDivElement>(null);

  // Keep the newest message in view. Scrolls the message list only: scrollIntoView would also
  // move the page, pulling phone users away from the preview.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, pending, error]);

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (!draft.trim() || pending) return;
    onSend(draft);
    setDraft("");
  }

  // Enter sends; Shift+Enter starts a new line.
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <section aria-label="Chat with the assistant" className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Assistant</h2>
        <button
          type="button"
          onClick={onReset}
          disabled={messages.length <= 1 && !pending}
          className="text-sm font-medium text-primary hover:underline disabled:cursor-default disabled:text-zinc-400 disabled:no-underline"
        >
          Start over
        </button>
      </div>

      <div ref={logRef} role="log" aria-live="polite" className="min-h-0 flex-1 space-y-3 overflow-y-auto rounded-md bg-zinc-50 p-3">
        {messages.map((message, index) => (
          <div key={index} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
            <p
              className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm ${
                message.role === "user" ? "bg-primary text-white" : "bg-white text-zinc-900 ring-1 ring-zinc-200"
              }`}
            >
              {message.content}
            </p>
          </div>
        ))}

        {pending && (
          <div className="flex justify-start" aria-label="The assistant is typing">
            <span className="flex gap-1 rounded-lg bg-white px-3 py-3 ring-1 ring-zinc-200">
              {[0, 150, 300].map((delay) => (
                <span
                  key={delay}
                  className="size-1.5 animate-bounce rounded-full bg-zinc-400"
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </span>
          </div>
        )}

        {error && (
          <div role="alert" className="flex items-center justify-between gap-3 text-sm text-red-600">
            <span>{error}</span>
            <button type="button" onClick={onRetry} className="shrink-0 font-medium underline">
              Retry
            </button>
          </div>
        )}
      </div>

      <form onSubmit={submit} className="flex items-end gap-2">
        <textarea
          rows={2}
          maxLength={MAX_MESSAGE_LENGTH}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type your answer…"
          aria-label="Your message"
          className={`${baseInputClass} flex-1 resize-none`}
        />
        <button
          type="submit"
          disabled={pending || !draft.trim()}
          className="rounded-md bg-secondary px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-secondary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Send
        </button>
      </form>
    </section>
  );
}
