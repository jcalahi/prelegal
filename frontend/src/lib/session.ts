"use client";

import { useSyncExternalStore } from "react";

/**
 * The signed-in user's session.
 *
 * For now this is a fake sign-in: any email and password are accepted and only the email is
 * kept, in localStorage. Components use only this module, so real authentication against the
 * backend (HAP-8) can replace it without touching them.
 */
export interface Session {
  email: string;
}

export type SessionStatus = "loading" | "authenticated" | "unauthenticated";

const STORAGE_KEY = "prelegal.session";
const CHANGE_EVENT = "prelegal:session";

export function signIn(email: string): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ email } satisfies Session));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function signOut(): void {
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void): () => void {
  // "storage" covers other tabs; CHANGE_EVENT covers this one.
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/**
 * The stored string is the snapshot: strings compare by value, so renders stay stable.
 * Browsers that block storage (some privacy modes) throw on access; treat that as signed out.
 */
function getSnapshot(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}
/** On the server (and during prerendering) the session is not known yet. */
const getServerSnapshot = () => undefined;

function parse(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (value && typeof value === "object" && typeof (value as Session).email === "string") {
      return { email: (value as Session).email };
    }
  } catch {
    // Treat unreadable data as signed out.
  }
  return null;
}

export function useSession(): { session: Session | null; status: SessionStatus } {
  const raw = useSyncExternalStore<string | null | undefined>(subscribe, getSnapshot, getServerSnapshot);
  if (raw === undefined) return { session: null, status: "loading" };
  const session = parse(raw);
  return { session, status: session ? "authenticated" : "unauthenticated" };
}
