"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // 處理統一登入
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (data.success) {
        // 儲存登入資訊到 localStorage
        localStorage.setItem("userRole", data.role);
        localStorage.setItem(
          "userName",
          data.name || (data.role === "admin" ? "管理員" : "員工")
        );
        localStorage.setItem("userEmail", email);
        localStorage.setItem(
          "canSwitchRole",
          data.canSwitchRole ? "true" : "false"
        );

        // 根據角色導向不同頁面，管理員預設進入管理後台
        if (data.role === "admin") {
          router.push("/admin-dashboard");
        } else {
          router.push("/employee-dashboard");
        }
      } else {
        setError(data.message || "登入失敗");
      }
    } catch {
      setError("伺服器錯誤");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page-container">
      <div className="login-container">
        <div className="logo">
          <h1>請假系統</h1>
          <p>員工假期管理平台</p>
        </div>
        {error && <div style={{ color: "red", marginBottom: 16 }}>{error}</div>}
        <div className="login-form">
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                required
                placeholder="請輸入您的 Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="password">密碼</label>
              <input
                type="password"
                id="password"
                required
                placeholder="請輸入密碼"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "登入中..." : "登入"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
