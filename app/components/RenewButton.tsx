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
    <div>
      <button onClick={renew} disabled={busy}
              className="text-sm bg-blue-600 text-white rounded px-3 py-1 disabled:opacity-50">
        Renew
      </button>
      {msg && <p className="text-xs mt-1 text-gray-700">{msg}</p>}
    </div>
  );
}
