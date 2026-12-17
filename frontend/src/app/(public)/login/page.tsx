import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Sign in | Prelegal",
};

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6 rounded-lg border-t-4 border-accent bg-white p-8 shadow-lg">
        <header className="space-y-1 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Prelegal</p>
          <h1 className="text-2xl font-semibold text-navy">Sign in</h1>
          <p className="text-sm text-zinc-500">Draft legal agreements from trusted templates.</p>
        </header>
        <LoginForm />
      </div>
    </main>
  );
}
