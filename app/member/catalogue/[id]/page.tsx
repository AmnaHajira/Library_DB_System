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
  const row = (k: string, v: unknown) =>
    v ? <p><span className="text-gray-500">{k}:</span> {String(v)}</p> : null;

  return (
    <main className="max-w-3xl mx-auto p-8 space-y-4 text-gray-900">
      <Link href="/member/catalogue" className="text-sm underline text-gray-600">← Catalogue</Link>
      <h1 className="text-2xl font-bold">{t.title}</h1>
      <p className="text-gray-700">{authors.map((a) => a.full_name).join(", ") || "Unknown author"}</p>

      <div className="text-sm space-y-1">
        {row("Publisher", t.publisher)}
        {row("Edition", t.edition)}
        {row("Year", t.publication_year)}
        {row("Subject", t.category)}
        {row("Language", t.language)}
        {row("Pages", t.pages)}
        {row("ISBN", t.isbn)}
        {row("Call number", t.call_number)}
      </div>

      <p className={available > 0 ? "text-green-700 font-medium" : "text-red-600 font-medium"}>
        {available} of {t.total_copies} copies available
      </p>
      {Number(queue[0].n) > 0 && (
        <p className="text-sm text-gray-600">{queue[0].n} pending reservation(s) for this title</p>
      )}

      {s.memberId !== null && available === 0 && Number(t.total_copies) > 0 && (
        mine.length > 0 ? (
          <p className="text-sm text-blue-700">You have reserved this title.</p>
        ) : (
          <ActionButton url="/api/member/reservations" body={{ bibId }} label="Reserve this title" />
        )
      )}
      {available > 0 && (
        <p className="text-sm text-gray-600">Ask at the circulation desk to borrow a copy.</p>
      )}
    </main>
  );
}
