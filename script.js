/**
 * ==========================================================================
 * 记账本 · Expense Tracker 中文版
 * 原项目：Kashyap-Patel115/Expense-Tracker（MIT License）
 * 技术：HTML5 + CSS3 + 纯 JavaScript + localStorage，无后端、无依赖
 * ==========================================================================
 */

// --- 1. DOM 元素 ---
const expenseForm = document.getElementById("expense-form");
const expenseNameInput = document.getElementById("expense-name");
const expenseAmountInput = document.getElementById("expense-amount");
const expenseCategoryInput = document.getElementById("expense-category");
const expenseDateInput = document.getElementById("expense-date");
const todayShortcutBtn = document.getElementById("today-shortcut-btn");
const errorMessage = document.getElementById("error-message");
const errorText = document.getElementById("error-text");
const totalAmountElement = document.getElementById("total-amount");
const statCountElement = document.getElementById("stat-count");
const currentDateLabel = document.getElementById("current-date-label");
const itemCountElement = document.getElementById("item-count");
const emptyState = document.getElementById("empty-state");
const tableContainer = document.getElementById("table-container");
const expenseList = document.getElementById("expense-list");
const toast = document.getElementById("toast");
const formTitle = document.getElementById("form-title");
const submitBtnText = document.getElementById("submit-btn-text");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const monthLabel = document.getElementById("month-label");
const prevMonthBtn = document.getElementById("prev-month-btn");
const nextMonthBtn = document.getElementById("next-month-btn");
const backCurrentBtn = document.getElementById("back-current-btn");
const searchInput = document.getElementById("search-input");
const filterCategory = document.getElementById("filter-category");
const budgetText = document.getElementById("budget-text");
const budgetEditBtn = document.getElementById("budget-edit-btn");
const budgetForm = document.getElementById("budget-form");
const budgetInput = document.getElementById("budget-input");
const budgetSaveBtn = document.getElementById("budget-save-btn");
const budgetClearBtn = document.getElementById("budget-clear-btn");
const budgetBar = document.getElementById("budget-bar");
const budgetBarFill = document.getElementById("budget-bar-fill");
const budgetWarn = document.getElementById("budget-warn");
const statsEmpty = document.getElementById("stats-empty");
const statsBody = document.getElementById("stats-body");
const categoryChart = document.getElementById("category-chart");
const statsList = document.getElementById("stats-list");

// --- 2. 状态与存储 ---
const STORAGE_KEY = "expense_tracker_cn_expenses";
const BUDGET_KEY = "expense_tracker_cn_budgets";

const CATEGORIES = ["餐饮", "交通", "购物", "学习", "娱乐", "住房", "医疗", "其他"];
const CATEGORY_COLORS = {
  "餐饮": "#f59e0b", "交通": "#3b82f6", "购物": "#ec4899", "学习": "#8b5cf6",
  "娱乐": "#06b6d4", "住房": "#f97316", "医疗": "#ef4444", "其他": "#64748b"
};
const MAX_AMOUNT = 99999999;

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed === null || typeof parsed !== "object" ? fallback : parsed;
  } catch (err) {
    console.warn("读取本地数据失败，使用空数据。", err);
    return fallback;
  }
}

function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn("保存到本地失败：", err);
    showToast("本地保存失败，浏览器可能禁用了存储");
  }
}

let expenses = loadJSON(STORAGE_KEY, []);
if (!Array.isArray(expenses)) expenses = [];
let budgets = loadJSON(BUDGET_KEY, {});
if (Array.isArray(budgets)) budgets = {};

// 当前查看的月份，格式 YYYY-MM；默认本月
const today = new Date();
const CURRENT_MONTH = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
let viewMonth = CURRENT_MONTH;

// 正在编辑的记账 id，null 表示新增模式
let editingId = null;
let toastTimer = null;

// --- 3. 工具函数 ---

function getTodayIsoString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// 原项目用 Date.now() 做 id，同一毫秒内连记两笔会撞 id，删除时会误删。
// 改为时间戳 + 随机串，基本杜绝碰撞。
function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return "¥" + num.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(dateString) {
  if (!dateString) return "-";
  const parts = dateString.split("-");
  if (parts.length === 3) {
    return `${parts[0]}年${Number(parts[1])}月${Number(parts[2])}日`;
  }
  return dateString;
}

function formatMonth(monthKey) {
  const parts = monthKey.split("-");
  return `${parts[0]}年${Number(parts[1])}月`;
}

function monthOf(dateString) {
  return dateString ? dateString.slice(0, 7) : "";
}

function shiftMonth(monthKey, delta) {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function monthExpenses(monthKey) {
  return expenses.filter((e) => monthOf(e.date) === monthKey);
}

function validCategory(value) {
  return CATEGORIES.includes(value) ? value : "其他";
}

function showError(message) {
  if (errorText) errorText.textContent = message;
  if (errorMessage) errorMessage.style.display = "flex";
}

function clearError() {
  if (errorText) errorText.textContent = "";
  if (errorMessage) errorMessage.style.display = "none";
}

function showToast(message) {
  if (!toast) return;
  if (toastTimer) clearTimeout(toastTimer);
  toast.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
    <span></span>
  `;
  toast.querySelector("span").textContent = message;
  toast.classList.add("show");
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2500);
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// --- 4. 渲染 ---

function updateMonthNav() {
  monthLabel.textContent = formatMonth(viewMonth);
  nextMonthBtn.disabled = viewMonth >= CURRENT_MONTH;
  backCurrentBtn.style.display = viewMonth === CURRENT_MONTH ? "none" : "";
}

function updateBudget(monthKey, monthTotal) {
  const budget = budgets[monthKey];
  if (!budget || !(budget > 0)) {
    budgetText.textContent = "未设置本月预算";
    budgetBar.style.display = "none";
    budgetWarn.style.display = "none";
    return;
  }
  const remain = budget - monthTotal;
  const pct = Math.min(100, Math.round((monthTotal / budget) * 100));
  budgetText.textContent = remain >= 0
    ? `预算 ¥${budget.toLocaleString("zh-CN")} · 已花 ${pct}% · 还剩 ${formatCurrency(remain)}`
    : `预算 ¥${budget.toLocaleString("zh-CN")} · 已超支 ${formatCurrency(-remain)}`;
  budgetBar.style.display = "block";
  budgetBarFill.style.width = pct + "%";
  budgetBarFill.classList.toggle("over", monthTotal > budget);
  budgetWarn.style.display = monthTotal > budget ? "block" : "none";
}

function updateTotal() {
  const list = monthExpenses(viewMonth);
  const total = list.reduce((sum, item) => {
    const val = parseFloat(item.amount);
    return sum + (isNaN(val) ? 0 : val);
  }, 0);

  if (totalAmountElement) {
    totalAmountElement.textContent = total.toLocaleString("zh-CN", {
      minimumFractionDigits: 2, maximumFractionDigits: 2
    });
  }
  const countText = `${list.length} 笔`;
  if (statCountElement) statCountElement.textContent = countText;
  if (itemCountElement) itemCountElement.textContent = `${list.length} 条`;
  if (currentDateLabel) {
    currentDateLabel.textContent = list.length === 0 ? "本月无支出" : formatMonth(viewMonth);
  }
  updateBudget(viewMonth, total);
  renderStats(list, total);
}

function renderStats(list, total) {
  const sums = {};
  list.forEach((e) => {
    const c = validCategory(e.category);
    sums[c] = (sums[c] || 0) + (parseFloat(e.amount) || 0);
  });
  const entries = Object.entries(sums).sort((a, b) => b[1] - a[1]);

  if (entries.length === 0) {
    statsEmpty.style.display = "block";
    statsBody.style.display = "none";
    return;
  }
  statsEmpty.style.display = "none";
  statsBody.style.display = "block";
  drawChart(entries, total);
  statsList.innerHTML = "";
  entries.forEach(([cat, sum]) => {
    const li = document.createElement("li");
    li.className = "stats-item";
    const pct = total > 0 ? Math.round((sum / total) * 100) : 0;
    const dot = document.createElement("span");
    dot.className = "stats-dot";
    dot.style.backgroundColor = CATEGORY_COLORS[cat] || "#64748b";
    const name = document.createElement("span");
    name.className = "stats-name";
    name.textContent = cat;
    const amount = document.createElement("span");
    amount.className = "stats-amount";
    amount.textContent = `${formatCurrency(sum)} · ${pct}%`;
    li.append(dot, name, amount);
    statsList.appendChild(li);
  });
}

// 纯 canvas 横向条形图，不引入任何图表库
function drawChart(entries, total) {
  if (!categoryChart) return;
  const dpr = window.devicePixelRatio || 1;
  const width = categoryChart.clientWidth || 600;
  const rowH = 30;
  const height = entries.length * rowH + 10;
  categoryChart.style.height = height + "px";
  categoryChart.width = width * dpr;
  categoryChart.height = height * dpr;
  const ctx = categoryChart.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);
  ctx.font = "12px system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
  const maxVal = Math.max(...entries.map(([, v]) => v), 1);
  const labelW = 44;
  const barX = labelW + 8;
  const barMaxW = width - barX - 8;
  entries.forEach(([cat, sum], i) => {
    const y = 10 + i * rowH;
    ctx.fillStyle = "#475569";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(cat, 0, y + 9);
    const w = Math.max(4, (sum / maxVal) * barMaxW);
    ctx.fillStyle = CATEGORY_COLORS[cat] || "#64748b";
    ctx.beginPath();
    ctx.roundRect(barX, y, w, 18, 5);
    ctx.fill();
  });
}

function getFilteredList() {
  const keyword = (searchInput ? searchInput.value.trim() : "");
  const cat = filterCategory ? filterCategory.value : "";
  return monthExpenses(viewMonth).filter((e) => {
    if (cat && validCategory(e.category) !== cat) return false;
    if (keyword && !String(e.name).includes(keyword)) return false;
    return true;
  });
}

function renderExpenses() {
  updateTotal();

  const list = getFilteredList();
  const hasAnyInMonth = monthExpenses(viewMonth).length > 0;

  if (!hasAnyInMonth) {
    emptyState.style.display = "block";
    tableContainer.style.display = "none";
    expenseList.innerHTML = "";
    return;
  }
  emptyState.style.display = "none";
  tableContainer.style.display = "block";
  expenseList.innerHTML = "";

  if (list.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.className = "no-result";
    cell.textContent = "没有符合条件的记录，换个关键词或分类试试。";
    row.appendChild(cell);
    expenseList.appendChild(row);
    return;
  }

  list.forEach((expense) => {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    nameCell.className = "expense-name-cell";
    nameCell.textContent = expense.name;
    row.appendChild(nameCell);

    const categoryCell = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = `category-badge category-${validCategory(expense.category)}`;
    badge.textContent = validCategory(expense.category);
    categoryCell.appendChild(badge);
    row.appendChild(categoryCell);

    const dateCell = document.createElement("td");
    dateCell.className = "expense-date-cell";
    dateCell.textContent = formatDate(expense.date);
    row.appendChild(dateCell);

    const amountCell = document.createElement("td");
    amountCell.className = "expense-amount-cell text-right";
    amountCell.textContent = formatCurrency(expense.amount);
    row.appendChild(amountCell);

    const actionCell = document.createElement("td");
    actionCell.className = "text-center action-cell";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn-edit";
    editBtn.textContent = "编辑";
    editBtn.setAttribute("aria-label", `编辑支出：${expense.name}`);
    editBtn.addEventListener("click", () => startEdit(expense.id));
    actionCell.appendChild(editBtn);

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-delete";
    deleteBtn.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 6h18"></path>
        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
      </svg>
      <span>删除</span>
    `;
    deleteBtn.setAttribute("aria-label", `删除支出：${expense.name}`);
    deleteBtn.addEventListener("click", () => deleteExpense(expense.id, expense.name));
    actionCell.appendChild(deleteBtn);

    row.appendChild(actionCell);
    expenseList.appendChild(row);
  });
}

// --- 5. 记账：新增 / 编辑 / 删除 ---

// 原项目存在三重提交入口：行内 onsubmit、submit 监听、回车 keydown 监听，
// 表单提交时可能把同一笔记两次。本版只保留 form submit 一个入口。
function submitExpense(event) {
  if (event) event.preventDefault();
  clearError();

  const name = expenseNameInput ? expenseNameInput.value.trim() : "";
  const amountStr = expenseAmountInput ? expenseAmountInput.value.trim() : "";
  const amount = Number(amountStr);
  const category = expenseCategoryInput ? validCategory(expenseCategoryInput.value) : "其他";
  const date = expenseDateInput ? expenseDateInput.value : "";

  if (!name) {
    showError("请填写支出名称。");
    if (expenseNameInput) expenseNameInput.focus();
    return;
  }
  if (name.length > 50) {
    showError("支出名称不能超过 50 个字。");
    if (expenseNameInput) expenseNameInput.focus();
    return;
  }
  // Number("12abc") 是 NaN，而 parseFloat("12abc") 会取 12，用 Number 做严格校验
  if (amountStr === "" || !Number.isFinite(amount) || amount <= 0) {
    showError("请输入大于 0 的金额。");
    if (expenseAmountInput) expenseAmountInput.focus();
    return;
  }
  if (amount > MAX_AMOUNT) {
    showError(`单笔金额不能超过 ¥${MAX_AMOUNT.toLocaleString("zh-CN")}。`);
    if (expenseAmountInput) expenseAmountInput.focus();
    return;
  }
  if (!date) {
    showError("请选择日期。");
    if (expenseDateInput) expenseDateInput.focus();
    return;
  }
  if (date > getTodayIsoString()) {
    showError("日期不能晚于今天。");
    if (expenseDateInput) expenseDateInput.focus();
    return;
  }

  const rounded = Math.round(amount * 100) / 100;

  if (editingId) {
    const target = expenses.find((e) => e.id === editingId);
    if (target) {
      target.name = name;
      target.amount = rounded;
      target.category = category;
      target.date = date;
      saveJSON(STORAGE_KEY, expenses);
      showToast(`已更新「${name}」`);
    }
    cancelEdit();
  } else {
    expenses.unshift({
      id: makeId(),
      name,
      amount: rounded,
      category,
      date
    });
    saveJSON(STORAGE_KEY, expenses);
    showToast(`已记一笔「${name}」${formatCurrency(rounded)}`);
  }

  // 记完自动切到该笔所在的月份，免得记到上月却看不到
  viewMonth = monthOf(date);
  updateMonthNav();
  renderExpenses();

  if (expenseNameInput) expenseNameInput.value = "";
  if (expenseAmountInput) expenseAmountInput.value = "";
  if (expenseNameInput) expenseNameInput.focus();
}

function startEdit(id) {
  const target = expenses.find((e) => e.id === id);
  if (!target) return;
  editingId = id;
  expenseNameInput.value = target.name;
  expenseAmountInput.value = target.amount;
  expenseCategoryInput.value = validCategory(target.category);
  expenseDateInput.value = target.date;
  formTitle.textContent = "编辑这笔";
  submitBtnText.textContent = "保存修改";
  cancelEditBtn.style.display = "";
  clearError();
  expenseForm.scrollIntoView({ behavior: "smooth", block: "center" });
  expenseNameInput.focus();
}

function cancelEdit() {
  editingId = null;
  formTitle.textContent = "记一笔";
  submitBtnText.textContent = "记一笔";
  cancelEditBtn.style.display = "none";
  expenseNameInput.value = "";
  expenseAmountInput.value = "";
  expenseCategoryInput.value = "餐饮";
  setDefaultDate();
  clearError();
}

function deleteExpense(id, name) {
  expenses = expenses.filter((item) => item.id !== id);
  saveJSON(STORAGE_KEY, expenses);
  if (editingId === id) cancelEdit();
  renderExpenses();
  showToast(name ? `已删除「${name}」` : "已删除");
}

// --- 6. 预算 ---

function toggleBudgetForm(show) {
  budgetForm.style.display = show ? "flex" : "none";
  if (show) {
    budgetInput.value = budgets[viewMonth] || "";
    budgetInput.focus();
  }
}

function saveBudget() {
  const value = Number(budgetInput.value);
  if (!Number.isFinite(value) || value <= 0) {
    showToast("请输入大于 0 的预算金额");
    budgetInput.focus();
    return;
  }
  if (value > MAX_AMOUNT) {
    showToast("预算金额过大");
    budgetInput.focus();
    return;
  }
  budgets[viewMonth] = Math.round(value * 100) / 100;
  saveJSON(BUDGET_KEY, budgets);
  toggleBudgetForm(false);
  renderExpenses();
  showToast(`已设置${formatMonth(viewMonth)}预算 ${formatCurrency(budgets[viewMonth])}`);
}

function clearBudget() {
  delete budgets[viewMonth];
  saveJSON(BUDGET_KEY, budgets);
  toggleBudgetForm(false);
  renderExpenses();
  showToast("已清除本月预算");
}

// --- 7. 数据导入导出 ---

function exportCSV() {
  const list = monthExpenses(viewMonth);
  if (list.length === 0) {
    showToast("本月没有数据可导出");
    return;
  }
  const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = ["日期,名称,分类,金额（元）"];
  list.forEach((e) => {
    lines.push([e.date, esc(e.name), e.category, Number(e.amount).toFixed(2)].join(","));
  });
  downloadFile(`记账本-${viewMonth}.csv`, "\uFEFF" + lines.join("\n"), "text/csv;charset=utf-8");
  showToast(`已导出 ${list.length} 条记录`);
}

function exportJSON() {
  downloadFile(
    `记账本-备份-${getTodayIsoString()}.json`,
    JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), budgets, expenses }, null, 2),
    "application/json"
  );
  showToast("备份文件已下载");
}

function importJSON(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result));
      if (!data || !Array.isArray(data.expenses)) throw new Error("格式不对");
      const clean = data.expenses.filter((e) =>
        e && typeof e.name === "string" && Number.isFinite(Number(e.amount)) &&
        Number(e.amount) > 0 && typeof e.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(e.date)
      ).map((e) => ({
        id: typeof e.id === "string" && e.id ? e.id : makeId(),
        name: String(e.name).slice(0, 50),
        amount: Math.round(Number(e.amount) * 100) / 100,
        category: validCategory(e.category),
        date: e.date
      }));
      if (clean.length === 0) {
        showToast("备份里没有有效的记账");
        return;
      }
      if (!window.confirm(`将导入 ${clean.length} 条记账，替换当前全部数据，确定吗？`)) return;
      expenses = clean;
      if (data.budgets && typeof data.budgets === "object" && !Array.isArray(data.budgets)) {
        budgets = data.budgets;
      }
      saveJSON(STORAGE_KEY, expenses);
      saveJSON(BUDGET_KEY, budgets);
      cancelEdit();
      renderExpenses();
      showToast(`已导入 ${clean.length} 条记账`);
    } catch (err) {
      showToast("导入失败：不是有效的备份文件");
    }
  };
  reader.readAsText(file);
}

function clearMonth() {
  const list = monthExpenses(viewMonth);
  if (list.length === 0) {
    showToast("本月本来就没有记账");
    return;
  }
  if (!window.confirm(`确定清空 ${formatMonth(viewMonth)} 的 ${list.length} 条记账吗？此操作无法恢复。`)) return;
  expenses = expenses.filter((e) => monthOf(e.date) !== viewMonth);
  saveJSON(STORAGE_KEY, expenses);
  renderExpenses();
  showToast("已清空本月记账");
}

function loadSampleData() {
  if (monthExpenses(viewMonth).length > 0) {
    if (!window.confirm("本月已有记账，载入示例会追加 8 条示例数据，确定吗？")) return;
  }
  const y = viewMonth.split("-")[0];
  const m = viewMonth.split("-")[1];
  const day = (d) => `${y}-${m}-${String(d).padStart(2, "0")}`;
  const samples = [
    { name: "午饭", amount: 25, category: "餐饮", date: day(1) },
    { name: "地铁通勤", amount: 6, category: "交通", date: day(1) },
    { name: "超市采购", amount: 128.5, category: "购物", date: day(2) },
    { name: "奶茶", amount: 18, category: "餐饮", date: day(3) },
    { name: "买书", amount: 59, category: "学习", date: day(4) },
    { name: "电影票", amount: 39.9, category: "娱乐", date: day(5) },
    { name: "打车", amount: 22, category: "交通", date: day(5) },
    { name: "感冒药", amount: 32, category: "医疗", date: day(6) }
  ];
  samples.forEach((s) => expenses.unshift({ id: makeId(), ...s }));
  saveJSON(STORAGE_KEY, expenses);
  renderExpenses();
  showToast("已载入 8 条示例数据");
}

// --- 8. 初始化 ---

function setDefaultDate() {
  if (expenseDateInput && !expenseDateInput.value) {
    expenseDateInput.value = getTodayIsoString();
  }
}

function setTodayShortcut() {
  if (expenseDateInput) {
    expenseDateInput.value = getTodayIsoString();
    expenseDateInput.focus();
    showToast("日期已设为今天");
  }
}

function init() {
  setDefaultDate();
  updateMonthNav();
  renderExpenses();

  // 唯一提交入口：form submit。按钮为 type="submit"，回车也会走这里，不会重复记账。
  if (expenseForm) expenseForm.addEventListener("submit", submitExpense);
  if (cancelEditBtn) cancelEditBtn.addEventListener("click", cancelEdit);
  if (todayShortcutBtn) todayShortcutBtn.addEventListener("click", setTodayShortcut);

  if (prevMonthBtn) prevMonthBtn.addEventListener("click", () => {
    viewMonth = shiftMonth(viewMonth, -1);
    updateMonthNav();
    renderExpenses();
  });
  if (nextMonthBtn) nextMonthBtn.addEventListener("click", () => {
    if (viewMonth >= CURRENT_MONTH) return;
    viewMonth = shiftMonth(viewMonth, 1);
    updateMonthNav();
    renderExpenses();
  });
  if (backCurrentBtn) backCurrentBtn.addEventListener("click", () => {
    viewMonth = CURRENT_MONTH;
    updateMonthNav();
    renderExpenses();
  });

  if (searchInput) searchInput.addEventListener("input", renderExpenses);
  if (filterCategory) filterCategory.addEventListener("change", renderExpenses);

  if (budgetEditBtn) budgetEditBtn.addEventListener("click", () => toggleBudgetForm(budgetForm.style.display === "none"));
  if (budgetSaveBtn) budgetSaveBtn.addEventListener("click", saveBudget);
  if (budgetClearBtn) budgetClearBtn.addEventListener("click", clearBudget);
  if (budgetInput) budgetInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); saveBudget(); }
  });

  const exportCsvBtn = document.getElementById("export-csv-btn");
  const exportJsonBtn = document.getElementById("export-json-btn");
  const importJsonBtn = document.getElementById("import-json-btn");
  const importFileInput = document.getElementById("import-file-input");
  const clearAllBtn = document.getElementById("clear-all-btn");
  const loadSampleBtn = document.getElementById("load-sample-btn");
  if (exportCsvBtn) exportCsvBtn.addEventListener("click", exportCSV);
  if (exportJsonBtn) exportJsonBtn.addEventListener("click", exportJSON);
  if (importJsonBtn) importJsonBtn.addEventListener("click", () => importFileInput.click());
  if (importFileInput) importFileInput.addEventListener("change", () => {
    importJSON(importFileInput.files[0]);
    importFileInput.value = "";
  });
  if (clearAllBtn) clearAllBtn.addEventListener("click", clearMonth);
  if (loadSampleBtn) loadSampleBtn.addEventListener("click", loadSampleData);

  [expenseNameInput, expenseAmountInput, expenseDateInput].forEach((el) => {
    if (el) el.addEventListener("input", clearError);
  });

  window.addEventListener("resize", () => renderStats(monthExpenses(viewMonth),
    monthExpenses(viewMonth).reduce((s, e) => s + (parseFloat(e.amount) || 0), 0)));
}

init();
