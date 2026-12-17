"use client";

import { useEffect, useRef, useState } from "react";
import { ApiError, postJson } from "./api";
import { todayIso } from "./dates";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatResponse<V> {
  reply: string;
  values: V;
}

const FALLBACK_ERROR = "Something went wrong. Please try again.";

/**
 * A conversation with the AI assistant that fills in a document.
 *
 * Each turn sends the whole conversation and the current document values to POST /api/chat,
 * which answers with the assistant's reply and the complete updated values. The reply and the
 * document update are applied together.
 */
export function useDocumentChat<V>({ greeting, initialValues }: { greeting: string; initialValues: V }) {
  const firstMessages = (): ChatMessage[] => [{ role: "assistant", content: greeting }];

  const [messages, setMessages] = useState<ChatMessage[]>(firstMessages);
  const [values, setValues] = useState<V>(initialValues);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The request in flight, so starting over (or leaving the page) can cancel it.
  const inFlight = useRef<AbortController | null>(null);

  useEffect(() => () => inFlight.current?.abort(), []);

  /** Asks the assistant to answer a conversation that ends with the user's message. */
  async function requestReply(history: ChatMessage[]) {
    const controller = new AbortController();
    inFlight.current = controller;
    setPending(true);
    setError(null);
    try {
      const response = await postJson<ChatResponse<V>>(
        "/api/chat",
        { messages: history, values, today: todayIso() },
        controller.signal,
      );
      setMessages([...history, { role: "assistant", content: response.reply }]);
      setValues(response.values);
    } catch (cause) {
      if (controller.signal.aborted) return;
      console.error(cause);
      setError(cause instanceof ApiError ? cause.message : FALLBACK_ERROR);
    } finally {
      if (inFlight.current === controller) {
        inFlight.current = null;
        setPending(false);
      }
    }
  }

  function send(text: string) {
    const content = text.trim();
    if (!content || pending) return;
    const history: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(history);
    void requestReply(history);
  }

  /** Asks again after an error. The user's last message is still the end of the conversation. */
  function retry() {
    if (!pending && error) void requestReply(messages);
  }

  /** Clears the conversation and the document, cancelling any reply still on its way. */
  function reset() {
    inFlight.current?.abort();
    inFlight.current = null;
    setMessages(firstMessages());
    setValues(initialValues);
    setPending(false);
    setError(null);
  }

  return { messages, values, pending, error, send, retry, reset };
}
