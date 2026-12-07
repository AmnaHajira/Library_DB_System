import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { sql } from "@/lib/db";
import RenewButton from "@/app/components/RenewButton";

export const dynamic = "force-dynamic";

export default async function MyLoans() {
  const s = await getSession();
  if (!s || s.memberId === null) redirect("/login");

  const current = await sql`
    SELECT l.loan_id, bb.title, b.accession_no, l.renewal_count,
           to_char(l.issue_date, 'YYYY-MM-DD') AS issued,
           to_char(l.due_date, 'YYYY-MM-DD') AS due,
           (l.due_date < CURRENT_DATE) AS overdue
    FROM loan l
    JOIN book b ON b.book_id = l.book_id
    JOIN bib bb ON bb.bib_id = b.bib_id
    WHERE l.member_id = ${s.memberId} AND l.return_date IS NULL
    ORDER BY l.due_date`;

  const history = await sql`
    SELECT l.loan_id, bb.title, l.status,
           to_char(l.issue_date, 'YYYY-MM-DD') AS issued,
           to_char(l.return_date, 'YYYY-MM-DD') AS returned
    FROM loan l
    JOIN book b ON b.book_id = l.book_id
    JOIN bib bb ON bb.bib_id = b.bib_id
    WHERE l.member_id = ${s.memberId} AND l.return_date IS NOT NULL
    ORDER BY l.return_date DESC, l.loan_id DESC
    LIMIT 50`;

  const fines = await sql`
    SELECT f.fine_id, bb.title, f.reason, f.amount, f.paid_status,
           to_char(f.issued_on, 'YYYY-MM-DD') AS issued_on
    FROM v_fine_detail f
    JOIN loan l ON l.loan_id = f.loan_id
    JOIN book b ON b.book_id = l.book_id
    JOIN bib bb ON bb.bib_id = b.bib_id
    WHERE f.member_id = ${s.memberId}
    ORDER BY f.fine_id DESC`;

  const unpaid = fines
    .filter((f) => f.paid_status === "Unpaid")
    .reduce((sum, f) => sum + Number(f.amount), 0);

  const th = "p-2 text-left";
  return (
    <main className="max-w-4xl mx-auto p-8 space-y-8 text-gray-900">
      <Link href="/member" className="text-sm underline text-gray-600">← Back</Link>
      <h1 className="text-2xl font-bold">My Loans</h1>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Currently borrowed</h2>
        {current.length === 0 ? (
          <p className="text-gray-600">You have no books out.</p>
        ) : (
          <table className="w-full text-sm border">
            <thead className="bg-gray-100">
              <tr><th className={th}>Title</th><th className={th}>Accession</th>
                  <th className={th}>Issued</th><th className={th}>Due</th>
                  <th className={th}>Renewals</th><th className={th}></th></tr>
            </thead>
            <tbody>
              {current.map((l) => (
                <tr key={l.loan_id} className="border-t">
                  <td className="p-2">{l.title}</td>
                  <td className="p-2">{l.accession_no}</td>
                  <td className="p-2">{l.issued}</td>
                  <td className={`p-2 ${l.overdue ? "text-red-600 font-medium" : ""}`}>
                    {l.due}{l.overdue ? " (overdue)" : ""}
                  </td>
                  <td className="p-2">{l.renewal_count}</td>
                  <td className="p-2"><RenewButton loanId={l.loan_id} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Fines</h2>
        <p className="text-sm">Unpaid total: <b>Rs. {unpaid}</b></p>
        {fines.length === 0 ? (
          <p className="text-gray-600">No fines.</p>
        ) : (
          <table className="w-full text-sm border">
            <thead className="bg-gray-100">
              <tr><th className={th}>Title</th><th className={th}>Reason</th>
                  <th className={th}>Amount</th><th className={th}>Date</th>
                  <th className={th}>Status</th></tr>
            </thead>
            <tbody>
              {fines.map((f) => (
                <tr key={f.fine_id} className="border-t">
                  <td className="p-2">{f.title}</td>
                  <td className="p-2">{f.reason}</td>
                  <td className="p-2">Rs. {Number(f.amount)}</td>
                  <td className="p-2">{f.issued_on}</td>
                  <td className={`p-2 ${f.paid_status === "Unpaid" ? "text-red-600" : "text-green-700"}`}>
                    {f.paid_status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Borrowing history</h2>
        {history.length === 0 ? (
          <p className="text-gray-600">No past loans yet.</p>
        ) : (
          <table className="w-full text-sm border">
            <thead className="bg-gray-100">
              <tr><th className={th}>Title</th><th className={th}>Issued</th>
                  <th className={th}>Returned</th><th className={th}>Outcome</th></tr>
            </thead>
            <tbody>
              {history.map((l) => (
                <tr key={l.loan_id} className="border-t">
                  <td className="p-2">{l.title}</td>
                  <td className="p-2">{l.issued}</td>
                  <td className="p-2">{l.returned}</td>
                  <td className="p-2">{l.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
