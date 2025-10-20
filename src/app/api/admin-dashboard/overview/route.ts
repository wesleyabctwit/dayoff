import { NextResponse } from "next/server";
import {
  readEmployees,
  readLeaveRequests,
  LeaveRequestRow,
  EmployeeRow,
} from "@/lib/sheets";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "5");

    const [employees, requests] = await Promise.all([
      readEmployees(),
      readLeaveRequests(),
    ]);

    const totalEmployees = employees.length;
    const pendingRequests = requests.filter(
      (r: LeaveRequestRow) => r.status === "pending"
    ).length;

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const leavesThisMonth = requests.filter((r: LeaveRequestRow) => {
      const d = new Date(r.date);
      return d.getFullYear() === year && d.getMonth() === month;
    }).length;

    // 計算各種假別的當月請假次數
    const monthlyLeaveStats = {
      特休: 0,
      補休: 0,
      事假: 0,
      病假: 0,
      喪假: 0,
      育嬰假: 0,
      產假: 0,
      婚假: 0,
    };

    requests.forEach((r: LeaveRequestRow) => {
      const d = new Date(r.date);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const leaveType = r.type as keyof typeof monthlyLeaveStats;
        if (leaveType in monthlyLeaveStats) {
          monthlyLeaveStats[leaveType]++;
        }
      }
    });

    // 粗略估算年休使用率：已核准請假天數 / (員工數 * 14) 假設每人 14 天特休
    const approvedDays = requests
      .filter((r: LeaveRequestRow) => r.status === "approved")
      .reduce(
        (sum: number, r: LeaveRequestRow) =>
          sum + (parseFloat(r.days || "0") || 0),
        0
      );
    const denom = Math.max(1, totalEmployees * 14);
    const annualLeaveUsage = `${Math.round((approvedDays / denom) * 100)}%`;

    // 活動流：依 created_at 或 date 排序並實現分頁
    const sorted = [...requests].sort((a, b) => {
      const ad = new Date(a.created_at || a.date).getTime();
      const bd = new Date(b.created_at || b.date).getTime();
      return bd - ad;
    });

    // 計算分頁資訊
    const totalActivities = sorted.length;
    const totalPages = Math.ceil(totalActivities / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedRequests = sorted.slice(startIndex, endIndex);

    const emailToName = new Map(
      employees.map((e: EmployeeRow) => [e.email, e.name] as const)
    );

    // 格式化時間為台灣時區
    const formatTime = (dateString: string) => {
      try {
        return new Date(dateString).toLocaleString("zh-TW", {
          timeZone: "Asia/Taipei",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        });
      } catch {
        return "Invalid Date";
      }
    };

    // 格式化日期為台灣時區
    const formatDate = (dateString: string) => {
      try {
        return new Date(dateString).toLocaleDateString("zh-TW", {
          timeZone: "Asia/Taipei",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        });
      } catch {
        return "Invalid Date";
      }
    };

    const activities = paginatedRequests.map((r: LeaveRequestRow) => ({
      time: formatTime(r.created_at || r.date),
      employee: emailToName.get(r.employee_email) || r.employee_email,
      action: r.status === "approved" ? "請假申請已核准" : "提交請假申請",
      status: r.status,
      leaveDate: formatDate(r.date),
      leaveType: r.type || "-",
    }));

    // 分頁資訊
    const pagination = {
      currentPage: page,
      totalPages,
      totalItems: totalActivities,
      itemsPerPage: limit,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    };

    return NextResponse.json({
      stats: {
        totalEmployees,
        pendingRequests,
        leavesThisMonth,
        annualLeaveUsage,
        monthlyLeaveStats,
      },
      activities,
      pagination,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Server Error";
    return NextResponse.json({ message }, { status: 500 });
  }
}
