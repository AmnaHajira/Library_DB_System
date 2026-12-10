import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Reports() {
  const s = await getSession();
  if (!s || s.role !== "librarian") redirect("/login");

  const overdue = await sql`
    SELECT loan_id, full_name, erp_id, title, accession_no,
           to_char(due_date, 'YYYY-MM-DD') AS due, days_overdue, fine_so_far
    FROM v_overdue_loans ORDER BY days_overdue DESC`;

  const onHold = await sql`
    SELECT erp_id, full_name, category_name, books_out
    FROM v_member_status WHERE on_hold ORDER BY full_name`;

  const unpaid = await sql`
    SELECT erp_id, full_name, COUNT(*) AS fines, SUM(amount) AS total
    FROM v_fine_detail WHERE paid_status = 'Unpaid'
    GROUP BY member_id, erp_id, full_name ORDER BY total DESC`;

    await sql`SELECT expire_reservations()`;
  const reservations = await sql`
    SELECT r.reservation_id, m.erp_id, m.full_name, bb.title,
           to_char(r.reserved_on, 'YYYY-MM-DD') AS reserved_on,
           to_char(r.expires_on, 'YYYY-MM-DD') AS expires_on,
           (SELECT COUNT(*) FROM book b WHERE b.bib_id = r.bib_id AND b.status = 'Available') AS available
    FROM reservation r
    JOIN library_member m ON m.member_id = r.member_id
    JOIN bib bb ON bb.bib_id = r.bib_id
    WHERE r.status = 'Pending'
    ORDER BY r.reserved_on`;

  const popular = await sql`
    SELECT bb.title, COUNT(*) AS times_borrowed
    FROM loan l
    JOIN book b ON b.book_id = l.book_id
    JOIN bib bb ON bb.bib_id = b.bib_id
    GROUP BY bb.bib_id, bb.title
    ORDER BY times_borrowed DESC, bb.title LIMIT 10`;

  const th = "p-2 text-left";
  const Empty = ({ text }: { text: string }) => <p className="text-gray-600 text-sm">{text}</p>;

  return (
    <main className="max-w-5xl mx-auto p-8 space-y-8 text-gray-900">
      <Link href="/librarian" className="text-sm underline text-gray-600">← Back</Link>
      <h1 className="text-2xl font-bold">Reports</h1>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Overdue books</h2>
        {overdue.length === 0 ? <Empty text="No overdue books." /> : (
          <table className="w-full text-sm border">
            <thead className="bg-gray-100"><tr>
              <th className={th}>Member</th><th className={th}>Book</th><th className={th}>Accession</th>
              <th className={th}>Due</th><th className={th}>Days overdue</th><th className={th}>Fine so far</th>
            </tr></thead>
            <tbody>
              {overdue.map((o) => (
                <tr key={o.loan_id} className="border-t">
                  <td className="p-2">{o.full_name} ({o.erp_id})</td>
                  <td className="p-2">{o.title}</td>
                  <td className="p-2">{o.accession_no}</td>
                  <td className="p-2">{o.due}</td>
                  <td className="p-2 text-red-600">{o.days_overdue}</td>
                  <td className="p-2">Rs. {Number(o.fine_so_far)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Members on hold</h2>
        {onHold.length === 0 ? <Empty text="No members are on hold." /> : (
          <table className="w-full text-sm border">
            <thead className="bg-gray-100"><tr>
              <th className={th}>ERP ID</th><th className={th}>Name</th>
              <th className={th}>Category</th><th className={th}>Books out</th>
            </tr></thead>
            <tbody>
              {onHold.map((m) => (
                <tr key={m.erp_id} className="border-t">
                  <td className="p-2">{m.erp_id}</td><td className="p-2">{m.full_name}</td>
                  <td className="p-2">{m.category_name}</td><td className="p-2">{m.books_out}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Members with unpaid fines</h2>
        {unpaid.length === 0 ? <Empty text="No unpaid fines." /> : (
          <table className="w-full text-sm border">
            <thead className="bg-gray-100"><tr>
              <th className={th}>ERP ID</th><th className={th}>Name</th>
              <th className={th}>Fines</th><th className={th}>Total</th>
            </tr></thead>
            <tbody>
              {unpaid.map((u) => (
                <tr key={u.erp_id} className="border-t">
                  <td className="p-2">{u.erp_id}</td><td className="p-2">{u.full_name}</td>
                  <td className="p-2">{u.fines}</td><td className="p-2">Rs. {Number(u.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Most borrowed titles</h2>
        {popular.length === 0 ? <Empty text="No loans recorded yet." /> : (
          <table className="w-full text-sm border">
            <thead className="bg-gray-100"><tr>
              <th className={th}>Title</th><th className={th}>Times borrowed</th>
            </tr></thead>
            <tbody>
              {popular.map((p) => (
                <tr key={p.title} className="border-t">
                  <td className="p-2">{p.title}</td><td className="p-2">{p.times_borrowed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
          <section className="space-y-2">
        <h2 className="text-lg font-semibold">Pending reservations</h2>
        {reservations.length === 0 ? <Empty text="No pending reservations." /> : (
          <table className="w-full text-sm border">
            <thead className="bg-gray-100"><tr>
              <th className={th}>Member</th><th className={th}>Title</th><th className={th}>Reserved</th>
              <th className={th}>Expires</th><th className={th}>Copy available?</th>
            </tr></thead>
            <tbody>
              {reservations.map((r) => (
                <tr key={r.reservation_id} className="border-t">
                  <td className="p-2">{r.full_name} ({r.erp_id})</td>
                  <td className="p-2">{r.title}</td>
                  <td className="p-2">{r.reserved_on}</td>
                  <td className="p-2">{r.expires_on}</td>
                  <td className="p-2">{Number(r.available) > 0 ? "Yes, hold it for them" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
