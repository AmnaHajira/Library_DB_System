"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ActionButton({
  url,
  method = "POST",
  body,
  label,
  confirmText,
  className = "bg-amber-950 hover:bg-black",
}: {
  url: string;
  method?: string;
  body: object;
  label: string;
  confirmText?: string;
  className?: string;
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
    <div className="flex flex-col items-end">
      <button
        onClick={run}
        disabled={busy}
        className={`rounded-lg px-4 py-1.5 text-sm font-semibold text-white shadow-md transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      >
        {busy ? "Please wait..." : label}
      </button>
      {msg && (
        <p
          className={`mt-1 max-w-[12rem] text-xs font-medium ${
            msg.ok ? "text-green-800" : "text-red-700"
          }`}
        >
          {msg.text}
        </p>
      )}
    </div>
  );
}
