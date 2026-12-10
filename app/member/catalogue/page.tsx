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
    <main className="max-w-3xl mx-auto p-8 space-y-6 text-gray-900">
      <Link href="/member" className="text-sm underline text-gray-600">
        ← Back
      </Link>
      <h1 className="text-2xl font-bold">Library Catalogue</h1>

      <form className="flex gap-2">
        <input
          name="q"
          defaultValue={term}
          placeholder="Search by title, author, ISBN or subject"
          className="flex-1 border rounded px-3 py-2"
        />
        <button className="bg-blue-600 text-white rounded px-4">Search</button>
      </form>

      {books.length === 0 && <p className="text-gray-600">No titles found.</p>}

      <ul className="space-y-3">
        {books.map((b) => (
          <li key={b.bib_id} className="border rounded-lg p-4 bg-white">
            <div className="flex justify-between gap-4">
              <div>
                <Link href={`/member/catalogue/${b.bib_id}`} className="font-semibold underline">{b.title}</Link>
                <p className="text-sm text-gray-600">{b.authors || "Unknown author"}</p>
                <p className="text-xs text-gray-500">
                  {b.category} · ISBN {b.isbn}
                </p>
              </div>
              <span
                className={`text-sm font-medium whitespace-nowrap ${
                  Number(b.available_copies) > 0 ? "text-green-700" : "text-red-600"
                }`}
              >
                {b.available_copies} of {b.total_copies} available
              </span>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
