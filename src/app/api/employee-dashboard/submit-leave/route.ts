import { NextResponse } from "next/server";
import { addLeaveRequest, findEmployeeByEmail } from "@/lib/sheets";
// import { sendLeaveRequestEmail } from "@/lib/email";

export async function POST(request: Request) {
  try {
    const url = new URL(request.url);
    const email = url.searchParams.get("email");

    if (!email) {
      return NextResponse.json(
        { success: false, message: "Email parameter is required" },
        { status: 400 }
      );
    }

    const employee = await findEmployeeByEmail(email);
    if (!employee) {
      return NextResponse.json(
        { success: false, message: "找不到該員工" },
        { status: 404 }
      );
    }

    const { date, period, type, days, reason } = await request.json();

    if (!date || !period || !type || !days || !reason) {
      return NextResponse.json(
        { success: false, message: "缺少必要欄位" },
        { status: 400 }
      );
    }

    // 驗證申請天數
    const requestedDays = parseFloat(days);
    if (isNaN(requestedDays) || requestedDays <= 0) {
      return NextResponse.json(
        { success: false, message: "請假天數必須為正數" },
        { status: 400 }
      );
    }

    // 檢查剩餘假天數是否足夠
    const remainingField = `剩餘${type}` as keyof typeof employee;
    const remainingDays = Number(employee[remainingField] || "0");

    if (remainingDays < requestedDays) {
      return NextResponse.json(
        {
          success: false,
          message: `${type}剩餘天數不足！目前剩餘：${remainingDays}天，申請天數：${requestedDays}天`,
        },
        { status: 400 }
      );
    }

    const newRequest = await addLeaveRequest({
      employee_email: email,
      date,
      period,
      type,
      days: String(days),
      reason,
      status: "pending",
    });

    // // 寄送郵件通知（失敗時不影響假單提交）
    // try {
    //   await sendLeaveRequestEmail(newRequest, employee);
    // } catch (emailError) {
    //   console.error("郵件發送失敗，但假單已成功提交:", emailError);
    //   // 郵件發送失敗不影響假單提交的成功
    // }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Server Error";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
