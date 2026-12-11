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

  const th = "p-3 text-left font-semibold";
  const row = "border-t border-amber-100 odd:bg-white even:bg-amber-50";
  const tableWrap = "overflow-x-auto rounded-lg border border-amber-200";

  return (
    <main className="min-h-screen bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-900 p-6 sm:p-10 text-amber-950">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Top bar: title on the left, back button on the right */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold sm:text-4xl">My loans</h1>
          <Link
            href="/member"
            className="rounded-lg bg-amber-950 px-5 py-2.5 font-semibold text-white shadow-md transition-colors hover:bg-black focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
          >
            ← Back to home
          </Link>
        </header>

        {/* Currently borrowed */}
        <section className="rounded-xl bg-white p-5 shadow-md sm:p-6">
          <h2 className="mb-4 text-xl font-semibold">Currently borrowed</h2>
          {current.length === 0 ? (
            <p className="text-amber-900">You have no books out.</p>
          ) : (
            <div className={tableWrap}>
              <table className="w-full text-sm">
                <thead className="bg-amber-950 text-white">
                  <tr>
                    <th className={th}>Title</th>
                    <th className={th}>Accession</th>
                    <th className={th}>Issued</th>
                    <th className={th}>Due</th>
                    <th className={th}>Renewals</th>
                    <th className={th}>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {current.map((l) => (
                    <tr key={l.loan_id} className={row}>
                      <td className="p-3">{l.title}</td>
                      <td className="p-3">{l.accession_no}</td>
                      <td className="p-3">{l.issued}</td>
                      <td
                        className={`p-3 ${
                          l.overdue ? "font-semibold text-red-700" : ""
                        }`}
                      >
                        {l.due}
                        {l.overdue ? " (overdue)" : ""}
                      </td>
                      <td className="p-3">{l.renewal_count}</td>
                      <td className="p-3 text-right">
                        <RenewButton loanId={l.loan_id} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Fines */}
        <section className="space-y-4 rounded-xl bg-white p-5 shadow-md sm:p-6">
          <h2 className="text-xl font-semibold">Fines</h2>
          <p className="inline-block rounded-lg bg-amber-950 px-4 py-2 font-semibold text-white">
            Unpaid total: Rs. {unpaid}
          </p>
          {fines.length === 0 ? (
            <p className="text-amber-900">No fines.</p>
          ) : (
            <div className={tableWrap}>
              <table className="w-full text-sm">
                <thead className="bg-amber-950 text-white">
                  <tr>
                    <th className={th}>Title</th>
                    <th className={th}>Reason</th>
                    <th className={th}>Amount</th>
                    <th className={th}>Date</th>
                    <th className={th}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {fines.map((f) => (
                    <tr key={f.fine_id} className={row}>
                      <td className="p-3">{f.title}</td>
                      <td className="p-3">{f.reason}</td>
                      <td className="p-3">Rs. {Number(f.amount)}</td>
                      <td className="p-3">{f.issued_on}</td>
                      <td
                        className={`p-3 font-semibold ${
                          f.paid_status === "Unpaid"
                            ? "text-red-700"
                            : "text-green-800"
                        }`}
                      >
                        {f.paid_status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Borrowing history */}
        <section className="rounded-xl bg-white p-5 shadow-md sm:p-6">
          <h2 className="mb-4 text-xl font-semibold">Borrowing history</h2>
          {history.length === 0 ? (
            <p className="text-amber-900">No past loans yet.</p>
          ) : (
            <div className={tableWrap}>
              <table className="w-full text-sm">
                <thead className="bg-amber-950 text-white">
                  <tr>
                    <th className={th}>Title</th>
                    <th className={th}>Issued</th>
                    <th className={th}>Returned</th>
                    <th className={th}>Outcome</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((l) => (
                    <tr key={l.loan_id} className={row}>
                      <td className="p-3">{l.title}</td>
                      <td className="p-3">{l.issued}</td>
                      <td className="p-3">{l.returned}</td>
                      <td className="p-3">{l.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
