import { NextResponse } from "next/server";
import { readOvertimeActivities, readEmployees } from "@/lib/sheets";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const email = url.searchParams.get("email");
    const year = url.searchParams.get("year");
    const month = url.searchParams.get("month");

    if (!email) {
      return NextResponse.json(
        { message: "Email parameter is required" },
        { status: 400 }
      );
    }

    const [activities, employees] = await Promise.all([
      readOvertimeActivities(),
      readEmployees(),
    ]);

    // 篩選該員工參與的補假活動
    const employeeActivities = activities.filter((activity) => {
      const participantEmails = activity.participants
        .split(",")
        .map((e) => e.trim())
        .filter(Boolean);
      return participantEmails.includes(email);
    });

    // 年月篩選
    let filteredActivities = employeeActivities;
    if (year && month) {
      const prefix = `${year}-${month.padStart(2, "0")}`;
      filteredActivities = filteredActivities.filter((a) =>
        (a.date || "").startsWith(prefix)
      );
    } else if (year) {
      filteredActivities = filteredActivities.filter((a) =>
        (a.date || "").startsWith(year)
      );
    }

    // 格式化資料
    const formattedActivities = filteredActivities.map((activity) => ({
      id: activity.id,
      name: activity.name,
      date: activity.date,
      hours: activity.hours,
      description: activity.description || "",
      created_at: activity.created_at,
    }));

    // 依日期降序排序
    formattedActivities.sort((a, b) => {
      const dateA = new Date(a.date || "").getTime();
      const dateB = new Date(b.date || "").getTime();
      return dateB - dateA;
    });

    return NextResponse.json({ activities: formattedActivities });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Server Error";
    return NextResponse.json({ message }, { status: 500 });
  }
}
