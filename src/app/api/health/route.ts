import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(
    {
      status: "ok",
      internationalRecruitmentEnabled: false,
    },
    { status: 200 },
  );
}
