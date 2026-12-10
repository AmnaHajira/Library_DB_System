"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AddCopyForm({ bibId }: { bibId: number }) {
  const router = useRouter();
  const [acc, setAcc] = useState("");
  const [shelf, setShelf] = useState("");
  const [price, setPrice] = useState("");
  const [isRef, setIsRef] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  async function submit() {
    const res = await fetch("/api/librarian/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bibId, accessionNo: acc, shelf, price, isReference: isRef }),
    });
    const data = await res.json();
    setMsg({ text: data.message ?? data.error, ok: res.ok });
    if (res.ok) { setAcc(""); setShelf(""); setPrice(""); setIsRef(false); router.refresh(); }
  }

  const input = "border rounded px-2 py-1 text-sm text-gray-900";
  return (
    <div className="space-y-1">
      <div className="flex gap-2 flex-wrap items-center">
        <input className={input} placeholder="Accession no" value={acc} onChange={(e) => setAcc(e.target.value)} />
        <input className={input} placeholder="Shelf" value={shelf} onChange={(e) => setShelf(e.target.value)} />
        <input className={`${input} w-24`} placeholder="Price" value={price} onChange={(e) => setPrice(e.target.value)} />
        <label className="text-sm flex items-center gap-1">
          <input type="checkbox" checked={isRef} onChange={(e) => setIsRef(e.target.checked)} /> Reference
        </label>
        <button onClick={submit} className="text-sm bg-blue-600 text-white rounded px-3 py-1">Add copy</button>
      </div>
      {msg && <p className={`text-xs ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.text}</p>}
    </div>
  );
}
