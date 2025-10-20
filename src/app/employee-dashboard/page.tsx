"use client";

import React, { useState, useEffect } from "react";

type OverviewResponse = {
  leaveBalances: {
    [key: string]: {
      total: number;
      remaining: number;
      used: number;
    };
  };
  profile: {
    name: string;
    email: string;
    hireDate: string;
    department: string;
    notes: string;
    status: string;
    role: string;
    terminationDate?: string;
  };
};

type HistoryItem = {
  date: string;
  type: string;
  period: string;
  days: number;
  reason: string;
  status: "pending" | "approved" | "rejected" | string;
};

type OvertimeHistoryItem = {
  id: string;
  name: string;
  date: string;
  hours: string;
  description: string;
  created_at?: string;
};

type LeaveForm = {
  date: string;
  period: string;
  type: string;
  days: string;
  reason: string;
};

export default function EmployeeDashboard() {
  const [tab, setTab] = useState("overview");
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [overtimeHistory, setOvertimeHistory] = useState<OvertimeHistoryItem[]>(
    []
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [userName, setUserName] = useState("員工");
  const [canSwitchRole, setCanSwitchRole] = useState(false);

  // 篩選和排序狀態
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [sortField, setSortField] = useState("date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  // 日期驗證狀態
  const [dateError, setDateError] = useState("");

  // 請假天數驗證狀態
  const [daysError, setDaysError] = useState("");

  // 個人資料編輯狀態
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: "",
    password: "",
    hireDate: "",
    department: "",
    notes: "",
  });
  const [profileMessage, setProfileMessage] = useState("");

  // 移除未使用的 getTodayString 函數，因為現在允許選擇過去日期

  // 驗證日期是否有效
  const validateDate = (dateString: string) => {
    if (!dateString) {
      setDateError("");
      return true;
    }

    // 移除過去日期限制，允許補填假單
    setDateError("");
    return true;
  };

  // 驗證請假天數是否有效
  const validateDays = (type: string, days: string) => {
    if (!type || !days) {
      setDaysError("");
      return true;
    }

    const requestedDays = parseFloat(days);
    if (isNaN(requestedDays) || requestedDays <= 0) {
      setDaysError("請假天數必須為正數");
      return false;
    }

    if (!overview?.leaveBalances) {
      setDaysError("");
      return true;
    }

    const leaveType = type as keyof typeof overview.leaveBalances;
    const remainingDays = overview.leaveBalances[leaveType]?.remaining || 0;

    if (requestedDays > remainingDays) {
      setDaysError(`${type}剩餘天數不足！目前剩餘：${remainingDays}天`);
      return false;
    }

    setDaysError("");
    return true;
  };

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

  // 切換到管理後台
  const handleSwitchToAdmin = () => {
    window.location.href = "/admin-dashboard";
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
  // 請假申請表單
  const [form, setForm] = useState<LeaveForm>({
    date: "",
    period: "",
    type: "",
    days: "",
    reason: "",
  });
  const [submitMsg, setSubmitMsg] = useState("");

  // 依分頁載入資料
  useEffect(() => {
    setError("");
    setLoading(true);

    // 獲取當前使用者的 email
    const userEmail = localStorage.getItem("userEmail");
    if (!userEmail) {
      setError("無法獲取使用者資訊，請重新登入");
      setLoading(false);
      return;
    }

    if (tab === "overview") {
      fetch(
        `/api/employee-dashboard/overview?email=${encodeURIComponent(
          userEmail
        )}`
      )
        .then((res) => res.json())
        .then((data: OverviewResponse) => setOverview(data))
        .catch(() => setError("載入失敗"))
        .finally(() => setLoading(false));
    } else if (tab === "overtime") {
      fetch(
        `/api/employee-dashboard/overtime-history?email=${encodeURIComponent(
          userEmail
        )}`
      )
        .then((res) => res.json())
        .then((data: { activities: OvertimeHistoryItem[] }) =>
          setOvertimeHistory(data.activities || [])
        )
        .catch(() => setError("載入失敗"))
        .finally(() => setLoading(false));
    } else if (tab === "history") {
      const params = new URLSearchParams({
        email: userEmail,
      });

      if (selectedYear) params.append("year", selectedYear);
      if (selectedMonth) params.append("month", selectedMonth);
      if (selectedType) params.append("type", selectedType);
      if (sortField) {
        params.append("sortField", sortField);
        params.append("sortDirection", sortDirection);
      }

      fetch(`/api/employee-dashboard/leave-history?${params.toString()}`)
        .then((res) => res.json())
        .then((data: { history: HistoryItem[] }) => setHistory(data.history))
        .catch(() => setError("載入失敗"))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [
    tab,
    selectedYear,
    selectedMonth,
    selectedType,
    sortField,
    sortDirection,
  ]);

  // 處理篩選條件變更
  const handleFilterChange = (type: string, value: string) => {
    if (type === "year") {
      setSelectedYear(value);
    } else if (type === "month") {
      setSelectedMonth(value);
    } else if (type === "type") {
      setSelectedType(value);
    }
  };

  // 清除篩選條件
  const clearFilters = () => {
    setSelectedYear("");
    setSelectedMonth("");
    setSelectedType("");
  };

  // 處理排序
  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // 取得排序圖示
  const getSortIcon = (field: string) => {
    if (sortField !== field) return "↕";
    return sortDirection === "asc" ? "↑" : "↓";
  };

  // 處理個人資料更新
  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMessage("");
    setLoading(true);

    const userEmail = localStorage.getItem("userEmail");
    if (!userEmail) {
      setProfileMessage("無法獲取使用者資訊，請重新登入");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/employee-dashboard/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: userEmail,
          ...profileForm,
        }),
      });

      const data: { success: boolean; message: string } = await res.json();
      if (data.success) {
        setProfileMessage("個人資料更新成功！");
        setIsEditingProfile(false);

        // 重新載入總覽資料以顯示最新的個人資料
        const userEmail = localStorage.getItem("userEmail");
        if (userEmail) {
          try {
            const overviewRes = await fetch(
              `/api/employee-dashboard/overview?email=${encodeURIComponent(
                userEmail
              )}`
            );
            if (overviewRes.ok) {
              const overviewData: OverviewResponse = await overviewRes.json();
              setOverview(overviewData);
            }
          } catch (error) {
            console.error("重新載入總覽資料失敗:", error);
          }
        }
      } else {
        setProfileMessage(data.message || "更新失敗");
      }
    } catch {
      setProfileMessage("伺服器錯誤");
    } finally {
      setLoading(false);
    }
  };

  // 開始編輯個人資料
  const startEditingProfile = () => {
    if (overview?.profile) {
      setProfileForm({
        name: overview.profile.name,
        password: "", // 密碼不預填
        hireDate: overview.profile.hireDate,
        department: overview.profile.department || "",
        notes: overview.profile.notes || "",
      });
      setIsEditingProfile(true);
      setProfileMessage("");
    }
  };

  // 取消編輯個人資料
  const cancelEditingProfile = () => {
    setIsEditingProfile(false);
    setProfileForm({
      name: "",
      password: "",
      hireDate: "",
      department: "",
      notes: "",
    });
    setProfileMessage("");
  };

  // 處理請假申請表單送出
  const submitLeaveRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitMsg("");
    setLoading(true);

    // 獲取當前使用者的 email
    const userEmail = localStorage.getItem("userEmail");
    if (!userEmail) {
      setSubmitMsg("無法獲取使用者資訊，請重新登入");
      setLoading(false);
      return;
    }

    // 移除過去日期驗證，允許補填假單
    // if (!validateDate(form.date)) {
    //   setLoading(false);
    //   return;
    // }

    // 驗證請假天數
    if (!validateDays(form.type, form.days)) {
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(
        `/api/employee-dashboard/submit-leave?email=${encodeURIComponent(
          userEmail
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      const data: { success: boolean; message?: string } = await res.json();
      if (data.success) {
        setSubmitMsg("申請成功！");
        setForm({ date: "", period: "", type: "", days: "", reason: "" });
        setDaysError(""); // 清除驗證錯誤
        // 重新載入總覽資料以更新剩餘天數
        const userEmail = localStorage.getItem("userEmail");
        if (userEmail) {
          fetch(
            `/api/employee-dashboard/overview?email=${encodeURIComponent(
              userEmail
            )}`
          )
            .then((res) => res.json())
            .then((data: OverviewResponse) => setOverview(data))
            .catch(() => console.error("重新載入總覽資料失敗"));
        }
      } else {
        setSubmitMsg(data.message || "申請失敗");
      }
    } catch {
      setSubmitMsg("伺服器錯誤");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div
        className="dashboard"
        style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}
      >
        <div className="header">
          <h1>為你社區服務｜人員出勤系統｜員工後台</h1>
          <div className="user-info">
            <span>
              歡迎，<span id="user-name">{userName}</span>
            </span>
            <div className="user-actions">
              {canSwitchRole && (
                <button
                  className="switch-role-btn"
                  onClick={handleSwitchToAdmin}
                  title="切換到管理後台"
                >
                  管理後台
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
            className={`nav-tab${tab === "apply" ? " active" : ""}`}
            onClick={() => setTab("apply")}
          >
            請假申請
          </button>
          <button
            className={`nav-tab${tab === "history" ? " active" : ""}`}
            onClick={() => setTab("history")}
          >
            請假紀錄
          </button>
          <button
            className={`nav-tab${tab === "overtime" ? " active" : ""}`}
            onClick={() => setTab("overtime")}
          >
            補假紀錄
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
          {tab === "overview" && overview && !loading && (
            <div id="overview" className="tab-content">
              <div className="card">
                <h3>假期餘額</h3>
                <div className="leave-balance-grid">
                  {overview.leaveBalances &&
                    (() => {
                      // 定義假別顯示順序
                      const leaveOrder = [
                        "特休",
                        "婚假",
                        "產假",
                        "喪假",
                        "育嬰假",
                        "補休",
                      ];

                      return leaveOrder.map((leaveType) => {
                        const balance = overview.leaveBalances[leaveType];
                        if (!balance) return null;

                        return (
                          <div key={leaveType} className="leave-balance-item">
                            <div className="leave-balance-content">
                              <div className="leave-type">{leaveType}</div>
                              <div className="leave-details">
                                {leaveType === "補休" ? (
                                  // 補休只顯示剩餘天數
                                  <>
                                    <span className="remaining">
                                      {balance.remaining}
                                    </span>
                                    <span className="unit">天</span>
                                  </>
                                ) : (
                                  // 其他假別顯示 剩餘/總計 格式
                                  <>
                                    <span className="remaining">
                                      {balance.remaining}
                                    </span>
                                    <span className="separator">/</span>
                                    <span className="total">
                                      {balance.total}
                                    </span>
                                    <span className="unit">天</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      });
                    })()}
                </div>
              </div>
              <div className="card">
                <div className="card-header">
                  <h3>個人資料</h3>
                  {!isEditingProfile && (
                    <button onClick={startEditingProfile}>編輯資料</button>
                  )}
                </div>
                {!isEditingProfile ? (
                  <div className="profile-display">
                    <div className="form-row">
                      <div className="form-group">
                        <label>姓名</label>
                        <input
                          type="text"
                          value={overview.profile?.name || ""}
                          readOnly
                        />
                      </div>
                      <div className="form-group">
                        <label>Email</label>
                        <input
                          type="email"
                          value={overview.profile?.email || ""}
                          readOnly
                        />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>到職日</label>
                        <input
                          type="date"
                          value={overview.profile?.hireDate || ""}
                          readOnly
                        />
                      </div>
                      <div className="form-group">
                        <label>部門</label>
                        <input
                          type="text"
                          value={overview.profile?.department || "未設定"}
                          readOnly
                        />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>職位</label>
                        <input
                          type="text"
                          value={overview.profile?.role || "員工"}
                          readOnly
                        />
                      </div>
                      <div className="form-group">
                        <label>狀態</label>
                        <input
                          type="text"
                          value={overview.profile?.status || "在職"}
                          readOnly
                          style={{
                            color:
                              overview.profile?.status === "在職"
                                ? "#28a745"
                                : overview.profile?.status === "試用期"
                                ? "#ffc107"
                                : overview.profile?.status === "已離職"
                                ? "#dc3545"
                                : "#6c757d",
                          }}
                        />
                      </div>
                    </div>
                    {overview.profile?.notes && (
                      <div className="form-row">
                        <div className="form-group" style={{ width: "100%" }}>
                          <label>備註</label>
                          <textarea
                            value={overview.profile.notes}
                            readOnly
                            rows={3}
                            style={{ resize: "none" }}
                          />
                        </div>
                      </div>
                    )}
                    {overview.profile?.terminationDate && (
                      <div className="form-row">
                        <div className="form-group">
                          <label>離職日期</label>
                          <input
                            type="date"
                            value={overview.profile.terminationDate}
                            readOnly
                            style={{ color: "#dc3545" }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleProfileUpdate} className="profile-form">
                    <div className="form-row">
                      <div className="form-group">
                        <label htmlFor="profile-name">姓名</label>
                        <input
                          type="text"
                          id="profile-name"
                          value={profileForm.name}
                          onChange={(e) =>
                            setProfileForm((f) => ({
                              ...f,
                              name: e.target.value,
                            }))
                          }
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="profile-email">Email</label>
                        <input
                          type="email"
                          id="profile-email"
                          value={overview.profile?.email || ""}
                          readOnly
                          className="readonly"
                        />
                        <small className="form-help">Email 不可修改</small>
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label htmlFor="profile-password">密碼</label>
                        <input
                          type="password"
                          id="profile-password"
                          value={profileForm.password}
                          onChange={(e) =>
                            setProfileForm((f) => ({
                              ...f,
                              password: e.target.value,
                            }))
                          }
                          placeholder="留空表示不修改密碼"
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="profile-hire-date">到職日</label>
                        <input
                          type="date"
                          id="profile-hire-date"
                          value={profileForm.hireDate}
                          onChange={(e) =>
                            setProfileForm((f) => ({
                              ...f,
                              hireDate: e.target.value,
                            }))
                          }
                          required
                        />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label htmlFor="profile-department">部門</label>
                        <select
                          id="profile-department"
                          value={profileForm.department}
                          onChange={(e) =>
                            setProfileForm((f) => ({
                              ...f,
                              department: e.target.value,
                            }))
                          }
                        >
                          <option value="">請選擇部門</option>
                          <option value="技術部">技術部</option>
                          <option value="行銷部">行銷部</option>
                          <option value="人事部">人事部</option>
                          <option value="財務部">財務部</option>
                        </select>
                      </div>
                      <div className="form-group">{/* 空白欄位保持對齊 */}</div>
                    </div>
                    <div className="form-group">
                      <label htmlFor="profile-notes">備註</label>
                      <textarea
                        id="profile-notes"
                        value={profileForm.notes}
                        onChange={(e) =>
                          setProfileForm((f) => ({
                            ...f,
                            notes: e.target.value,
                          }))
                        }
                        placeholder="其他備註事項..."
                      />
                    </div>
                    <div className="form-actions">
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={cancelEditingProfile}
                      >
                        取消
                      </button>
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={loading}
                      >
                        {loading ? "更新中..." : "儲存"}
                      </button>
                    </div>
                    {profileMessage && (
                      <div
                        className={`profile-message ${
                          profileMessage.includes("成功") ? "success" : "error"
                        }`}
                      >
                        <div className="message-icon">
                          {profileMessage.includes("成功") ? "✓" : "⚠"}
                        </div>
                        <span>{profileMessage}</span>
                      </div>
                    )}
                  </form>
                )}
              </div>
            </div>
          )}
          {/* 請假申請頁面 */}
          {tab === "apply" && (
            <div id="apply" className="tab-content">
              <div className="card form-card">
                <div className="form-header">
                  <h3>請假申請</h3>
                  <p className="form-description">請填寫以下資訊提交請假申請</p>
                </div>
                <form onSubmit={submitLeaveRequest} className="leave-form">
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="leave-date">請假日期</label>
                      <input
                        type="date"
                        id="leave-date"
                        name="leave-date"
                        required
                        value={form.date}
                        onChange={(e) => {
                          const newDate = e.target.value;
                          setForm((f) => ({ ...f, date: newDate }));
                          validateDate(newDate);
                        }}
                      />
                      {dateError && (
                        <div className="field-error">
                          <span className="error-icon">⚠</span>
                          {dateError}
                        </div>
                      )}
                    </div>
                    <div className="form-group">
                      <label htmlFor="leave-period">時段</label>
                      <select
                        id="leave-period"
                        name="leave-period"
                        required
                        value={form.period}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, period: e.target.value }))
                        }
                      >
                        <option value="">請選擇時段</option>
                        <option value="全天">全天</option>
                        <option value="上午">上午</option>
                        <option value="下午">下午</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="leave-type">假別</label>
                      <select
                        id="leave-type"
                        name="leave-type"
                        required
                        value={form.type}
                        onChange={(e) => {
                          const newType = e.target.value;
                          setForm((f) => ({ ...f, type: newType }));
                          // 當假別改變時，重新驗證天數
                          if (form.days) {
                            validateDays(newType, form.days);
                          }
                        }}
                      >
                        <option value="">請選擇假別</option>
                        {overview?.leaveBalances &&
                          Object.entries(overview.leaveBalances).map(
                            ([leaveType, balance]) => (
                              <option key={leaveType} value={leaveType}>
                                {leaveType} (剩餘：{balance.remaining}天)
                              </option>
                            )
                          )}
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor="leave-days">天數</label>
                      <input
                        type="number"
                        id="leave-days"
                        name="leave-days"
                        min="0.5"
                        max={
                          form.type && overview?.leaveBalances
                            ? Math.min(
                                30,
                                overview.leaveBalances[
                                  form.type as keyof typeof overview.leaveBalances
                                ]?.remaining || 30
                              )
                            : 30
                        }
                        step="0.5"
                        required
                        value={form.days}
                        onChange={(e) => {
                          const newDays = e.target.value;
                          setForm((f) => ({ ...f, days: newDays }));
                          // 當天數改變時，立即驗證
                          if (form.type && newDays) {
                            validateDays(form.type, newDays);
                          }
                        }}
                        style={{
                          borderColor: daysError ? "#dc3545" : "#e1e5e9",
                        }}
                      />
                      {form.type && overview?.leaveBalances && (
                        <small
                          style={{
                            color: "#6c757d",
                            fontSize: "0.8rem",
                            marginTop: "0.25rem",
                            display: "block",
                          }}
                        >
                          最多可申請：
                          {overview.leaveBalances[
                            form.type as keyof typeof overview.leaveBalances
                          ]?.remaining || 0}
                          天
                        </small>
                      )}
                      {daysError && (
                        <div
                          style={{
                            color: "#dc3545",
                            fontSize: "0.8rem",
                            marginTop: "0.25rem",
                          }}
                        >
                          {daysError}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="form-group">
                    <label htmlFor="leave-reason">請假原因</label>
                    <textarea
                      id="leave-reason"
                      name="leave-reason"
                      placeholder="請詳細說明請假原因..."
                      required
                      value={form.reason}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, reason: e.target.value }))
                      }
                    ></textarea>
                  </div>
                  <div className="form-actions">
                    <button
                      type="submit"
                      className="btn btn-primary btn-large"
                      disabled={loading}
                    >
                      {loading ? "送出中..." : "提交申請"}
                    </button>
                    <button
                      type="reset"
                      className="btn btn-outline btn-large"
                      onClick={() => {
                        setForm({
                          date: "",
                          period: "",
                          type: "",
                          days: "",
                          reason: "",
                        });
                        setDateError("");
                        setSubmitMsg("");
                      }}
                    >
                      重置
                    </button>
                  </div>
                  {submitMsg && (
                    <div
                      className={`submit-message ${
                        submitMsg.includes("成功") ? "success" : "error"
                      }`}
                    >
                      <div className="message-icon">
                        {submitMsg.includes("成功") ? "✓" : "⚠"}
                      </div>
                      <span>{submitMsg}</span>
                    </div>
                  )}
                </form>
              </div>
            </div>
          )}
          {/* 補假紀錄頁面 */}
          {tab === "overtime" && !loading && (
            <div id="overtime" className="tab-content">
              <div className="card">
                <h3>補假紀錄</h3>
                <div className="table-container">
                  {overtimeHistory.length === 0 ? (
                    <div
                      style={{
                        textAlign: "center",
                        padding: "2rem",
                        color: "#666",
                        backgroundColor: "#f8f9fa",
                        borderRadius: "8px",
                      }}
                    >
                      尚無補假紀錄
                    </div>
                  ) : (
                    <table>
                      <thead>
                        <tr>
                          <th>活動名稱</th>
                          <th>活動日期</th>
                          <th>補休天數</th>
                          <th>活動描述</th>
                          <th>建立時間</th>
                        </tr>
                      </thead>
                      <tbody>
                        {overtimeHistory.map((activity) => (
                          <tr key={activity.id}>
                            <td>{activity.name}</td>
                            <td>{activity.date}</td>
                            <td>
                              <span
                                style={{
                                  padding: "0.2rem 0.5rem",
                                  borderRadius: "4px",
                                  fontSize: "0.8rem",
                                  fontWeight: "500",
                                  backgroundColor: "#e3f2fd",
                                  color: "#1565c0",
                                  border: "1px solid #bbdefb",
                                }}
                              >
                                {activity.hours} 天
                              </span>
                            </td>
                            <td>{activity.description || "-"}</td>
                            <td>
                              {activity.created_at
                                ? new Date(activity.created_at).toLocaleString(
                                    "zh-TW",
                                    {
                                      year: "numeric",
                                      month: "2-digit",
                                      day: "2-digit",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    }
                                  )
                                : "-"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}
          {/* 請假紀錄頁面 */}
          {tab === "history" && !loading && (
            <div id="history" className="tab-content">
              <div className="card">
                <h3>請假紀錄</h3>

                {/* 篩選控制項 */}
                <div className="filter-controls">
                  <div className="filter-group">
                    <label htmlFor="year-filter">年份：</label>
                    <select
                      id="year-filter"
                      value={selectedYear}
                      onChange={(e) =>
                        handleFilterChange("year", e.target.value)
                      }
                    >
                      <option value="">全部年份</option>
                      <option value="2024">2024</option>
                      <option value="2025">2025</option>
                    </select>
                  </div>

                  <div className="filter-group">
                    <label htmlFor="month-filter">月份：</label>
                    <select
                      id="month-filter"
                      value={selectedMonth}
                      onChange={(e) =>
                        handleFilterChange("month", e.target.value)
                      }
                    >
                      <option value="">全部月份</option>
                      {Array.from({ length: 12 }, (_, i) => {
                        const month = (i + 1).toString().padStart(2, "0");
                        return (
                          <option key={month} value={month}>
                            {month}月
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="filter-group">
                    <label htmlFor="type-filter">假別：</label>
                    <select
                      id="type-filter"
                      value={selectedType}
                      onChange={(e) =>
                        handleFilterChange("type", e.target.value)
                      }
                    >
                      <option value="">全部假別</option>
                      <option value="特休">特休</option>
                      <option value="補休">補休</option>
                      <option value="事假">事假</option>
                      <option value="病假">病假</option>
                      <option value="喪假">喪假</option>
                      <option value="育嬰假">育嬰假</option>
                      <option value="產假">產假</option>
                      <option value="婚假">婚假</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={clearFilters}
                  >
                    清除篩選
                  </button>
                </div>

                <div id="leave-history" className="table-container">
                  {history.length === 0 ? (
                    <span>尚無符合條件的請假紀錄</span>
                  ) : (
                    <table>
                      <thead>
                        <tr>
                          <th
                            className="sortable-header"
                            onClick={() => handleSort("date")}
                          >
                            日期 {getSortIcon("date")}
                          </th>
                          <th
                            className="sortable-header"
                            onClick={() => handleSort("type")}
                          >
                            假別 {getSortIcon("type")}
                          </th>
                          <th
                            className="sortable-header"
                            onClick={() => handleSort("period")}
                          >
                            時段 {getSortIcon("period")}
                          </th>
                          <th
                            className="sortable-header"
                            onClick={() => handleSort("days")}
                          >
                            天數 {getSortIcon("days")}
                          </th>
                          <th
                            className="sortable-header"
                            onClick={() => handleSort("reason")}
                          >
                            原因 {getSortIcon("reason")}
                          </th>
                          <th
                            className="sortable-header"
                            onClick={() => handleSort("status")}
                          >
                            狀態 {getSortIcon("status")}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {history.map((h: HistoryItem, i) => (
                          <tr key={i}>
                            <td>{h.date}</td>
                            <td>{h.type}</td>
                            <td>{h.period}</td>
                            <td>{h.days}</td>
                            <td>{h.reason}</td>
                            <td>
                              <span className={`status ${h.status}`}>
                                {h.status === "pending"
                                  ? "待審核"
                                  : h.status === "approved"
                                  ? "已核准"
                                  : h.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      <style jsx>{`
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
        /* 表單控制項樣式 */
        .form-group input,
        .form-group select,
        .form-group textarea {
          width: 100%;
          padding: 0.75rem 1rem;
          border: 2px solid #e1e5e9;
          border-radius: 8px;
          font-size: 1rem;
          transition: all 0.3s ease;
          background-color: #fff;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
        }
        .form-group input:focus,
        .form-group select:focus,
        .form-group textarea:focus {
          outline: none;
          border-color: #667eea;
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
          transform: translateY(-1px);
        }
        .form-group input:hover,
        .form-group select:hover,
        .form-group textarea:hover {
          border-color: #c7d2fe;
        }
        .form-group label {
          display: block;
          margin-bottom: 0.5rem;
          font-weight: 600;
          color: #374151;
          font-size: 0.95rem;
        }
        .form-group textarea {
          min-height: 100px;
          resize: vertical;
        }

        /* 按鈕樣式 */
        .btn {
          padding: 0.75rem 1.5rem;
          border-radius: 8px;
          font-size: 1rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          border: 2px solid transparent;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          text-decoration: none;
          min-width: 120px;
        }
        .btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }
        .btn:active {
          transform: translateY(0);
        }
        .btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
          box-shadow: none;
        }
        .btn-large {
          padding: 1rem 2rem;
          font-size: 1.1rem;
          min-width: 140px;
        }
        .btn-primary {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border-color: #667eea;
        }
        .btn-primary:hover:not(:disabled) {
          background: linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%);
          box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
        }
        .btn-outline {
          background-color: transparent;
          color: #667eea;
          border-color: #667eea;
        }
        .btn-outline:hover:not(:disabled) {
          background-color: #667eea;
          color: white;
          box-shadow: 0 6px 20px rgba(102, 126, 234, 0.3);
        }

        /* 表單操作區域 */
        .form-actions {
          display: flex;
          gap: 1rem;
          justify-content: center;
          margin-top: 2rem;
          padding-top: 1.5rem;
          border-top: 2px solid #f1f5f9;
        }

        /* 表單卡片樣式 */
        .form-card {
          max-width: 800px;
          margin: 0 auto;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
          border: 1px solid #e1e5e9;
        }
        .form-header {
          text-align: center;
          margin-bottom: 2rem;
          padding-bottom: 1rem;
          border-bottom: 2px solid #f1f5f9;
        }
        .form-header h3 {
          color: #1f2937;
          margin-bottom: 0.5rem;
          font-size: 1.5rem;
        }
        .form-description {
          color: #6b7280;
          font-size: 1rem;
          margin: 0;
        }
        .leave-form {
          padding: 0;
        }
        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.5rem;
          margin-bottom: 1.5rem;
        }
        @media (max-width: 768px) {
          .form-row {
            grid-template-columns: 1fr;
            gap: 1rem;
          }
        }

        /* 提交訊息樣式 */
        .submit-message {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 1rem 1.5rem;
          border-radius: 8px;
          font-weight: 600;
          margin-top: 1.5rem;
          animation: slideIn 0.3s ease-out;
        }
        .submit-message.success {
          background-color: #d1fae5;
          color: #065f46;
          border: 2px solid #10b981;
        }
        .submit-message.error {
          background-color: #fee2e2;
          color: #991b1b;
          border: 2px solid #ef4444;
        }
        .message-icon {
          font-size: 1.25rem;
          font-weight: bold;
        }
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* 欄位錯誤訊息樣式 */
        .field-error {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin-top: 0.5rem;
          padding: 0.5rem 0.75rem;
          background-color: #fef2f2;
          border: 1px solid #fecaca;
          border-radius: 6px;
          color: #dc2626;
          font-size: 0.875rem;
          font-weight: 500;
          animation: slideIn 0.2s ease-out;
        }
        .error-icon {
          font-size: 1rem;
          font-weight: bold;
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
        .leave-balance-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1rem;
          margin-top: 1rem;
        }
        .leave-balance-item {
          background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
          border: 2px solid #dee2e6;
          border-radius: 8px;
          padding: 1rem;
          transition: all 0.3s ease;
          position: relative;
          overflow: hidden;
        }
        .leave-balance-item:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
          border-color: #667eea;
        }
        .leave-balance-item::before {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
        }
        .leave-balance-content {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 0.5rem;
        }
        .leave-type {
          font-size: 1rem;
          font-weight: 600;
          color: #495057;
          white-space: nowrap;
        }
        .leave-details {
          display: flex;
          align-items: baseline;
          white-space: nowrap;
        }
        .remaining {
          font-size: 1.5rem;
          font-weight: 700;
          color: #667eea;
        }
        .separator {
          font-size: 1.2rem;
          color: #6c757d;
          margin: 0 0.25rem;
        }
        .total {
          font-size: 1.2rem;
          font-weight: 600;
          color: #495057;
        }
        .unit {
          font-size: 0.9rem;
          color: #6c757d;
          margin-left: 0.25rem;
        }
        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
        }
        .btn-sm {
          padding: 0.5rem 0.75rem;
          font-size: 0.875rem;
        }
        .profile-form {
          margin-top: 1rem;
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
        .profile-message {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 1rem 1.5rem;
          border-radius: 8px;
          font-weight: 600;
          margin-top: 1.5rem;
          animation: slideIn 0.3s ease-out;
        }
        .profile-message.success {
          background-color: #d1fae5;
          color: #065f46;
          border: 2px solid #10b981;
        }
        .profile-message.error {
          background-color: #fee2e2;
          color: #991b1b;
          border: 2px solid #ef4444;
        }
        .profile-message .message-icon {
          font-size: 1.25rem;
          font-weight: bold;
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
