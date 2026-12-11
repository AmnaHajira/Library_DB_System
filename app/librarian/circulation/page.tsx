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
    <main className="min-h-screen bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-900 p-6 sm:p-10 text-amber-950">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Top bar: title on the left, back button on the right */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold sm:text-4xl">Circulation desk</h1>
          <Link
            href="/librarian"
            className="rounded-lg bg-amber-950 px-5 py-2.5 font-semibold text-white shadow-md transition-colors hover:bg-black focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
          >
            ← Back to dashboard
          </Link>
        </header>

        {/* Issue and return forms */}
        <section className="rounded-xl bg-white p-5 shadow-md sm:p-6">
          <h2 className="mb-4 text-xl font-semibold">Issue or return a book</h2>
          <CirculationForms />
        </section>

        {/* Books currently out */}
        <section className="rounded-xl bg-white p-5 shadow-md sm:p-6">
          <h2 className="mb-4 text-xl font-semibold">Books currently out</h2>

          {loans.length === 0 ? (
            <p className="text-amber-900">No books are currently issued.</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-amber-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-amber-950 text-white">
                  <tr>
                    <th className="p-3 font-semibold">Member</th>
                    <th className="p-3 font-semibold">Book</th>
                    <th className="p-3 font-semibold">Accession</th>
                    <th className="p-3 font-semibold">Issued</th>
                    <th className="p-3 font-semibold">Due</th>
                  </tr>
                </thead>
                <tbody>
                  {loans.map((l) => (
                    <tr
                      key={l.loan_id}
                      className="border-t border-amber-100 odd:bg-white even:bg-amber-50"
                    >
                      <td className="p-3">
                        {l.full_name} ({l.erp_id})
                      </td>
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
