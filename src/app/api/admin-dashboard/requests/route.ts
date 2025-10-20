import { NextResponse } from "next/server";
import {
  readLeaveRequests,
  readEmployees,
  LeaveRequestRow,
  EmployeeRow,
  updateLeaveRequestStatus,
  updateEmployeeRemainingDays,
  getLeaveRequestById,
  restoreEmployeeRemainingDays,
} from "@/lib/sheets";
// import { sendLeaveStatusUpdateEmail } from "@/lib/email";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get("page") || "1");
    const limit = parseInt(url.searchParams.get("limit") || "10");
    const year = url.searchParams.get("year");
    const month = url.searchParams.get("month");
    const status = url.searchParams.get("status");
    const type = url.searchParams.get("type");
    const employeeName = url.searchParams.get("employeeName");
    let sortField = url.searchParams.get("sortField");
    let sortDirection = url.searchParams.get("sortDirection") as
      | "asc"
      | "desc"
      | null;

    // 預設排序：依申請時間 (createdAt) 降冪
    if (!sortField) sortField = "createdAt";
    if (!sortDirection) sortDirection = "desc";

    // 移除預設年份限制，讓所有年份的申請都可以顯示

    const [requests, employees] = await Promise.all([
      readLeaveRequests(),
      readEmployees(),
    ]);
    const emailToName = new Map(
      employees.map((e: EmployeeRow) => [e.email, e.name] as const)
    );

    let filteredRequests = requests.map((r: LeaveRequestRow) => {
      const employee = employees.find(
        (e: EmployeeRow) => e.email === r.employee_email
      );
      const remainingDays = employee
        ? Number(employee[`剩餘${r.type}` as keyof EmployeeRow] || "0")
        : 0;

      return {
        id: Number(r.id || "0"),
        employee: emailToName.get(r.employee_email) || r.employee_email,
        date: r.date,
        type: r.type,
        days: Number(r.days || "0"),
        remainingDays: remainingDays,
        status: r.status,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      };
    });

    // 年月份篩選
    if (year && month) {
      const targetDate = `${year}-${month.padStart(2, "0")}`;
      filteredRequests = filteredRequests.filter((req) =>
        req.date.startsWith(targetDate)
      );
    } else if (year) {
      filteredRequests = filteredRequests.filter((req) =>
        req.date.startsWith(year)
      );
    }

    // 狀態篩選
    if (status) {
      filteredRequests = filteredRequests.filter(
        (req) => req.status === status
      );
    }

    // 假別篩選
    if (type) {
      filteredRequests = filteredRequests.filter((req) => req.type === type);
    }

    // 姓名篩選
    if (employeeName) {
      filteredRequests = filteredRequests.filter((req) =>
        req.employee.toLowerCase().includes(employeeName.toLowerCase())
      );
    }

    // 排序
    if (sortField && sortDirection) {
      filteredRequests.sort((a, b) => {
        let aValue: string | number = a[sortField as keyof typeof a] as
          | string
          | number;
        let bValue: string | number = b[sortField as keyof typeof b] as
          | string
          | number;

        // 處理日期字串
        if (
          sortField === "date" ||
          sortField === "createdAt" ||
          sortField === "updatedAt"
        ) {
          aValue = new Date(aValue || 0).getTime();
          bValue = new Date(bValue || 0).getTime();
        }

        // 處理數字
        if (sortField === "days") {
          aValue = Number(aValue) || 0;
          bValue = Number(bValue) || 0;
        }

        // 處理字串
        if (typeof aValue === "string") {
          aValue = aValue.toLowerCase();
          bValue = (bValue as string).toLowerCase();
        }

        if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
        if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
        return 0;
      });
    }

    // 分頁計算
    const total = filteredRequests.length;
    const totalPages = Math.ceil(total / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedRequests = filteredRequests.slice(startIndex, endIndex);

    return NextResponse.json({
      requests: paginatedRequests,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: total,
        itemsPerPage: limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Server Error";
    return NextResponse.json({ message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { id, status } = await request.json();
    if (!id || !status) {
      return NextResponse.json(
        { message: "Missing id or status" },
        { status: 400 }
      );
    }

    // 先取得舊狀態和員工資料
    const existing = await getLeaveRequestById(String(id));
    if (!existing) {
      return NextResponse.json({ message: "找不到該筆申請" }, { status: 404 });
    }

    // 取得員工當前剩餘假天數
    const employees = await readEmployees();
    const employee = employees.find(
      (e: EmployeeRow) => e.email === existing.employee_email
    );

    if (!employee) {
      return NextResponse.json(
        { message: "找不到該員工資料" },
        { status: 404 }
      );
    }

    const usedDays = parseFloat(existing.days || "0");
    const remainingField = `剩餘${existing.type}` as keyof EmployeeRow;
    const currentRemainingDays = Number(employee[remainingField] || "0");

    // 驗證狀態變更的合理性
    if (existing.status === status) {
      return NextResponse.json({
        success: true,
        message: "狀態無變更",
        request: existing,
      });
    }

    // 從非已核准 -> 已核准：檢查是否有足夠假天數
    if (existing.status !== "approved" && status === "approved") {
      if (currentRemainingDays < usedDays) {
        return NextResponse.json(
          {
            success: false,
            message: `員工${existing.type}剩餘天數不足！目前剩餘：${currentRemainingDays}天，申請天數：${usedDays}天`,
          },
          { status: 400 }
        );
      }
    }

    const updatedRequest = await updateLeaveRequestStatus(String(id), status);

    if (updatedRequest) {
      // 從非已核准 -> 已核准：扣除天數（已驗證足夠）
      if (existing.status !== "approved" && status === "approved") {
        await updateEmployeeRemainingDays(
          updatedRequest.employee_email,
          updatedRequest.type,
          usedDays
        );
      }

      // 從已核准 -> 非已核准：加回天數
      if (existing.status === "approved" && status !== "approved") {
        // 重新計算原始剩餘天數（核准前的剩餘天數）
        // 目前剩餘天數 + 請假天數 = 核准前的剩餘天數
        const originalRemainingDays = currentRemainingDays + usedDays;

        // 當時實際扣除的天數 = min(請假天數, 核准前的剩餘天數)
        const actualDeductedDays = Math.min(usedDays, originalRemainingDays);

        // 只加回實際扣除的天數
        if (actualDeductedDays > 0) {
          await restoreEmployeeRemainingDays(
            updatedRequest.employee_email,
            updatedRequest.type,
            actualDeductedDays
          );
        }
      }

      // const employee = await findEmployeeByEmail(updatedRequest.employee_email);
      // if (employee) {
      //   await sendLeaveStatusUpdateEmail(updatedRequest, employee);
      // }

      return NextResponse.json({
        success: true,
        message: "狀態更新成功",
        request: updatedRequest,
      });
    } else {
      return NextResponse.json({ message: "找不到該筆申請" }, { status: 404 });
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Server Error";
    return NextResponse.json({ message }, { status: 500 });
  }
}
