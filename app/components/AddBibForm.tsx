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

  const input =
    "w-full rounded-lg border border-amber-300 bg-white px-4 py-2.5 text-amber-950 placeholder:text-amber-700/60 focus:border-amber-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400";

  return (
    <div className="space-y-4 rounded-xl bg-white p-5 shadow-md sm:p-6">
      <h2 className="text-xl font-semibold text-amber-950">Add a title</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
      <div className="flex flex-wrap items-center gap-4">
        <button
          onClick={submit}
          disabled={busy}
          className="rounded-lg bg-amber-950 px-5 py-2.5 font-semibold text-white shadow-md transition-colors hover:bg-black focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? "Saving..." : "Add title"}
        </button>
        {msg && (
          <p
            className={`rounded-lg px-3 py-2 text-sm font-medium ${
              msg.ok ? "bg-green-100 text-green-800" : "bg-red-100 text-red-700"
            }`}
          >
            {msg.text}
          </p>
        )}
      </div>
    </div>
  );
}
