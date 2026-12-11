"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CirculationForms() {
  const router = useRouter();
  const [erpId, setErpId] = useState("");
  const [issueAcc, setIssueAcc] = useState("");
  const [returnAcc, setReturnAcc] = useState("");
  const [otherAcc, setOtherAcc] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  async function submit(url: string, body: object) {
    setBusy(true);
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setBusy(false);
    setMsg({ text: data.message ?? data.error, ok: res.ok });
    if (res.ok) router.refresh();
  }

  const input =
    "rounded-lg border border-amber-300 bg-white px-4 py-2.5 text-amber-950 placeholder:text-amber-700/60 focus:border-amber-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400";
  const btn =
    "rounded-lg bg-amber-950 px-5 py-2.5 font-semibold text-white shadow-md transition-colors hover:bg-black focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 disabled:cursor-not-allowed disabled:opacity-50";
  const card = "space-y-4 rounded-xl bg-white p-5 shadow-md sm:p-6";
  const heading = "text-xl font-semibold text-amber-950";

  return (
    <div className="space-y-6">
      {msg && (
        <p
          className={`rounded-lg px-4 py-3 font-medium shadow-md ${
            msg.ok ? "bg-green-100 text-green-800" : "bg-red-100 text-red-700"
          }`}
        >
          {msg.text}
        </p>
      )}

      <div className={card}>
        <h2 className={heading}>Issue a book</h2>
        <div className="flex flex-wrap gap-3">
          <input
            className={input}
            placeholder="Member ERP ID"
            value={erpId}
            onChange={(e) => setErpId(e.target.value)}
          />
          <input
            className={input}
            placeholder="Accession no (e.g. ACC-0001)"
            value={issueAcc}
            onChange={(e) => setIssueAcc(e.target.value)}
          />
          <button
            className={btn}
            disabled={busy}
            onClick={() => submit("/api/librarian/issue", { erpId, accessionNo: issueAcc })}
          >
            Issue
          </button>
        </div>
      </div>

      <div className={card}>
        <h2 className={heading}>Return a book</h2>
        <div className="flex flex-wrap gap-3">
          <input
            className={input}
            placeholder="Accession no"
            value={returnAcc}
            onChange={(e) => setReturnAcc(e.target.value)}
          />
          <button
            className={btn}
            disabled={busy}
            onClick={() => submit("/api/librarian/return", { accessionNo: returnAcc })}
          >
            Return
          </button>
        </div>
      </div>

      <div className={card}>
        <h2 className={heading}>Renew, or report lost / damaged</h2>
        <div className="flex flex-wrap gap-3">
          <input
            className={input}
            placeholder="Accession no"
            value={otherAcc}
            onChange={(e) => setOtherAcc(e.target.value)}
          />
          <button
            className={btn}
            disabled={busy}
            onClick={() => submit("/api/librarian/renew", { accessionNo: otherAcc })}
          >
            Renew
          </button>
          <button
            className={btn}
            disabled={busy}
            onClick={() => submit("/api/librarian/lost", { accessionNo: otherAcc, kind: "Lost" })}
          >
            Lost
          </button>
          <button
            className={btn}
            disabled={busy}
            onClick={() => submit("/api/librarian/lost", { accessionNo: otherAcc, kind: "Damaged" })}
          >
            Damaged
          </button>
        </div>
      </div>
    </div>
  );
}
