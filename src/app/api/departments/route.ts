import { NextResponse } from "next/server";
import { readDepartments } from "@/lib/sheets";

export async function GET() {
  try {
    const departments = await readDepartments();
    return NextResponse.json(departments);
  } catch (error) {
    console.error("Failed to read departments:", error);
    return NextResponse.json(
      { error: "Failed to read departments" },
      { status: 500 }
    );
  }
}
