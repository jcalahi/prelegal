"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { signOut, useSession } from "@/lib/session";

/**
 * Shows the signed-in part of the app, with a header holding the user's email and a
 * sign-out link. Visitors who are not signed in are sent to the login page.
 */
export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { session, status } = useSession();

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login/");
  }, [status, router]);

  // Render nothing until the session is known, so signed-out visitors never see the app.
  if (!session) return null;

  function handleSignOut() {
    signOut();
    router.replace("/login/");
  }

  return (
    <>
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b-2 border-accent bg-navy px-6 text-white">
        <span className="text-sm font-semibold uppercase tracking-wider">Prelegal</span>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-zinc-300">{session.email}</span>
          <button type="button" onClick={handleSignOut} className="font-medium text-white underline-offset-4 hover:underline">
            Sign out
          </button>
        </div>
      </header>
      <div className="flex flex-1 flex-col">{children}</div>
    </>
  );
}
