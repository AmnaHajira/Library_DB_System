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
    <main className="min-h-screen bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-900 p-6 sm:p-10 text-amber-950">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Top bar: back button on the left */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold sm:text-4xl">Manage catalogue</h1>
          <Link
            href="/librarian"
            className="rounded-lg bg-amber-950 px-5 py-2.5 font-semibold text-white shadow-md transition-colors hover:bg-black focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
          >
            ← Back to dashboard
          </Link>
        </header>

        {/* Add a new title */}
        <section className="rounded-xl bg-white p-5 shadow-md sm:p-6">
          <h2 className="mb-4 text-xl font-semibold">Add a new title</h2>
          <AddBibForm />
        </section>

        {/* Existing titles */}
        <section className="space-y-5" aria-label="Titles in the catalogue">
          {bibs.length === 0 && (
            <p className="rounded-xl bg-white p-5 shadow-md">
              The catalogue is empty. Add your first title above.
            </p>
          )}

          {bibs.map((b) => {
            const copies = books.filter((c) => c.bib_id === b.bib_id);
            return (
              <article
                key={b.bib_id}
                className="space-y-4 rounded-xl bg-white p-5 shadow-md sm:p-6"
              >
                {/* Title info on the left, delete on the right */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <h2 className="text-xl font-semibold">{b.title}</h2>
                    <p className="text-amber-900">
                      {b.authors || "Author not listed"}
                    </p>
                    <p className="text-sm text-amber-900">
                      ISBN: {b.isbn ?? "n/a"}
                    </p>
                    <p className="inline-block rounded-full bg-amber-100 px-3 py-1 text-sm font-medium">
                      {b.available_copies} of {b.total_copies} available
                    </p>
                  </div>
                  <ActionButton
                    url="/api/librarian/bibs"
                    method="DELETE"
                    body={{ bibId: b.bib_id }}
                    label="Delete title"
                    className="bg-red-700 text-white"
                    confirmText={`Delete "${b.title}"?`}
                  />
                </div>

                {/* Copies table */}
                {copies.length > 0 ? (
                  <div className="overflow-x-auto rounded-lg border border-amber-200">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-amber-950 text-white">
                        <tr>
                          <th className="p-3 font-semibold">Accession</th>
                          <th className="p-3 font-semibold">Shelf</th>
                          <th className="p-3 font-semibold">Status</th>
                          <th className="p-3 font-semibold">Price</th>
                          <th className="p-3 font-semibold">
                            <span className="sr-only">Actions</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {copies.map((c) => (
                          <tr
                            key={c.book_id}
                            className="border-t border-amber-100 odd:bg-white even:bg-amber-50"
                          >
                            <td className="p-3">
                              {c.accession_no}
                              {c.is_reference ? " (reference)" : ""}
                            </td>
                            <td className="p-3">{c.shelf_location}</td>
                            <td className="p-3">{c.status}</td>
                            <td className="p-3">Rs. {Number(c.price)}</td>
                            <td className="p-3 text-right">
                              <ActionButton
                                url="/api/librarian/books"
                                method="DELETE"
                                body={{ bookId: c.book_id }}
                                label="Delete"
                                className="bg-red-700 text-white"
                                confirmText={`Delete copy ${c.accession_no}?`}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm text-amber-900">
                    No copies yet. Add one below.
                  </p>
                )}

                {/* Add a copy */}
                <div className="rounded-lg bg-amber-50 p-4">
                  <h3 className="mb-3 font-semibold">Add a copy</h3>
                  <AddCopyForm bibId={b.bib_id} />
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </main>
  );
}
