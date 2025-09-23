import { NextResponse } from "next/server";
import { addEmployee, updateEmployee, findEmployeeByEmail } from "@/lib/sheets";
import { hashPassword } from "@/lib/auth";

// 權限檢查函數
async function checkAdminPermission(
  request: Request
): Promise<{ success: boolean; message?: string; userEmail?: string }> {
  try {
    const body = await request.clone().json();
    const { userEmail } = body;

    if (!userEmail) {
      return { success: false, message: "缺少用戶認證資訊" };
    }

    // 檢查是否為超級管理員
    if (userEmail === "wesleyabctw.it@gmail.com") {
      return { success: true, userEmail };
    }

    // 檢查是否為管理者角色的員工
    const employee = await findEmployeeByEmail(userEmail);
    if (!employee) {
      return { success: false, message: "找不到用戶資訊" };
    }

    if (employee.role !== "管理者") {
      return { success: false, message: "權限不足，只有管理者可以執行此操作" };
    }

    return { success: true, userEmail };
  } catch {
    return { success: false, message: "權限驗證失敗" };
  }
}

export async function GET(request: Request) {
  try {
    const { readEmployees } = await import("@/lib/sheets");
    const url = new URL(request.url);
    const sortField = url.searchParams.get("sortField");
    const sortDirection = url.searchParams.get("sortDirection") as
      | "asc"
      | "desc"
      | null;
    const statusFilter = url.searchParams.get("status");
    const departmentFilter = url.searchParams.get("department");

    let employees = await readEmployees();

    // Filtering
    if (statusFilter) {
      employees = employees.filter((emp) => emp.status === statusFilter);
    }
    if (departmentFilter) {
      employees = employees.filter(
        (emp) => emp.department === departmentFilter
      );
    }

    // Sorting
    if (sortField && sortDirection) {
      employees.sort((a, b) => {
        let aValue: string | number = a[sortField as keyof typeof a] as
          | string
          | number;
        let bValue: string | number = b[sortField as keyof typeof b] as
          | string
          | number;

        // 處理日期字串
        if (sortField === "hireDate") {
          aValue = new Date(aValue || 0).getTime();
          bValue = new Date(bValue || 0).getTime();
        }

        // 處理數字
        if (sortField === "annualLeave" || sortField === "compensatoryLeave") {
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

    return NextResponse.json(employees);
  } catch (error) {
    console.error("讀取員工資料錯誤:", error);
    return NextResponse.json({ error: "讀取員工資料失敗" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    // 權限檢查
    const authCheck = await checkAdminPermission(request);
    if (!authCheck.success) {
      return NextResponse.json({ error: authCheck.message }, { status: 403 });
    }

    const body = await request.json();
    const {
      name,
      email,
      password,
      hireDate,
      department,
      status,
      terminationDate,
      role,
      特休,
      補休,
      事假,
      病假,
      喪假,
      育嬰假,
      產假,
      婚假,
      notes,
    } = body;

    // 驗證必填欄位
    if (!name || !email || !password || !hireDate) {
      return NextResponse.json(
        {
          error: "姓名、email、密碼和到職日期為必填欄位",
        },
        { status: 400 }
      );
    }

    // 加密密碼
    const hashedPassword = await hashPassword(password);

    // 新增員工到資料庫
    const newEmployee = await addEmployee({
      name,
      email,
      password: hashedPassword,
      hireDate,
      department: department || "",
      status: status || "在職",
      terminationDate: terminationDate || "",
      role: role || "員工",
      特休: 特休 || "0",
      補休: 補休 || "0",
      事假: 事假 || "0",
      病假: 病假 || "0",
      喪假: 喪假 || "0",
      育嬰假: 育嬰假 || "0",
      產假: 產假 || "0",
      婚假: 婚假 || "0",
      notes: notes || "",
    });

    return NextResponse.json({
      success: true,
      message: "員工新增成功",
      employee: newEmployee,
    });
  } catch (error) {
    console.error("新增員工錯誤:", error);
    return NextResponse.json(
      {
        error: "新增員工失敗",
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    // 權限檢查
    const authCheck = await checkAdminPermission(request);
    if (!authCheck.success) {
      return NextResponse.json({ error: authCheck.message }, { status: 403 });
    }

    const body = await request.json();
    const {
      email,
      name,
      password,
      hireDate,
      department,
      status,
      terminationDate,
      role,
      特休,
      補休,
      事假,
      病假,
      喪假,
      育嬰假,
      產假,
      婚假,
      剩餘特休,
      剩餘補休,
      剩餘事假,
      剩餘病假,
      剩餘喪假,
      剩餘育嬰假,
      剩餘產假,
      剩餘婚假,
      notes,
    } = body;

    // 驗證必填欄位
    if (!email) {
      return NextResponse.json(
        {
          error: "員工 email 為必填欄位",
        },
        { status: 400 }
      );
    }

    // 準備更新資料
    const updateData: Record<string, string> = {
      name,
      hireDate,
      department: department || "",
      status: status,
      terminationDate: terminationDate,
      role: role,
      特休: 特休 || "0",
      補休: 補休 || "0",
      事假: 事假 || "0",
      病假: 病假 || "0",
      喪假: 喪假 || "0",
      育嬰假: 育嬰假 || "0",
      產假: 產假 || "0",
      婚假: 婚假 || "0",
      剩餘特休: 剩餘特休 || "0",
      剩餘補休: 剩餘補休 || "0",
      剩餘事假: 剩餘事假 || "0",
      剩餘病假: 剩餘病假 || "0",
      剩餘喪假: 剩餘喪假 || "0",
      剩餘育嬰假: 剩餘育嬰假 || "0",
      剩餘產假: 剩餘產假 || "0",
      剩餘婚假: 剩餘婚假 || "0",
      notes: notes || "",
    };

    // 只有提供密碼時才加密並更新
    if (password && password.trim() !== "") {
      updateData.password = await hashPassword(password);
    }

    // 更新員工資料
    const updatedEmployee = await updateEmployee(email, updateData);

    if (!updatedEmployee) {
      return NextResponse.json(
        {
          error: "找不到指定的員工",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "員工更新成功",
      employee: updatedEmployee,
    });
  } catch (error) {
    console.error("更新員工錯誤:", error);
    return NextResponse.json(
      {
        error: "更新員工失敗",
      },
      { status: 500 }
    );
  }
}
