import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { sql } from "@/lib/db";
import AddBibForm from "@/app/components/AddBibForm";
import AddCopyForm from "@/app/components/AddCopyForm";
import ActionButton from "@/app/components/ActionButton";

export const dynamic = "force-dynamic";

export default async function ManageCatalogue() {
  const s = await getSession();
  if (!s || s.role !== "librarian") redirect("/login");

  const bibs = await sql`
    SELECT v.bib_id, v.title, v.isbn, v.total_copies, v.available_copies,
           COALESCE((SELECT string_agg(a.full_name, ', ' ORDER BY a.full_name)
                     FROM bib_author ba JOIN author a ON a.author_id = ba.author_id
                     WHERE ba.bib_id = v.bib_id), '') AS authors
    FROM v_bib_availability v ORDER BY v.title`;

  const books = await sql`
    SELECT book_id, bib_id, accession_no, shelf_location, status, is_reference, price
    FROM book ORDER BY accession_no`;

  return (
    <main className="max-w-5xl mx-auto p-8 space-y-6 text-gray-900">
      <Link href="/librarian" className="text-sm underline text-gray-600">← Back</Link>
      <h1 className="text-2xl font-bold">Manage catalogue</h1>
      <AddBibForm />

      <div className="space-y-4">
        {bibs.map((b) => {
          const copies = books.filter((c) => c.bib_id === b.bib_id);
          return (
            <div key={b.bib_id} className="border rounded-lg p-4 bg-white space-y-3">
              <div className="flex justify-between gap-4">
                <div>
                  <p className="font-semibold">{b.title}</p>
                  <p className="text-sm text-gray-600">{b.authors} · ISBN {b.isbn ?? "n/a"}</p>
                  <p className="text-xs text-gray-500">{b.available_copies} of {b.total_copies} available</p>
                </div>
                <ActionButton url="/api/librarian/bibs" method="DELETE" body={{ bibId: b.bib_id }}
                              label="Delete title" className="bg-red-600"
                              confirmText={`Delete "${b.title}"?`} />
              </div>

              {copies.length > 0 && (
                <table className="w-full text-sm border">
                  <thead className="bg-gray-100 text-left">
                    <tr><th className="p-2">Accession</th><th className="p-2">Shelf</th>
                        <th className="p-2">Status</th><th className="p-2">Price</th><th className="p-2"></th></tr>
                  </thead>
                  <tbody>
                    {copies.map((c) => (
                      <tr key={c.book_id} className="border-t">
                        <td className="p-2">{c.accession_no}{c.is_reference ? " (ref)" : ""}</td>
                        <td className="p-2">{c.shelf_location}</td>
                        <td className="p-2">{c.status}</td>
                        <td className="p-2">Rs. {Number(c.price)}</td>
                        <td className="p-2">
                          <ActionButton url="/api/librarian/books" method="DELETE"
                                        body={{ bookId: c.book_id }} label="Delete"
                                        className="bg-red-600" confirmText={`Delete copy ${c.accession_no}?`} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <AddCopyForm bibId={b.bib_id} />
            </div>
          );
        })}
      </div>
    </main>
  );
}
