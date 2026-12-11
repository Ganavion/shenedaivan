import { NextRequest, NextResponse } from "next/server";
import { searchPhrases } from "@/lib/phrases";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.slice(0, 120) ?? "";
  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") ?? "1") || 1);
  const pageSize = 60;
  const result = searchPhrases(query, pageSize, (page - 1) * pageSize);
  return NextResponse.json({ query, total: result.total, page, pageSize, entries: result.entries });
}
