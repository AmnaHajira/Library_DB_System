import { sql } from "@/lib/db";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const num = (v: unknown) => (v === "" || v == null ? null : Number(v));

export async function POST(req: Request) {
  const s = await getSession();
  if (!s || s.role !== "librarian") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const b = await req.json();
  if (!b.title?.trim() || !b.publisher?.trim() || !b.authors?.trim()) {
    return Response.json({ error: "Title, publisher and at least one author are required" }, { status: 400 });
  }
  const year = num(b.year), pages = num(b.pages);
  if ((year !== null && !Number.isInteger(year)) || (pages !== null && !Number.isInteger(pages))) {
    return Response.json({ error: "Year and pages must be whole numbers" }, { status: 400 });
  }
  try {
    await sql`
      SELECT add_bib(
        ${b.publisher}, ${b.isbn?.trim() || null}, ${b.title}, ${b.edition || null},
        ${year}::int, ${b.category || null}, ${b.language || null},
        ${pages}::int, ${b.callNumber || null}, ${b.authors})`;
    return Response.json({ message: `Added "${b.title}". Now add its copies below.` });
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === "23505") return Response.json({ error: "A title with this ISBN already exists" }, { status: 400 });
    if (code === "23514") return Response.json({ error: "Year or pages is out of range" }, { status: 400 });
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const s = await getSession();
  if (!s || s.role !== "librarian") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const id = Number((await req.json()).bibId);
  if (!Number.isInteger(id)) return Response.json({ error: "Invalid title" }, { status: 400 });
  try {
    await sql`DELETE FROM bib WHERE bib_id = ${id}`;
    return Response.json({ message: "Title deleted" });
  } catch (e) {
    if ((e as { code?: string }).code === "23503") {
      return Response.json({ error: "Cannot delete: remove its copies and reservations first" }, { status: 400 });
    }
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
