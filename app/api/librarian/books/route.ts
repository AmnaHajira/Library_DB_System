import { sql } from "@/lib/db";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const s = await getSession();
  if (!s || s.role !== "librarian") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const b = await req.json();
  const bibId = Number(b.bibId), price = Number(b.price);
  if (!Number.isInteger(bibId) || !b.accessionNo?.trim() || b.price === "" || Number.isNaN(price) || price < 0) {
    return Response.json({ error: "Accession number and a valid price are required" }, { status: 400 });
  }
  try {
    await sql`
      INSERT INTO book (bib_id, accession_no, shelf_location, price, is_reference)
      VALUES (${bibId}, ${b.accessionNo.trim()}, ${b.shelf || null}, ${price}, ${!!b.isReference})`;
    return Response.json({ message: `Copy ${b.accessionNo} added` });
  } catch (e) {
    if ((e as { code?: string }).code === "23505") {
      return Response.json({ error: "That accession number already exists" }, { status: 400 });
    }
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const s = await getSession();
  if (!s || s.role !== "librarian") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const id = Number((await req.json()).bookId);
  if (!Number.isInteger(id)) return Response.json({ error: "Invalid copy" }, { status: 400 });
  try {
    const rows = await sql`DELETE FROM book WHERE book_id = ${id} AND status = 'Available' RETURNING book_id`;
    if (rows.length === 0) {
      return Response.json({ error: "Only an available copy can be deleted" }, { status: 400 });
    }
    return Response.json({ message: "Copy deleted" });
  } catch (e) {
    if ((e as { code?: string }).code === "23503") {
      return Response.json({ error: "This copy has loan history and cannot be deleted" }, { status: 400 });
    }
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
