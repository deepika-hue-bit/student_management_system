/**
 * Student Management System - Frontend
 * Uses Fetch API to talk to Flask without full page reloads.
 */

const API = {
  students: "/api/students",
  search: "/api/students/search",
  sort: (by) => `/api/students/sort?by=${encodeURIComponent(by)}`,
  one: (id) => `/api/students/${id}`,
};

let cachedStudents = [];

// --- DOM refs ---
const studentsBody = document.getElementById("studentsBody");
const tableLoading = document.getElementById("tableLoading");
const sortSelect = document.getElementById("sortSelect");
const tableFilter = document.getElementById("tableFilter");
const pageTitle = document.getElementById("pageTitle");
const statTotal = document.getElementById("statTotal");
const statAvgMarks = document.getElementById("statAvgMarks");
const statTopMarks = document.getElementById("statTopMarks");

const modal = document.getElementById("studentModal");
const modalBackdrop = document.getElementById("modalBackdrop");
const studentForm = document.getElementById("studentForm");
const formMode = document.getElementById("formMode");
const formId = document.getElementById("formId");
const modalTitle = document.getElementById("modalTitle");

// --- Helpers ---
function showToast(message, type = "success") {
  const container = document.getElementById("toastContainer");
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateX(100%)";
    setTimeout(() => el.remove(), 300);
  }, 3200);
}

function setLoading(show) {
  tableLoading.classList.toggle("hidden", !show);
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.message || res.statusText || "Request failed";
    throw new Error(msg);
  }
  return data;
}

// --- Navigation ---
function showSection(name) {
  document.querySelectorAll(".section").forEach((s) => s.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach((n) => n.classList.remove("active"));
  const section = document.getElementById(`section-${name}`);
  const nav = document.querySelector(`.nav-item[data-section="${name}"]`);
  if (section) section.classList.add("active");
  if (nav) nav.classList.add("active");

  const titles = {
    dashboard: "Dashboard",
    students: "All Students",
    search: "Search Student",
  };
  pageTitle.textContent = titles[name] || "Dashboard";
  document.getElementById("sidebar")?.classList.remove("open");
}

document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => showSection(btn.dataset.section));
});

document.querySelectorAll("[data-quick]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const action = btn.dataset.quick;
    if (action === "add") openModal("add");
    else if (action === "view") showSection("students");
    else if (action === "search") showSection("search");
  });
});

document.getElementById("sidebarToggle")?.addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});

// --- Dashboard stats ---
function updateStats(list) {
  statTotal.textContent = list.length;
  if (list.length === 0) {
    statAvgMarks.textContent = "—";
    statTopMarks.textContent = "—";
    return;
  }
  const marks = list.map((s) => s.marks);
  const avg = marks.reduce((a, b) => a + b, 0) / marks.length;
  statAvgMarks.textContent = Math.round(avg);
  statTopMarks.textContent = Math.max(...marks);
}

// --- Render table ---
function renderTable(list) {
  const filter = (tableFilter?.value || "").trim().toLowerCase();
  let rows = list;
  if (filter) {
    rows = list.filter(
      (s) =>
        s.name.toLowerCase().includes(filter) ||
        s.course.toLowerCase().includes(filter) ||
        String(s.student_id).includes(filter)
    );
  }

  if (rows.length === 0) {
    studentsBody.innerHTML =
      '<tr class="empty-row"><td colspan="6">No matching students.</td></tr>';
    return;
  }

  studentsBody.innerHTML = rows
    .map(
      (s) => `
    <tr data-id="${s.student_id}">
      <td>${s.student_id}</td>
      <td>${escapeHtml(s.name)}</td>
      <td>${escapeHtml(s.course)}</td>
      <td>${s.age}</td>
      <td>${s.marks}</td>
      <td class="actions">
        <button type="button" class="btn btn-secondary btn-sm btn-edit" data-id="${s.student_id}">Edit</button>
        <button type="button" class="btn btn-danger btn-sm btn-delete" data-id="${s.student_id}">Delete</button>
      </td>
    </tr>`
    )
    .join("");

  studentsBody.querySelectorAll(".btn-edit").forEach((b) => {
    b.addEventListener("click", () => openModal("edit", Number(b.dataset.id)));
  });
  studentsBody.querySelectorAll(".btn-delete").forEach((b) => {
    b.addEventListener("click", () => deleteStudent(Number(b.dataset.id)));
  });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// --- Load / sort students ---
async function loadStudents(useSort = true) {
  setLoading(true);
  try {
    let list;
    if (useSort && sortSelect) {
      const by = sortSelect.value;
      list = await fetchJson(API.sort(by));
    } else {
      list = await fetchJson(API.students);
    }
    cachedStudents = Array.isArray(list) ? list : [];
    renderTable(cachedStudents);
    updateStats(cachedStudents);
  } catch (e) {
    showToast(e.message, "error");
  } finally {
    setLoading(false);
  }
}

sortSelect?.addEventListener("change", () => loadStudents(true));
document.getElementById("btnRefresh")?.addEventListener("click", () => loadStudents(true));
tableFilter?.addEventListener("input", () => renderTable(cachedStudents));

// --- Modal ---
function openModal(mode, studentId = null) {
  formMode.value = mode;
  modalTitle.textContent = mode === "add" ? "Add Student" : "Update Student";
  studentForm.reset();
  formId.disabled = mode === "edit";

  if (mode === "edit" && studentId != null) {
    const s = cachedStudents.find((x) => x.student_id === studentId);
    if (!s) {
      showToast("Student not in list. Refresh and try again.", "error");
      return;
    }
    formId.value = s.student_id;
    document.getElementById("formName").value = s.name;
    document.getElementById("formCourse").value = s.course;
    document.getElementById("formAge").value = s.age;
    document.getElementById("formMarks").value = s.marks;
  }

  modal.classList.remove("hidden");
  modalBackdrop.classList.remove("hidden");
}

function closeModal() {
  modal.classList.add("hidden");
  modalBackdrop.classList.add("hidden");
}

document.getElementById("btnOpenAdd")?.addEventListener("click", () => openModal("add"));
document.getElementById("modalClose")?.addEventListener("click", closeModal);
document.getElementById("modalCancel")?.addEventListener("click", closeModal);
modalBackdrop?.addEventListener("click", closeModal);

studentForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const mode = formMode.value;
  const payload = {
    student_id: Number(formId.value),
    name: document.getElementById("formName").value.trim(),
    course: document.getElementById("formCourse").value.trim(),
    age: Number(document.getElementById("formAge").value),
    marks: Number(document.getElementById("formMarks").value),
  };

  try {
    if (mode === "add") {
      const res = await fetch(API.students, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to add");
      showToast(data.message || "Student added");
    } else {
      const id = Number(formId.value);
      const res = await fetch(API.one(id), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: payload.name,
          course: payload.course,
          age: payload.age,
          marks: payload.marks,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to update");
      showToast(data.message || "Student updated");
    }
    closeModal();
    await loadStudents(true);
    showSection("students");
  } catch (err) {
    showToast(err.message, "error");
  }
});

// --- Delete with confirmation ---
async function deleteStudent(id) {
  const name =
    cachedStudents.find((s) => s.student_id === id)?.name || `ID ${id}`;
  if (!confirm(`Delete student "${name}" (ID ${id})? This cannot be undone.`)) {
    return;
  }
  try {
    const res = await fetch(API.one(id), { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Delete failed");
    showToast(data.message || "Deleted");
    await loadStudents(true);
  } catch (e) {
    showToast(e.message, "error");
  }
}

// --- Search (ID + name) ---
document.getElementById("searchForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const student_id = document.getElementById("searchId").value;
  const name = document.getElementById("searchName").value.trim();
  const resultEl = document.getElementById("searchResult");
  resultEl.classList.remove("hidden", "error");

  try {
    const url = `${API.search}?student_id=${encodeURIComponent(student_id)}&name=${encodeURIComponent(name)}`;
    const data = await fetchJson(url);
    const s = data.student;
    resultEl.classList.remove("error");
    resultEl.innerHTML = `
      <strong>Student found</strong><br/>
      ID: ${s.student_id} · Name: ${escapeHtml(s.name)} · Course: ${escapeHtml(s.course)} · Age: ${s.age} · Marks: ${s.marks}
    `;
  } catch (err) {
    resultEl.classList.add("error");
    resultEl.innerHTML = `<strong>Not found</strong><br/>${escapeHtml(err.message)}`;
  }
});

// Initial load
loadStudents(false);
