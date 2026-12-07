"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CirculationForms() {
  const router = useRouter();
  const [erpId, setErpId] = useState("");
  const [issueAcc, setIssueAcc] = useState("");
  const [returnAcc, setReturnAcc] = useState("");
  const [otherAcc, setOtherAcc] = useState("");
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  async function submit(url: string, body: object) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setMsg({ text: data.message ?? data.error, ok: res.ok });
    if (res.ok) router.refresh();
  }

  const input = "border rounded px-3 py-2 text-gray-900";
  return (
    <div className="space-y-6">
      <div className="border rounded-lg p-4 bg-white space-y-3">
        <h2 className="font-semibold">Issue a book</h2>
        <div className="flex gap-2 flex-wrap">
          <input className={input} placeholder="Member ERP ID" value={erpId}
                 onChange={(e) => setErpId(e.target.value)} />
          <input className={input} placeholder="Accession no (e.g. ACC-0001)" value={issueAcc}
                 onChange={(e) => setIssueAcc(e.target.value)} />
          <button className="bg-blue-600 text-white rounded px-4"
                  onClick={() => submit("/api/librarian/issue", { erpId, accessionNo: issueAcc })}>
            Issue
          </button>
        </div>
      </div>

      <div className="border rounded-lg p-4 bg-white space-y-3">
        <h2 className="font-semibold">Return a book</h2>
        <div className="flex gap-2 flex-wrap">
          <input className={input} placeholder="Accession no" value={returnAcc}
                 onChange={(e) => setReturnAcc(e.target.value)} />
          <button className="bg-green-600 text-white rounded px-4"
                  onClick={() => submit("/api/librarian/return", { accessionNo: returnAcc })}>
            Return
          </button>
        </div>
      </div>

      <div className="border rounded-lg p-4 bg-white space-y-3">
        <h2 className="font-semibold">Renew, or report lost / damaged</h2>
        <div className="flex gap-2 flex-wrap">
          <input className={input} placeholder="Accession no" value={otherAcc}
                 onChange={(e) => setOtherAcc(e.target.value)} />
          <button className="bg-blue-600 text-white rounded px-4"
                  onClick={() => submit("/api/librarian/renew", { accessionNo: otherAcc })}>
            Renew
          </button>
          <button className="bg-orange-600 text-white rounded px-4"
                  onClick={() => submit("/api/librarian/lost", { accessionNo: otherAcc, kind: "Lost" })}>
            Lost
          </button>
          <button className="bg-red-600 text-white rounded px-4"
                  onClick={() => submit("/api/librarian/lost", { accessionNo: otherAcc, kind: "Damaged" })}>
            Damaged
          </button>
        </div>
      </div>

      {msg && <p className={msg.ok ? "text-green-700" : "text-red-600"}>{msg.text}</p>}
    </div>
  );
}
