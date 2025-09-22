import { NextResponse } from "next/server";
import { findEmployeeByEmail } from "@/lib/sheets";
import { verifyPassword } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "請提供 email 和密碼",
        },
        { status: 400 }
      );
    }

    // 檢查是否為超級管理員帳號
    if (email === "wesleyabctw.it@gmail.com") {
      // 管理員密碼暫時保持明文比較，之後可以改為加密
      if (password === "admin1234") {
        return NextResponse.json({
          success: true,
          role: "admin",
          name: "超級管理員",
          email: "wesleyabctw.it@gmail.com",
          canSwitchRole: true, // 超級管理員可以切換角色
        });
      } else {
        return NextResponse.json(
          {
            success: false,
            message: "管理員密碼錯誤",
          },
          { status: 401 }
        );
      }
    }

    // 如果不是管理員，則查詢員工資料庫
    try {
      // 從 Google Sheets 資料庫中查找員工
      const employee = await findEmployeeByEmail(email);

      if (!employee) {
        return NextResponse.json(
          {
            success: false,
            message: "找不到此 email 的員工帳號",
          },
          { status: 401 }
        );
      }

      // 驗證密碼 - 支持新舊密碼格式
      let passwordValid = false;

      // 如果密碼看起來是加密的（bcrypt hash 通常以 $2a$, $2b$, $2y$ 開頭）
      if (employee.password && employee.password.startsWith("$2")) {
        passwordValid = await verifyPassword(password, employee.password);
      } else {
        // 向後兼容：明文密碼比較
        passwordValid = employee.password === password;
      }

      if (!passwordValid) {
        return NextResponse.json(
          {
            success: false,
            message: "密碼錯誤",
          },
          { status: 401 }
        );
      }

      // 登入成功，根據員工角色回傳資訊
      const userRole = employee.role === "管理者" ? "admin" : "employee";
      return NextResponse.json({
        success: true,
        role: userRole,
        name: employee.name,
        email: employee.email,
        department: employee.department,
        canSwitchRole: employee.role === "管理者", // 只有管理者可以切換角色
      });
    } catch (dbError) {
      console.error("資料庫查詢錯誤:", dbError);
      return NextResponse.json(
        {
          success: false,
          message: "資料庫連線錯誤，請稍後再試",
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("登入 API 錯誤:", error);
    return NextResponse.json(
      {
        success: false,
        message: "登入時發生錯誤，請稍後再試",
      },
      { status: 500 }
    );
  }
}
