import { neon } from "@neondatabase/serverless";
export const dynamic = "force-dynamic";
export async function GET() {
  const sql = neon(process.env.DATABASE_URL!);
  const result = await sql`SELECT NOW() AS time`;
  return Response.json(result);
}
