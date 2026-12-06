import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { sql } from "@/lib/db";
import CirculationForms from "@/app/components/CirculationForms";

export const dynamic = "force-dynamic";

export default async function Circulation() {
  const s = await getSession();
  if (!s || s.role !== "librarian") redirect("/login");

  const loans = await sql`
    SELECT l.loan_id, m.erp_id, m.full_name, b.accession_no, bb.title,
           to_char(l.issue_date, 'YYYY-MM-DD') AS issued,
           to_char(l.due_date, 'YYYY-MM-DD') AS due,
           (l.due_date < CURRENT_DATE) AS overdue
    FROM loan l
    JOIN library_member m ON m.member_id = l.member_id
    JOIN book b ON b.book_id = l.book_id
    JOIN bib bb ON bb.bib_id = b.bib_id
    WHERE l.return_date IS NULL
    ORDER BY l.due_date`;

  return (
    <main className="max-w-4xl mx-auto p-8 space-y-6 text-gray-900">
      <Link href="/librarian" className="text-sm underline text-gray-600">← Back</Link>
      <h1 className="text-2xl font-bold">Circulation desk</h1>
      <CirculationForms />

      <h2 className="text-lg font-semibold">Books currently out</h2>
      {loans.length === 0 ? (
        <p className="text-gray-600">No books are currently issued.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border">
            <thead className="bg-gray-100 text-left">
              <tr>
                <th className="p-2">Member</th><th className="p-2">Book</th>
                <th className="p-2">Accession</th><th className="p-2">Issued</th>
                <th className="p-2">Due</th>
              </tr>
            </thead>
            <tbody>
              {loans.map((l) => (
                <tr key={l.loan_id} className="border-t">
                  <td className="p-2">{l.full_name} ({l.erp_id})</td>
                  <td className="p-2">{l.title}</td>
                  <td className="p-2">{l.accession_no}</td>
                  <td className="p-2">{l.issued}</td>
                  <td className={`p-2 ${l.overdue ? "text-red-600 font-medium" : ""}`}>
                    {l.due}{l.overdue ? " (overdue)" : ""}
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
