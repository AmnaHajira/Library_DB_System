"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PayFineButton({ fineId }: { fineId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function pay() {
    setBusy(true);
    setErr("");
    const res = await fetch("/api/librarian/fines/pay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fineId }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setErr(data.error);
    router.refresh();
  }

  return (
    <div className="flex flex-col items-end">
      <button
        onClick={pay}
        disabled={busy}
        className="rounded-lg bg-amber-950 px-4 py-1.5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-black focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "Saving..." : "Mark paid"}
      </button>
      {err && <p className="mt-1 max-w-[12rem] text-xs font-medium text-red-700">{err}</p>}
    </div>
  );
}
