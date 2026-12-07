"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PayFineButton({ fineId }: { fineId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function pay() {
    setBusy(true);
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
    <div>
      <button onClick={pay} disabled={busy}
              className="text-sm bg-green-600 text-white rounded px-3 py-1 disabled:opacity-50">
        Mark paid
      </button>
      {err && <p className="text-xs text-red-600">{err}</p>}
    </div>
  );
}
