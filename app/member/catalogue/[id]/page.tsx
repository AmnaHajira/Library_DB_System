import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { sql } from "@/lib/db";
import ActionButton from "@/app/components/ActionButton";

export const dynamic = "force-dynamic";

export default async function TitleDetails({ params }: { params: Promise<{ id: string }> }) {
  const s = await getSession();
  if (!s) redirect("/login");

  const { id } = await params;
  const bibId = Number(id);
  if (!Number.isInteger(bibId)) notFound();

  const rows = await sql`
    SELECT v.bib_id, v.title, v.isbn, v.category, v.total_copies, v.available_copies,
           p.name AS publisher, bb.edition, bb.publication_year, bb.language,
           bb.pages, bb.call_number
    FROM v_bib_availability v
    JOIN bib bb ON bb.bib_id = v.bib_id
    JOIN publisher p ON p.publisher_id = bb.publisher_id
    WHERE v.bib_id = ${bibId}`;
  if (rows.length === 0) notFound();
  const t = rows[0];

  const authors = await sql`
    SELECT a.full_name FROM bib_author ba
    JOIN author a ON a.author_id = ba.author_id
    WHERE ba.bib_id = ${bibId} ORDER BY a.full_name`;

  const queue = await sql`
    SELECT COUNT(*) AS n FROM reservation
    WHERE bib_id = ${bibId} AND status = 'Pending' AND expires_on >= CURRENT_DATE`;

  const mine = s.memberId === null ? [] : await sql`
    SELECT 1 FROM reservation
    WHERE bib_id = ${bibId} AND member_id = ${s.memberId}
      AND status = 'Pending' AND expires_on >= CURRENT_DATE`;

  const available = Number(t.available_copies);
  const pending = Number(queue[0].n);

  const details: [string, unknown][] = [
    ["Publisher", t.publisher],
    ["Edition", t.edition],
    ["Year", t.publication_year],
    ["Subject", t.category],
    ["Language", t.language],
    ["Pages", t.pages],
    ["ISBN", t.isbn],
    ["Call number", t.call_number],
  ];

  return (
    <main className="min-h-screen bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-900 p-6 sm:p-10 text-amber-950">
      <div className="mx-auto max-w-3xl space-y-8">
        {/* Top bar: title on the left, back button on the right */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold sm:text-4xl">Book details</h1>
          <Link
            href="/member/catalogue"
            className="rounded-lg bg-amber-950 px-5 py-2.5 font-semibold text-white shadow-md transition-colors hover:bg-black focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
          >
            ← Back to catalogue
          </Link>
        </header>

        {/* Title, author and availability */}
        <section className="space-y-4 rounded-xl bg-white p-5 shadow-md sm:p-6">
          <div>
            <h2 className="text-2xl font-bold">{t.title}</h2>
            <p className="mt-1 text-amber-900">
              {authors.map((a) => a.full_name).join(", ") || "Unknown author"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
                available > 0
                  ? "bg-green-100 text-green-800"
                  : "bg-red-100 text-red-700"
              }`}
            >
              {available} of {t.total_copies} copies available
            </span>
            {pending > 0 && (
              <span className="rounded-full bg-amber-100 px-4 py-1.5 text-sm font-medium text-amber-900">
                {pending} pending reservation{pending === 1 ? "" : "s"}
              </span>
            )}
          </div>
        </section>

        {/* Details */}
        <section className="rounded-xl bg-white p-5 shadow-md sm:p-6">
          <h2 className="mb-4 text-xl font-semibold">Details</h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            {details
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3"
                >
                  <dt className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                    {k}
                  </dt>
                  <dd className="mt-0.5 font-medium">{String(v)}</dd>
                </div>
              ))}
          </dl>
        </section>

        {/* Borrow / reserve */}
        {((s.memberId !== null && available === 0 && Number(t.total_copies) > 0) ||
          available > 0) && (
          <section className="space-y-3 rounded-xl bg-white p-5 shadow-md sm:p-6">
            <h2 className="text-xl font-semibold">
              {available > 0 ? "Borrow this book" : "Reserve this book"}
            </h2>

            {available > 0 && (
              <p className="text-amber-900">
                Ask at the circulation desk to borrow a copy.
              </p>
            )}

            {s.memberId !== null && available === 0 && Number(t.total_copies) > 0 && (
              mine.length > 0 ? (
                <p className="inline-block rounded-lg bg-green-100 px-4 py-2 font-semibold text-green-800">
                  You have reserved this title.
                </p>
              ) : (
                <div className="[&>div]:items-start">
                  <ActionButton
                    url="/api/member/reservations"
                    body={{ bibId }}
                    label="Reserve this title"
                  />
                </div>
              )
            )}
          </section>
        )}
      </div>
    </main>
  );
}
