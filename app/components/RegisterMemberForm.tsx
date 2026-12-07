"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Cat = { category_name: string; member_type: string };

export default function RegisterMemberForm({ categories }: { categories: Cat[] }) {
  const router = useRouter();
  const [f, setF] = useState({
    category: categories[0]?.category_name ?? "", erpId: "", fullName: "", email: "",
    phone: "", password: "", program: "", batchYear: "",
    department: "", designation: "", contractEnd: "",
  });
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const type = categories.find((c) => c.category_name === f.category)?.member_type;
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.value });

  async function submit() {
    setBusy(true);
    const res = await fetch("/api/librarian/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(f),
    });
    const data = await res.json();
    setBusy(false);
    setMsg({ text: data.message ?? data.error, ok: res.ok });
    if (res.ok) {
      setF({ ...f, erpId: "", fullName: "", email: "", phone: "", password: "",
             program: "", batchYear: "", department: "", designation: "", contractEnd: "" });
      router.refresh();
    }
  }

  const input = "border rounded px-3 py-2 text-gray-900 w-full";
  return (
    <div className="border rounded-lg p-4 bg-white space-y-3">
      <h2 className="font-semibold">Register a member</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <select className={input} value={f.category} onChange={set("category")}>
          {categories.map((c) => (
            <option key={c.category_name} value={c.category_name}>{c.category_name}</option>
          ))}
        </select>
        <input className={input} placeholder="ERP ID (also the login)" value={f.erpId} onChange={set("erpId")} />
        <input className={input} placeholder="Full name" value={f.fullName} onChange={set("fullName")} />
        <input className={input} placeholder="Email" value={f.email} onChange={set("email")} />
        <input className={input} placeholder="Phone" value={f.phone} onChange={set("phone")} />
        <input className={input} type="password" placeholder="Initial password (min 8 chars)"
               value={f.password} onChange={set("password")} />

        {type === "Student" && (
          <>
            <input className={input} placeholder="Program (e.g. BSCS)" value={f.program} onChange={set("program")} />
            <input className={input} placeholder="Batch year" value={f.batchYear} onChange={set("batchYear")} />
          </>
        )}
        {(type === "Faculty" || type === "Staff") && (
          <>
            <input className={input} placeholder="Department" value={f.department} onChange={set("department")} />
            <input className={input} placeholder="Designation" value={f.designation} onChange={set("designation")} />
          </>
        )}
        {f.category === "Visiting Faculty" && (
          <label className="text-sm text-gray-700">
            Contract end date
            <input className={input} type="date" value={f.contractEnd} onChange={set("contractEnd")} />
          </label>
        )}
      </div>
      <button onClick={submit} disabled={busy}
              className="bg-blue-600 text-white rounded px-4 py-2 disabled:opacity-50">
        {busy ? "Saving..." : "Register"}
      </button>
      {msg && <p className={msg.ok ? "text-green-700" : "text-red-600"}>{msg.text}</p>}
    </div>
  );
}
