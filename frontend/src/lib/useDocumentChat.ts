"use client";

import { useEffect, useRef, useState } from "react";
import { ApiError, postJson } from "./api";
import { todayIso } from "./dates";
import type { Values } from "./documents/types";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatResponse {
  reply: string;
  /** The id of the chosen document, or null while the assistant is still finding out. */
  document: string | null;
  values: Values;
}

const FALLBACK_ERROR = "Something went wrong. Please try again.";

/**
 * A conversation with the AI assistant that chooses a document and fills it in.
 *
 * Each turn sends the whole conversation, the chosen document (null before one is chosen) and its
 * values to POST /api/chat, which answers with the assistant's reply, the document (which the
 * assistant may have chosen or switched) and its complete updated values. They are applied together.
 */
export function useDocumentChat({ greeting }: { greeting: string }) {
  const firstMessages = (): ChatMessage[] => [{ role: "assistant", content: greeting }];

  const [messages, setMessages] = useState<ChatMessage[]>(firstMessages);
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [values, setValues] = useState<Values>({});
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
      const response = await postJson<ChatResponse>(
        "/api/chat",
        { messages: history, document: documentId, values, today: todayIso() },
        controller.signal,
      );
      setMessages([...history, { role: "assistant", content: response.reply }]);
      setDocumentId(response.document);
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
    setDocumentId(null);
    setValues({});
    setPending(false);
    setError(null);
  }

  return { messages, documentId, values, pending, error, send, retry, reset };
}
