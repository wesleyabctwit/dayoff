import React, { useState, useEffect } from "react";
import { EmployeeItem } from "../types";

interface AddEditEmployeeFormProps {
  isEditMode: boolean;
  editingEmployee: EmployeeItem | null;
  loading: boolean;
  error: string;
  addEmployee: (e: React.FormEvent) => Promise<void>;
  handleReset: () => void;
}

const AddEditEmployeeForm: React.FC<AddEditEmployeeFormProps> = ({
  isEditMode,
  editingEmployee,
  loading,
  error,
  addEmployee,
  handleReset,
}) => {
  const [departments, setDepartments] = useState<string[]>([]);
  const [formData, setFormData] = useState<Partial<EmployeeItem>>({});

  useEffect(() => {
    if (isEditMode && editingEmployee) {
      // 在編輯模式下，不顯示現有密碼（設為空字串）
      setFormData({ ...editingEmployee, password: "" });
    } else {
      setFormData({
        department: "",
        status: "在職",
        role: "員工",
        terminationDate: "",
        notes: "",
        password: "",
      });
    }
  }, [isEditMode, editingEmployee]);

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const res = await fetch("/api/departments");
        if (!res.ok) throw new Error("Failed to fetch departments");
        const data = await res.json();
        setDepartments(data);
      } catch (error) {
        console.error(error);
        // Set default departments as a fallback
        setDepartments(["技術部", "行銷部", "人事部", "財務部"]);
      }
    };
    fetchDepartments();
  }, []);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div id="add-employee" className="tab-content">
      <div className="card">
        <h3>{isEditMode ? "編輯員工" : "新增員工"}</h3>
        {error && <div style={{ color: "red", marginBottom: 16 }}>{error}</div>}
        <form onSubmit={addEmployee}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="new-employee-name">姓名</label>
              <input
                type="text"
                id="new-employee-name"
                name="name"
                required
                value={formData.name || ""}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="new-employee-email">Email</label>
              <input
                type="email"
                id="new-employee-email"
                name="email"
                required
                readOnly={isEditMode}
                className={isEditMode ? "readonly" : ""}
                value={formData.email || ""}
                onChange={handleChange}
              />
              {isEditMode && (
                <small className="form-help">Email 不可修改</small>
              )}
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="new-employee-password">密碼</label>
              <input
                type="password"
                id="new-employee-password"
                name="password"
                required={!isEditMode}
                placeholder={isEditMode ? "留空表示不修改密碼" : "請輸入密碼"}
                value={formData.password || ""}
                onChange={handleChange}
              />
              {isEditMode && (
                <small className="form-help">留空表示不修改密碼</small>
              )}
            </div>
            <div className="form-group">
              <label htmlFor="new-employee-hire-date">到職日</label>
              <input
                type="date"
                id="new-employee-hire-date"
                name="hireDate"
                required
                value={formData.hireDate || ""}
                onChange={handleChange}
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="new-employee-department">部門</label>
              <select
                id="new-employee-department"
                name="department"
                required
                value={formData.department || ""}
                onChange={handleChange}
              >
                <option value="">請選擇部門</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="new-employee-status">員工狀態</label>
              <select
                id="new-employee-status"
                name="status"
                required
                value={formData.status || "在職"}
                onChange={handleChange}
              >
                <option value="試用期">試用期</option>
                <option value="在職">在職</option>
                <option value="留職停薪">留職停薪</option>
                <option value="已離職">已離職</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="new-employee-role">角色</label>
              <select
                id="new-employee-role"
                name="role"
                required
                value={formData.role || "員工"}
                onChange={handleChange}
              >
                <option value="員工">員工</option>
                <option value="管理者">管理者</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="new-employee-termination-date">離職日</label>
            <input
              type="date"
              id="new-employee-termination-date"
              name="terminationDate"
              value={formData.terminationDate || ""}
              onChange={handleChange}
            />
          </div>

          <div className="form-section-two-cols">
            <div className="form-section">
              <h4>剩餘天數</h4>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="new-employee-剩餘特休">剩餘特休</label>
                  <input
                    type="number"
                    id="new-employee-剩餘特休"
                    name="剩餘特休"
                    min={0}
                    max={365}
                    step="0.5"
                    value={formData.剩餘特休 || 0}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="new-employee-剩餘補休">剩餘補休</label>
                  <input
                    type="number"
                    id="new-employee-剩餘補休"
                    name="剩餘補休"
                    min={0}
                    max={365}
                    step="0.5"
                    value={formData.剩餘補休 || 0}
                    onChange={handleChange}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="new-employee-剩餘事假">剩餘事假</label>
                  <input
                    type="number"
                    id="new-employee-剩餘事假"
                    name="剩餘事假"
                    min={0}
                    max={365}
                    step="0.5"
                    value={formData.剩餘事假 || 0}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="new-employee-剩餘病假">剩餘病假</label>
                  <input
                    type="number"
                    id="new-employee-剩餘病假"
                    name="剩餘病假"
                    min={0}
                    max={365}
                    step="0.5"
                    value={formData.剩餘病假 || 0}
                    onChange={handleChange}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="new-employee-剩餘喪假">剩餘喪假</label>
                  <input
                    type="number"
                    id="new-employee-剩餘喪假"
                    name="剩餘喪假"
                    min={0}
                    max={365}
                    step="0.5"
                    value={formData.剩餘喪假 || 0}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="new-employee-剩餘育嬰假">剩餘育嬰假</label>
                  <input
                    type="number"
                    id="new-employee-剩餘育嬰假"
                    name="剩餘育嬰假"
                    min={0}
                    max={365}
                    step="0.5"
                    value={formData.剩餘育嬰假 || 0}
                    onChange={handleChange}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="new-employee-剩餘產假">剩餘產假</label>
                  <input
                    type="number"
                    id="new-employee-剩餘產假"
                    name="剩餘產假"
                    min={0}
                    max={365}
                    step="0.5"
                    value={formData.剩餘產假 || 0}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="new-employee-剩餘婚假">剩餘婚假</label>
                  <input
                    type="number"
                    id="new-employee-剩餘婚假"
                    name="剩餘婚假"
                    min={0}
                    max={365}
                    step="0.5"
                    value={formData.剩餘婚假 || 0}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            <div className="form-section">
              <h4>假期天數設定</h4>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="new-employee-特休">特休天數</label>
                  <input
                    type="number"
                    id="new-employee-特休"
                    name="特休"
                    min={0}
                    max={30}
                    step="0.5"
                    value={formData.特休 || 0}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="new-employee-補休">補休天數</label>
                  <input
                    type="number"
                    id="new-employee-補休"
                    name="補休"
                    min={0}
                    max={30}
                    step="0.5"
                    value={formData.補休 || 0}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="new-employee-事假">事假天數</label>
                  <input
                    type="number"
                    id="new-employee-事假"
                    name="事假"
                    min={0}
                    max={30}
                    step="0.5"
                    value={formData.事假 || 0}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="new-employee-病假">病假天數</label>
                  <input
                    type="number"
                    id="new-employee-病假"
                    name="病假"
                    min={0}
                    max={30}
                    step="0.5"
                    value={formData.病假 || 0}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="new-employee-喪假">喪假天數</label>
                  <input
                    type="number"
                    id="new-employee-喪假"
                    name="喪假"
                    min={0}
                    max={30}
                    step="0.5"
                    value={formData.喪假 || 0}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="new-employee-育嬰假">育嬰假天數</label>
                  <input
                    type="number"
                    id="new-employee-育嬰假"
                    name="育嬰假"
                    min={0}
                    max={30}
                    step="0.5"
                    value={formData.育嬰假 || 0}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="new-employee-產假">產假天數</label>
                  <input
                    type="number"
                    id="new-employee-產假"
                    name="產假"
                    min={0}
                    max={30}
                    step="0.5"
                    value={formData.產假 || 0}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="new-employee-婚假">婚假天數</label>
                  <input
                    type="number"
                    id="new-employee-婚假"
                    name="婚假"
                    min={0}
                    max={30}
                    step="0.5"
                    value={formData.婚假 || 0}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="new-employee-notes">備註</label>
            <textarea
              id="new-employee-notes"
              name="notes"
              placeholder="其他備註事項..."
              value={formData.notes || ""}
              onChange={handleChange}
            ></textarea>
          </div>
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleReset}
            >
              {isEditMode ? "恢復原值" : "清空表單"}
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? "處理中..." : isEditMode ? "更新員工" : "新增員工"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddEditEmployeeForm;
