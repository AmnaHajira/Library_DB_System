"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AddCopyForm({ bibId }: { bibId: number }) {
  const router = useRouter();
  const [acc, setAcc] = useState("");
  const [shelf, setShelf] = useState("");
  const [price, setPrice] = useState("");
  const [isRef, setIsRef] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  async function submit() {
    setBusy(true);
    const res = await fetch("/api/librarian/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bibId, accessionNo: acc, shelf, price, isReference: isRef }),
    });
    const data = await res.json();
    setBusy(false);
    setMsg({ text: data.message ?? data.error, ok: res.ok });
    if (res.ok) { setAcc(""); setShelf(""); setPrice(""); setIsRef(false); router.refresh(); }
  }

  const input =
    "rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-sm text-amber-950 placeholder:text-amber-700/60 focus:border-amber-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400";

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input className={input} placeholder="Accession no" value={acc} onChange={(e) => setAcc(e.target.value)} />
        <input className={input} placeholder="Shelf" value={shelf} onChange={(e) => setShelf(e.target.value)} />
        <input className={`${input} w-24`} placeholder="Price" value={price} onChange={(e) => setPrice(e.target.value)} />
        <label className="flex items-center gap-2 text-sm font-medium text-amber-950">
          <input
            type="checkbox"
            className="h-4 w-4 accent-amber-950"
            checked={isRef}
            onChange={(e) => setIsRef(e.target.checked)}
          />
          Reference
        </label>
        <button
          onClick={submit}
          disabled={busy}
          className="rounded-lg bg-amber-950 px-4 py-1.5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-black focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? "Adding..." : "Add copy"}
        </button>
      </div>
      {msg && (
        <p
          className={`inline-block rounded-md px-2 py-1 text-xs font-medium ${
            msg.ok ? "bg-green-100 text-green-800" : "bg-red-100 text-red-700"
          }`}
        >
          {msg.text}
        </p>
      )}
    </div>
  );
}
