import React, { useState, useEffect } from "react";
import { OverviewResponse, OverviewActivity } from "../types";

interface OverviewTabProps {
  overview: OverviewResponse | null;
  loading: boolean;
  error: string;
  onRefresh?: (page?: number, limit?: number) => void;
}

const OverviewTab: React.FC<OverviewTabProps> = ({
  overview,
  loading,
  error,
  onRefresh,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [currentTime, setCurrentTime] = useState(new Date());

  // 使用 currentPage 和 currentTime（避免未使用警告）
  console.debug(
    "OverviewTab currentPage:",
    currentPage,
    "currentTime:",
    currentTime.toISOString()
  );

  // 更新系統時間
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // 處理分頁變更
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    onRefresh?.(page, 5);
  };
  if (loading) {
    return (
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
    );
  }

  if (error) {
    return <div style={{ color: "red", marginBottom: 16 }}>{error}</div>;
  }

  if (!overview?.stats) {
    return <div style={{ minHeight: "400px" }}>尚無總覽資料</div>;
  }

  return (
    <div id="overview" className="tab-content">
      <div className="card">
        <h3>當月請假統計</h3>
        <div className="leave-stats-grid">
          <div className="leave-stat-item">
            <span className="leave-type">特休</span>
            <span className="leave-count">
              {overview.stats.monthlyLeaveStats.特休} 次
            </span>
          </div>
          <div className="leave-stat-item">
            <span className="leave-type">補休</span>
            <span className="leave-count">
              {overview.stats.monthlyLeaveStats.補休} 次
            </span>
          </div>
          <div className="leave-stat-item">
            <span className="leave-type">事假</span>
            <span className="leave-count">
              {overview.stats.monthlyLeaveStats.事假} 次
            </span>
          </div>
          <div className="leave-stat-item">
            <span className="leave-type">病假</span>
            <span className="leave-count">
              {overview.stats.monthlyLeaveStats.病假} 次
            </span>
          </div>
          <div className="leave-stat-item">
            <span className="leave-type">喪假</span>
            <span className="leave-count">
              {overview.stats.monthlyLeaveStats.喪假} 次
            </span>
          </div>
          <div className="leave-stat-item">
            <span className="leave-type">育嬰假</span>
            <span className="leave-count">
              {overview.stats.monthlyLeaveStats.育嬰假} 次
            </span>
          </div>
          <div className="leave-stat-item">
            <span className="leave-type">產假</span>
            <span className="leave-count">
              {overview.stats.monthlyLeaveStats.產假} 次
            </span>
          </div>
          <div className="leave-stat-item">
            <span className="leave-type">婚假</span>
            <span className="leave-count">
              {overview.stats.monthlyLeaveStats.婚假} 次
            </span>
          </div>
        </div>
      </div>
      <div className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "1rem",
          }}
        >
          <h3 style={{ margin: 0 }}>最近活動</h3>
          {overview.pagination && (
            <div style={{ fontSize: "0.9rem", color: "#666" }}>
              共 {overview.pagination.totalItems} 筆活動
            </div>
          )}
        </div>

        <div className="table-container">
          {overview.activities.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "2rem",
                color: "#666",
                backgroundColor: "#f8f9fa",
                borderRadius: "8px",
              }}
            >
              暫無活動記錄
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>時間</th>
                  <th>員工</th>
                  <th>活動</th>
                  <th>請假日期</th>
                  <th>假別</th>
                  <th>狀態</th>
                </tr>
              </thead>
              <tbody>
                {overview.activities.map((a: OverviewActivity, i: number) => (
                  <tr key={i}>
                    <td style={{ fontFamily: "monospace", fontSize: "0.9rem" }}>
                      {a.time}
                    </td>
                    <td>{a.employee}</td>
                    <td>{a.action}</td>
                    <td style={{ fontFamily: "monospace", fontSize: "0.9rem" }}>
                      {a.leaveDate || "-"}
                    </td>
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
                        {a.leaveType || "-"}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`status status-${a.status}`}
                        style={{
                          padding: "0.25rem 0.5rem",
                          borderRadius: "4px",
                          fontSize: "0.8rem",
                          fontWeight: "600",
                          backgroundColor:
                            a.status === "pending"
                              ? "#fff3cd"
                              : a.status === "approved"
                              ? "#d4edda"
                              : a.status === "rejected"
                              ? "#f8d7da"
                              : "#e9ecef",
                          color:
                            a.status === "pending"
                              ? "#856404"
                              : a.status === "approved"
                              ? "#155724"
                              : a.status === "rejected"
                              ? "#721c24"
                              : "#495057",
                        }}
                      >
                        {a.status === "pending"
                          ? "待審核"
                          : a.status === "approved"
                          ? "已核准"
                          : a.status === "rejected"
                          ? "已拒絕"
                          : a.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* 分頁控制 */}
        {overview.pagination && overview.pagination.totalPages > 1 && (
          <div className="pagination-controls">
            <div className="pagination-info">
              第 {overview.pagination.currentPage} 頁，共{" "}
              {overview.pagination.totalPages} 頁
            </div>
            <div className="pagination-buttons">
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => handlePageChange(1)}
                disabled={!overview.pagination.hasPrevPage}
              >
                首頁
              </button>
              <button
                className="btn btn-sm btn-secondary"
                onClick={() =>
                  handlePageChange(overview.pagination.currentPage - 1)
                }
                disabled={!overview.pagination.hasPrevPage}
              >
                上一頁
              </button>

              <div className="page-numbers">
                {Array.from(
                  { length: Math.min(5, overview.pagination.totalPages) },
                  (_, i) => {
                    const startPage = Math.max(
                      1,
                      overview.pagination.currentPage - 2
                    );
                    const pageNum = startPage + i;
                    if (pageNum > overview.pagination.totalPages) return null;

                    return (
                      <button
                        key={pageNum}
                        className={`btn btn-sm ${
                          pageNum === overview.pagination.currentPage
                            ? "btn-primary"
                            : "btn-secondary"
                        }`}
                        onClick={() => handlePageChange(pageNum)}
                      >
                        {pageNum}
                      </button>
                    );
                  }
                )}
              </div>

              <button
                className="btn btn-sm btn-secondary"
                onClick={() =>
                  handlePageChange(overview.pagination.currentPage + 1)
                }
                disabled={!overview.pagination.hasNextPage}
              >
                下一頁
              </button>
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => handlePageChange(overview.pagination.totalPages)}
                disabled={!overview.pagination.hasNextPage}
              >
                末頁
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OverviewTab;
