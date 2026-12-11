"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setLoading(true);
    setError("");
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return setError(data.error);
    router.push(data.role === "librarian" ? "/librarian" : "/member");
    router.refresh();
  }

  const input =
    "w-full rounded-lg border border-amber-300 bg-white px-4 py-2.5 text-amber-950 placeholder:text-amber-700/60 focus:border-amber-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400";

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-900 p-6 text-amber-950">
      <div className="w-full max-w-sm space-y-5 rounded-2xl bg-white p-8 shadow-xl">
        <div className="space-y-1 text-center">
          <h1 className="text-3xl font-bold">Library Login</h1>
          <p className="text-sm text-amber-900">
            Sign in to access your library account.
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="username" className="text-sm font-semibold">
              ERP ID or username
            </label>
            <input
              id="username"
              className={input}
              placeholder="Enter your ERP ID or username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="password" className="text-sm font-semibold">
              Password
            </label>
            <input
              id="password"
              className={input}
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            />
          </div>
        </div>

        {error && (
          <p className="rounded-lg bg-red-100 px-3 py-2 text-sm font-medium text-red-700">
            {error}
          </p>
        )}

        <button
          onClick={handleLogin}
          disabled={loading}
          className="w-full rounded-lg bg-amber-950 px-5 py-2.5 font-semibold text-white shadow-md transition-colors hover:bg-black focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </div>
    </main>
  );
}
