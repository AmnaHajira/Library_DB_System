import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Catalogue({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { q = "" } = await searchParams;
  const term = q.trim();
  const like = `%${term}%`;

  const books = await sql`
    SELECT v.bib_id, v.title, v.isbn, v.category,
           v.total_copies, v.available_copies,
           COALESCE(string_agg(a.full_name, ', ' ORDER BY a.full_name), '') AS authors
    FROM v_bib_availability v
    LEFT JOIN bib_author ba ON ba.bib_id = v.bib_id
    LEFT JOIN author a ON a.author_id = ba.author_id
    WHERE ${term}::text = ''
       OR v.title ILIKE ${like}
       OR v.isbn = ${term}
       OR v.category ILIKE ${like}
       OR EXISTS (SELECT 1 FROM bib_author ba2
                  JOIN author a2 ON a2.author_id = ba2.author_id
                  WHERE ba2.bib_id = v.bib_id AND a2.full_name ILIKE ${like})
    GROUP BY v.bib_id, v.title, v.isbn, v.category, v.total_copies, v.available_copies
    ORDER BY v.title`;

  return (
    <main className="min-h-screen bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-900 p-6 sm:p-10 text-amber-950">
      <div className="mx-auto max-w-3xl space-y-8">
        {/* Top bar: title on the left, back button on the right */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold sm:text-4xl">Library catalogue</h1>
          <Link
            href="/member"
            className="rounded-lg bg-amber-950 px-5 py-2.5 font-semibold text-white shadow-md transition-colors hover:bg-black focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
          >
            ← Back to home
          </Link>
        </header>

        {/* Search */}
        <form className="flex flex-col gap-3 sm:flex-row" role="search">
          <input
            name="q"
            defaultValue={term}
            placeholder="Search by title, author, ISBN or subject"
            aria-label="Search the catalogue"
            className="flex-1 rounded-lg border border-amber-200 bg-white px-4 py-2.5 text-amber-950 placeholder:text-amber-800/70 shadow-md focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-950"
          />
          <button className="rounded-lg bg-amber-950 px-6 py-2.5 font-semibold text-white shadow-md transition-colors hover:bg-black focus:outline-none focus-visible:ring-4 focus-visible:ring-white">
            Search
          </button>
        </form>

        {books.length === 0 && (
          <p className="rounded-xl bg-white p-5 shadow-md">
            No titles found. Try a different title, author, ISBN or subject.
          </p>
        )}

        {/* Results */}
        <ul className="space-y-4">
          {books.map((b) => {
            const inStock = Number(b.available_copies) > 0;
            return (
              <li
                key={b.bib_id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-xl bg-white p-5 shadow-md"
              >
                <div className="min-w-0 space-y-1">
                  <Link
                    href={`/member/catalogue/${b.bib_id}`}
                    className="text-xl font-semibold text-amber-950 underline decoration-amber-400 underline-offset-4 hover:decoration-amber-950 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-950"
                  >
                    {b.title}
                  </Link>
                  <p className="text-amber-900">
                    {b.authors || "Unknown author"}
                  </p>
                  <p className="text-sm text-amber-900">
                    {b.category}, ISBN {b.isbn}
                  </p>
                </div>
                <span
                  className={`whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold text-white ${
                    inStock ? "bg-green-800" : "bg-red-700"
                  }`}
                >
                  {b.available_copies} of {b.total_copies} available
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
