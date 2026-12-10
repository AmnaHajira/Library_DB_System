"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ActionButton({
  url, method = "POST", body, label, confirmText, className = "bg-blue-600",
}: {
  url: string; method?: string; body: object; label: string;
  confirmText?: string; className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  async function run() {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setBusy(false);
    setMsg({ text: data.message ?? data.error, ok: res.ok });
    if (res.ok) router.refresh();
  }

  return (
    <div>
      <button onClick={run} disabled={busy}
              className={`text-sm text-white rounded px-3 py-1 disabled:opacity-50 ${className}`}>
        {label}
      </button>
      {msg && <p className={`text-xs mt-1 ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.text}</p>}
    </div>
  );
}
