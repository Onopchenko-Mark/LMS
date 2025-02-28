import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";

// Checks if a given image exists inside of the 'public/images/logos' folder
// used in CardPrerequisites.tsx component for instance
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const name = searchParams.get("name");

  if (!name) {
    return NextResponse.json({ exists: false }, { status: 400 });
  }

  const logoPath = path.join(process.cwd(), "public/images/logos", name);
  const exists = fs.existsSync(logoPath);

  return NextResponse.json({ exists });
}
