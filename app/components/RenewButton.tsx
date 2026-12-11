"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RenewButton({ loanId }: { loanId: number }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function renew() {
    setBusy(true);
    const res = await fetch("/api/member/renew", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ loanId }),
    });
    const data = await res.json();
    setBusy(false);
    setMsg(data.message ?? data.error);
    if (res.ok) router.refresh();
  }

  return (
    <div className="flex flex-col items-end">
      <button
        onClick={renew}
        disabled={busy}
        className="rounded-lg bg-amber-950 px-4 py-1.5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-black focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "Renewing..." : "Renew"}
      </button>
      {msg && <p className="mt-1 max-w-[12rem] text-xs text-amber-900">{msg}</p>}
    </div>
  );
}

