"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { signIn, useSession } from "@/lib/session";
import { baseInputClass, submitButtonClass } from "../styles";

const inputClass = `${baseInputClass} w-full`;

/** A demo sign-in form: any email and password are accepted. */
export function LoginForm() {
  const router = useRouter();
  const { status } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Someone who is already signed in goes straight into the app.
  useEffect(() => {
    if (status === "authenticated") router.replace("/");
  }, [status, router]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    signIn(email.trim());
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <label className="block space-y-1">
        <span className="text-sm font-medium text-zinc-800">Email</span>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={inputClass}
        />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium text-zinc-800">Password</span>
        <input
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={inputClass}
        />
      </label>
      <button type="submit" className={submitButtonClass}>
        Sign in
      </button>
      <p className="text-center text-xs text-muted">Demo only: any email and password will work.</p>
    </form>
  );
}
