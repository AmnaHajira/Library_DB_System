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

  const input =
    "w-full rounded-lg border border-amber-300 bg-white px-4 py-2.5 text-amber-950 placeholder:text-amber-700/60 focus:border-amber-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400";

  return (
    <div className="space-y-4 rounded-xl bg-white p-5 shadow-md sm:p-6">
      <h2 className="text-xl font-semibold text-amber-950">Register a member</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
          <label className="space-y-1 text-sm font-semibold text-amber-950">
            Contract end date
            <input className={`${input} font-normal`} type="date" value={f.contractEnd} onChange={set("contractEnd")} />
          </label>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button
          onClick={submit}
          disabled={busy}
          className="rounded-lg bg-amber-950 px-5 py-2.5 font-semibold text-white shadow-md transition-colors hover:bg-black focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? "Saving..." : "Register"}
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
