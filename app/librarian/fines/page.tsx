import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { sql } from "@/lib/db";
import PayFineButton from "@/app/components/PayFineButton";

export const dynamic = "force-dynamic";

export default async function Fines() {
  const s = await getSession();
  if (!s || s.role !== "librarian") redirect("/login");

  const fines = await sql`
    SELECT f.fine_id, f.full_name, f.erp_id, f.reason, f.amount, f.paid_status,
           bb.title, c.member_type,
           to_char(f.issued_on, 'YYYY-MM-DD') AS issued_on,
           to_char(f.paid_on, 'YYYY-MM-DD') AS paid_on
    FROM v_fine_detail f
    JOIN loan l ON l.loan_id = f.loan_id
    JOIN book b ON b.book_id = l.book_id
    JOIN bib bb ON bb.bib_id = b.bib_id
    JOIN library_member m ON m.member_id = f.member_id
    JOIN member_category c ON c.category_id = m.category_id
    ORDER BY (f.paid_on IS NOT NULL), f.fine_id DESC`;

  const unpaidTotal = fines
    .filter((f) => f.paid_status === "Unpaid")
    .reduce((sum, f) => sum + Number(f.amount), 0);

  const th = "p-2 text-left";
  return (
    <main className="max-w-5xl mx-auto p-8 space-y-6 text-gray-900">
      <Link href="/librarian" className="text-sm underline text-gray-600">← Back</Link>
      <h1 className="text-2xl font-bold">Fines</h1>
      <p className="text-sm">Total unpaid: <b>Rs. {unpaidTotal}</b></p>

      {fines.length === 0 ? (
        <p className="text-gray-600">No fines recorded.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border">
            <thead className="bg-gray-100">
              <tr>
                <th className={th}>Member</th><th className={th}>Book</th>
                <th className={th}>Reason</th><th className={th}>Amount</th>
                <th className={th}>Recovered from</th><th className={th}>Date</th>
                <th className={th}>Status</th><th className={th}></th>
              </tr>
            </thead>
            <tbody>
              {fines.map((f) => (
                <tr key={f.fine_id} className="border-t">
                  <td className="p-2">{f.full_name} ({f.erp_id})</td>
                  <td className="p-2">{f.title}</td>
                  <td className="p-2">{f.reason}</td>
                  <td className="p-2">Rs. {Number(f.amount)}</td>
                  <td className="p-2">{f.member_type === "Student" ? "Student account" : "Salary"}</td>
                  <td className="p-2">{f.issued_on}</td>
                  <td className={`p-2 ${f.paid_status === "Unpaid" ? "text-red-600" : "text-green-700"}`}>
                    {f.paid_status}{f.paid_on ? ` (${f.paid_on})` : ""}
                  </td>
                  <td className="p-2">
                    {f.paid_status === "Unpaid" && <PayFineButton fineId={f.fine_id} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
