"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const empty = { title: "", authors: "", publisher: "", isbn: "", edition: "", year: "",
                category: "", language: "", pages: "", callNumber: "" };

export default function AddBibForm() {
  const router = useRouter();
  const [f, setF] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function submit() {
    setBusy(true);
    const res = await fetch("/api/librarian/bibs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(f),
    });
    const data = await res.json();
    setBusy(false);
    setMsg({ text: data.message ?? data.error, ok: res.ok });
    if (res.ok) { setF(empty); router.refresh(); }
  }

  const input = "border rounded px-3 py-2 text-gray-900 w-full";
  return (
    <div className="border rounded-lg p-4 bg-white space-y-3">
      <h2 className="font-semibold">Add a title</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input className={input} placeholder="Title *" value={f.title} onChange={set("title")} />
        <input className={input} placeholder="Authors * (comma separated)" value={f.authors} onChange={set("authors")} />
        <input className={input} placeholder="Publisher *" value={f.publisher} onChange={set("publisher")} />
        <input className={input} placeholder="ISBN" value={f.isbn} onChange={set("isbn")} />
        <input className={input} placeholder="Edition" value={f.edition} onChange={set("edition")} />
        <input className={input} placeholder="Publication year" value={f.year} onChange={set("year")} />
        <input className={input} placeholder="Subject / category" value={f.category} onChange={set("category")} />
        <input className={input} placeholder="Language (default English)" value={f.language} onChange={set("language")} />
        <input className={input} placeholder="Pages" value={f.pages} onChange={set("pages")} />
        <input className={input} placeholder="Call number" value={f.callNumber} onChange={set("callNumber")} />
      </div>
      <button onClick={submit} disabled={busy} className="bg-blue-600 text-white rounded px-4 py-2 disabled:opacity-50">
        {busy ? "Saving..." : "Add title"}
      </button>
      {msg && <p className={msg.ok ? "text-green-700" : "text-red-600"}>{msg.text}</p>}
    </div>
  );
}
