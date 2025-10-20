"use client";

import React, { useState, useEffect, useCallback } from "react";
import OverviewTab from "./components/OverviewTab";
import EmployeeManagementTab from "./components/EmployeeManagementTab";
import RequestApprovalTab from "./components/RequestApprovalTab";
import OvertimeManagementTab from "./components/OvertimeManagementTab";
import AddEditEmployeeForm from "./components/AddEditEmployeeForm";
import { OverviewResponse, EmployeeItem } from "./types";

export default function AdminDashboard() {
  const [tab, setTab] = useState("overview");
  // 狀態
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  // 移除未使用的 requests 和 pagination 狀態（現在由 RequestApprovalTab 組件自己管理）
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [userName, setUserName] = useState("管理員");
  const [canSwitchRole, setCanSwitchRole] = useState(false);

  // 移除未使用的分頁和篩選狀態（現在由各自組件管理）
  const [employeeFilters, setEmployeeFilters] = useState({
    status: "",
    department: "",
  });

  // 排序狀態
  const [sortField, setSortField] = useState("createdAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  // 員工編輯狀態
  const [editingEmployee, setEditingEmployee] = useState<EmployeeItem | null>(
    null
  );
  const [isEditMode, setIsEditMode] = useState(false);

  // 載入使用者資訊
  useEffect(() => {
    const storedUserName = localStorage.getItem("userName");
    const storedCanSwitchRole = localStorage.getItem("canSwitchRole");
    if (storedUserName) {
      setUserName(storedUserName);
    }
    if (storedCanSwitchRole === "true") {
      setCanSwitchRole(true);
    }
  }, []);

  // 切換到員工後台
  const handleSwitchToEmployee = () => {
    window.location.href = "/employee-dashboard";
  };

  // 登出功能
  const handleLogout = () => {
    // 清除本地儲存的登入資訊
    localStorage.removeItem("userRole");
    localStorage.removeItem("userName");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("canSwitchRole");

    // 重導向到首頁
    window.location.href = "/";
  };

  // 載入總覽資料的函數
  const loadOverviewData = async (page = 1, limit = 5) => {
    setError("");
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });

      const res = await fetch(
        `/api/admin-dashboard/overview?${params.toString()}`
      );
      if (!res.ok) throw new Error("載入失敗");

      const data: unknown = await res.json();
      const ok = typeof data === "object" && data !== null && "stats" in data;
      if (!ok) throw new Error("資料格式錯誤");

      setOverview(data as OverviewResponse);
    } catch {
      setOverview(null);
      setError("載入失敗");
    } finally {
      setLoading(false);
    }
  };

  // 載入員工資料的函數（用於員工管理分頁）
  const loadEmployeesWithFilters = useCallback(async () => {
    const params = new URLSearchParams();
    if (sortField) {
      params.append("sortField", sortField);
      params.append("sortDirection", sortDirection);
    }
    if (employeeFilters.status) {
      params.append("status", employeeFilters.status);
    }
    if (employeeFilters.department) {
      params.append("department", employeeFilters.department);
    }

    try {
      const res = await fetch(
        `/api/admin-dashboard/employees?${params.toString()}`
      );
      if (!res.ok) throw new Error("載入失敗");
      const data: EmployeeItem[] = await res.json();
      setEmployees(Array.isArray(data) ? data : []);
    } catch {
      setEmployees([]);
      setError("載入失敗");
    }
  }, [sortField, sortDirection, employeeFilters]);

  // 載入所有在職員工資料的函數（用於補休管理分頁）
  const loadAllActiveEmployees = useCallback(async () => {
    const params = new URLSearchParams();
    params.append("status", "在職"); // 只載入在職員工
    params.append("sortField", "name");
    params.append("sortDirection", "asc");

    try {
      const res = await fetch(
        `/api/admin-dashboard/employees?${params.toString()}`
      );
      if (!res.ok) throw new Error("載入失敗");
      const data: EmployeeItem[] = await res.json();
      setEmployees(Array.isArray(data) ? data : []);
    } catch {
      setEmployees([]);
      setError("載入失敗");
    }
  }, []);

  // 依分頁載入資料
  useEffect(() => {
    setError("");
    setLoading(true);
    if (tab === "overview") {
      loadOverviewData();
    } else if (tab === "employees") {
      // 員工管理分頁：使用過濾條件載入員工資料
      loadEmployeesWithFilters().finally(() => setLoading(false));
    } else if (tab === "overtime") {
      // 補休管理分頁：載入所有在職員工
      loadAllActiveEmployees().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [tab, loadEmployeesWithFilters, loadAllActiveEmployees]);

  // 處理新增員工表單提交
  const addEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    // 獲取當前用戶的 email 作為認證資訊
    const userEmail = localStorage.getItem("userEmail");
    if (!userEmail) {
      setError("無法獲取用戶認證資訊，請重新登入");
      setLoading(false);
      return;
    }

    const data = {
      userEmail, // 添加用戶認證資訊
      name: formData.get("name") as string,
      email: formData.get("email") as string,
      password: formData.get("password") as string, // 新增密碼欄位
      hireDate: formData.get("hireDate") as string,
      department: formData.get("department") as string,
      // 各種假別的天數設定
      特休: formData.get("特休") as string,
      補休: formData.get("補休") as string,
      事假: formData.get("事假") as string,
      病假: formData.get("病假") as string,
      喪假: formData.get("喪假") as string,
      育嬰假: formData.get("育嬰假") as string,
      產假: formData.get("產假") as string,
      婚假: formData.get("婚假") as string,
      // 各種假別的剩餘天數
      剩餘特休: formData.get("剩餘特休") as string,
      剩餘補休: formData.get("剩餘補休") as string,
      剩餘事假: formData.get("剩餘事假") as string,
      剩餘病假: formData.get("剩餘病假") as string,
      剩餘喪假: formData.get("剩餘喪假") as string,
      剩餘育嬰假: formData.get("剩餘育嬰假") as string,
      剩餘產假: formData.get("剩餘產假") as string,
      剩餘婚假: formData.get("剩餘婚假") as string,
      notes: (formData.get("notes") as string) || "",
      status: formData.get("status") as string,
      terminationDate: formData.get("terminationDate") as string,
      role: formData.get("role") as string,
    };

    try {
      const method = isEditMode ? "PUT" : "POST";
      const res = await fetch("/api/admin-dashboard/employees", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await res.json();
      if (result.success) {
        alert(isEditMode ? "員工更新成功！" : "員工新增成功！");
        form.reset();
        // 如果目前在員工管理分頁，重新載入資料
        if (tab === "employees") {
          setTab("overview"); // 先切換
          setTimeout(() => setTab("employees"), 100); // 再切回來觸發重新載入
        }
        // 編輯模式完成後回到員工管理頁面
        if (isEditMode) {
          setTab("employees");
        }
      } else {
        setError(
          result.error ||
            result.message ||
            (isEditMode ? "更新失敗" : "新增失敗")
        );
      }
    } catch {
      setError("伺服器錯誤");
    } finally {
      setLoading(false);
    }
  };

  // 移除未使用的請假相關函數（現在由 RequestApprovalTab 組件處理）

  // 處理排序
  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
    // 重置到第一頁（員工管理不需要分頁）
  };

  // 取得排序圖示
  const getSortIcon = (field: string) => {
    if (sortField !== field) return "↕";
    return sortDirection === "asc" ? "↑" : "↓";
  };

  // 處理員工篩選條件變更
  const handleEmployeeFilterChange = (filters: {
    status: string;
    department: string;
  }) => {
    setEmployeeFilters(filters);
  };

  // 處理編輯員工
  const handleEditEmployee = (employee: EmployeeItem) => {
    setEditingEmployee(employee);
    setIsEditMode(true);
    setTab("add-employee");
  };

  // 處理新增員工按鈕
  const handleAddEmployee = () => {
    setEditingEmployee(null);
    setIsEditMode(false);
    setTab("add-employee");
  };

  // 處理重置按鈕
  const handleReset = () => {
    if (isEditMode && editingEmployee) {
      // 編輯模式：恢復到原始資料
      // Since the form is now a controlled component,
      // we can just reset the state to the original employee data.
      // The form fields will update automatically.
    } else {
      // 新增模式：清空表單
      const form = document.querySelector(
        "#add-employee form"
      ) as HTMLFormElement;
      if (form) {
        form.reset();
      }
    }
  };

  // 移除未使用的補休管理相關函數（現在由 OvertimeManagementTab 組件處理）

  return (
    <div className="container">
      <div
        className="dashboard"
        style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}
      >
        <div className="header">
          <h1>為你社區服務｜人員出勤系統｜管理後台</h1>
          <div className="user-info">
            <span>
              歡迎，<span id="user-name">{userName}</span>
            </span>
            <div className="user-actions">
              {canSwitchRole && (
                <button
                  className="switch-role-btn"
                  onClick={handleSwitchToEmployee}
                  title="切換到員工後台"
                >
                  員工後台
                </button>
              )}
              <button className="logout-btn" onClick={handleLogout}>
                登出
              </button>
            </div>
          </div>
        </div>
        <div className="nav-tabs">
          <button
            className={`nav-tab${tab === "overview" ? " active" : ""}`}
            onClick={() => setTab("overview")}
          >
            總覽
          </button>
          <button
            className={`nav-tab${tab === "employees" ? " active" : ""}`}
            onClick={() => setTab("employees")}
          >
            員工管理
          </button>
          <button
            className={`nav-tab${tab === "requests" ? " active" : ""}`}
            onClick={() => setTab("requests")}
          >
            請假審核
          </button>
          <button
            className={`nav-tab${tab === "overtime" ? " active" : ""}`}
            onClick={() => setTab("overtime")}
          >
            補休管理
          </button>
        </div>
        <div
          className="content"
          style={{ flex: 1, minHeight: "calc(100vh - 200px)" }}
        >
          {error && (
            <div style={{ color: "red", marginBottom: 16 }}>{error}</div>
          )}
          {loading && (
            <div
              style={{
                minHeight: "400px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              載入中...
            </div>
          )}
          {/* 總覽頁面 */}
          {tab === "overview" && (
            <OverviewTab
              overview={overview}
              loading={loading}
              error={error}
              onRefresh={loadOverviewData}
            />
          )}
          {/* 員工管理頁面 */}
          {tab === "employees" && (
            <EmployeeManagementTab
              employees={employees}
              loading={loading}
              handleSort={handleSort}
              getSortIcon={getSortIcon}
              handleAddEmployee={handleAddEmployee}
              handleEditEmployee={handleEditEmployee}
              handleFilterChange={handleEmployeeFilterChange}
            />
          )}
          {/* 請假審核頁面 */}
          {tab === "requests" && <RequestApprovalTab />}
          {/* 補休管理頁面 */}
          {tab === "overtime" && (
            <OvertimeManagementTab employees={employees} />
          )}
          {/* 新增/編輯員工頁面 */}
          {tab === "add-employee" && (
            <AddEditEmployeeForm
              isEditMode={isEditMode}
              editingEmployee={editingEmployee}
              loading={loading}
              error={error}
              addEmployee={addEmployee}
              handleReset={handleReset}
            />
          )}
        </div>
      </div>
      <style jsx>{`
        .form-actions {
          display: flex;
          justify-content: flex-end;
          gap: 1rem;
          margin-top: 1.5rem;
        }
        .btn {
          padding: 0.75rem 1.5rem;
          border-radius: 8px;
          font-size: 1rem;
          font-weight: 500;
          cursor: pointer;
          transition: background-color 0.3s ease, transform 0.2s ease;
          border: none;
        }
        .btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
        }
        .btn-success {
          background-color: #667eea;
          color: white;
        }
        .btn-success:hover {
          background-color: #5a6fd8;
        }
        .btn-secondary {
          background-color: #f8f9fa;
          color: #333;
          border: 1px solid #dee2e6;
        }
        .btn-secondary:hover {
          background-color: #e9ecef;
        }
        /* 移除 form-group 的間距，因為 form-actions 已經有 margin-top */
        .form-actions.form-group {
          margin-bottom: 0;
        }
        .status-select {
          padding: 5px 10px;
          border-radius: 5px;
          border: 1px solid #ccc;
          background-color: #fff;
          cursor: pointer;
        }
        .status-select.status-pending {
          border-color: #ffc107;
          background-color: #fff3cd;
          color: #856404;
        }
        .status-select.status-approved {
          border-color: #28a745;
          background-color: #d4edda;
          color: #155724;
        }
        .status-select.status-rejected {
          border-color: #dc3545;
          background-color: #f8d7da;
          color: #721c24;
        }
        .filter-controls {
          display: flex;
          gap: 1rem;
          margin-bottom: 1.5rem;
          padding: 1rem;
          background-color: #f8f9fa;
          border-radius: 8px;
          flex-wrap: wrap;
          align-items: end;
        }
        .filter-group {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }
        .filter-group label {
          font-weight: 500;
          color: #333;
          font-size: 0.9rem;
        }
        .filter-group select {
          padding: 0.5rem;
          border: 1px solid #ddd;
          border-radius: 4px;
          background-color: white;
          min-width: 120px;
        }
        .pagination-controls {
          margin-top: 1.5rem;
          padding: 1rem;
          border-top: 1px solid #eee;
        }
        .pagination-info {
          text-align: center;
          color: #666;
          margin-bottom: 1rem;
          font-size: 0.9rem;
        }
        .pagination-buttons {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 0.5rem;
        }
        .page-numbers {
          display: flex;
          gap: 0.25rem;
        }
        .page-numbers .btn {
          min-width: 40px;
          padding: 0.5rem;
        }
        .btn-primary {
          background-color: #667eea;
          color: white;
        }
        .btn-primary:hover {
          background-color: #5a6fd8;
        }
        .btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .sortable-header {
          cursor: pointer;
          user-select: none;
          position: relative;
          padding-right: 20px;
        }
        .sortable-header:hover {
          background-color: #f8f9fa;
        }
        .sortable-header::after {
          content: "";
          position: absolute;
          right: 8px;
          top: 50%;
          transform: translateY(-50%);
        }
        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
        }
        .btn-sm {
          padding: 0.25rem 0.5rem;
          font-size: 0.875rem;
        }
        .form-section {
          margin: 2rem 0;
          padding: 1.5rem;
          background-color: #f8f9fa;
          border-radius: 8px;
          border: 1px solid #e9ecef;
        }
        .form-section h4 {
          margin: 0 0 1.5rem 0;
          color: #495057;
          font-size: 1.1rem;
          font-weight: 600;
          border-bottom: 2px solid #dee2e6;
          padding-bottom: 0.5rem;
        }
        .form-group select {
          background-color: #fff;
          border: 2px solid #e1e5e9;
          border-radius: 6px;
          padding: 0.75rem;
          font-size: 1rem;
          width: 100%;
          transition: all 0.3s ease;
          appearance: none;
          background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e");
          background-position: right 0.5rem center;
          background-repeat: no-repeat;
          background-size: 1.5em 1.5em;
        }
        .form-group select:focus {
          outline: none;
          border-color: #667eea;
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }
        .form-group select:hover {
          border-color: #c7d2fe;
        }
        .form-group input[type="number"] {
          background-color: #fff;
          border: 2px solid #e1e5e9;
          border-radius: 6px;
          padding: 0.75rem;
          font-size: 1rem;
          transition: all 0.3s ease;
        }
        .form-group input[type="number"]:focus {
          outline: none;
          border-color: #667eea;
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }
        .form-group input[type="number"]:hover {
          border-color: #c7d2fe;
        }
        .remaining-days {
          font-weight: 600;
          padding: 0.25rem 0.5rem;
          border-radius: 4px;
          font-size: 0.9rem;
        }
        .remaining-days.sufficient {
          background-color: #d1fae5;
          color: #065f46;
        }
        .remaining-days.insufficient {
          background-color: #fee2e2;
          color: #991b1b;
        }
        .leave-stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1rem;
          margin-top: 1rem;
        }
        .leave-stat-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 1rem;
          background-color: #f8f9fa;
          border-radius: 8px;
          border: 1px solid #e9ecef;
          transition: all 0.3s ease;
        }
        .leave-stat-item:hover {
          background-color: #e9ecef;
          transform: translateY(-2px);
          box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
        }
        .leave-type {
          font-weight: 600;
          color: #495057;
          font-size: 1rem;
        }
        .leave-count {
          font-weight: 700;
          color: #667eea;
          font-size: 1.1rem;
        }
        .container {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          max-width: 1400px;
          margin: 0 auto;
          padding: 0 20px;
        }
        .dashboard {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }
        .content {
          flex: 1;
          min-height: calc(100vh - 200px);
        }
        .tab-content {
          min-height: 400px;
        }
        .card {
          min-height: 200px;
        }
        .table-container {
          min-height: 300px;
          overflow-x: auto;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 1rem;
          background-color: white;
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }
        thead {
          background-color: #f8f9fa;
        }
        th {
          padding: 12px 16px;
          text-align: left;
          font-weight: 600;
          color: #495057;
          border-bottom: 2px solid #dee2e6;
          white-space: nowrap;
          font-size: 0.9rem;
        }
        td {
          padding: 12px 16px;
          border-bottom: 1px solid #dee2e6;
          color: #495057;
          font-size: 0.9rem;
        }
        tbody tr:hover {
          background-color: #f8f9fa;
        }
        tbody tr:last-child td {
          border-bottom: none;
        }
        .loading-container {
          min-height: 400px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.2rem;
          color: #666;
        }
        .form-help {
          display: block;
          margin-top: 0.25rem;
          font-size: 0.8rem;
          color: #6c757d;
        }
        .readonly {
          background-color: #f8f9fa;
          color: #6c757d;
          cursor: not-allowed;
        }
        .btn-outline {
          background-color: transparent;
          color: #667eea;
          border: 2px solid #667eea;
        }
        .btn-outline:hover:not(:disabled) {
          background-color: #667eea;
          color: white;
        }
        .btn-primary {
          background-color: #667eea;
          color: white;
          border: 2px solid #667eea;
        }
        .btn-primary:hover:not(:disabled) {
          background-color: #5a6fd8;
          border-color: #5a6fd8;
        }
        .hint-text {
          font-size: 0.9rem;
          color: #6c757d;
          margin-bottom: 1.5rem;
          padding: 0.75rem 1rem;
          background-color: #f8f9fa;
          border-radius: 8px;
          border: 1px solid #e9ecef;
        }
        .user-actions {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }
        .switch-role-btn {
          padding: 0.5rem 1rem;
          background-color: #f8f9fa;
          color: #495057;
          border: 1px solid #dee2e6;
          border-radius: 6px;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.3s ease;
        }
        .switch-role-btn:hover {
          background-color: #e9ecef;
          border-color: #adb5bd;
          transform: translateY(-1px);
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }
      `}</style>
    </div>
  );
}
