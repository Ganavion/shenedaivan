import { NextRequest, NextResponse } from "next/server";
import { searchVocabulary } from "@/lib/vocabulary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.slice(0, 120) ?? "";
  const letter = request.nextUrl.searchParams.get("letter")?.slice(0, 4) ?? "";
  const grammarType = request.nextUrl.searchParams.get("type")?.slice(0, 30) ?? "";
  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") ?? "1") || 1);
  const pageSize = 60;
  const result = searchVocabulary({
    query,
    letter,
    grammarType,
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
  return NextResponse.json({
    query,
    total: result.total,
    page,
    pageSize,
    entries: result.entries,
  });
}
