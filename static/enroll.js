const ENROLL_API_BASE = "/api/enrollments";
const ENROLL_USER_API = "/api/users";
const ENROLL_COURSE_API = "/api/courses";

document.addEventListener("DOMContentLoaded", () => {
    populateTrendYearDropdown();
    loadEnrollmentDropdowns();
    loadEnrollments();

    document.getElementById("enroll-form")?.addEventListener("submit", handleEnrollFormSubmit);

    const cancelEditBtn = document.getElementById("cancel-enroll-edit-btn");
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener("click", resetEnrollForm);
        cancelEditBtn.style.display = "none";
    }

    document.getElementById("enroll-filter-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const userId = document.getElementById("filter-enroll-user-id")?.value || "";
        const status = document.getElementById("filter-enroll-status")?.value || "";
        loadEnrollments(status, userId);
    });

    document.getElementById("reset-enroll-filter-btn")?.addEventListener("click", () => {
        const userSelect = document.getElementById("filter-enroll-user-id");
        const statusSelect = document.getElementById("filter-enroll-status");
        if (userSelect) userSelect.value = "";
        if (statusSelect) statusSelect.value = "";
        loadEnrollments();
    });

    document.getElementById("topic-trend-form")?.addEventListener("submit", handleTopicTrendSubmit);
});

function populateTrendYearDropdown() {
    const select = document.getElementById("trend-year");
    if (!select) return;
    const currentYear = new Date().getFullYear();
    for (let y = currentYear + 1; y >= 2020; y--) {
        const option = document.createElement("option");
        option.value = y;
        option.textContent = y;
        select.appendChild(option);
    }
}

function fillSelect(selectEl, items, defaultText, formatOption) {
    if (!selectEl) return;
    const prev = selectEl.value;
    selectEl.innerHTML = `<option value="">${defaultText}</option>`;
    items.forEach((item) => {
        const optData = formatOption(item);
        const option = document.createElement("option");
        option.value = optData.value;
        option.textContent = optData.label;
        selectEl.appendChild(option);
    });
    selectEl.value = prev;
}

async function loadEnrollmentDropdowns() {
    await Promise.all([loadUserDropdowns(), loadCourseDropdowns()]);
}

async function loadUserDropdowns() {
    const formUserSelect = document.getElementById("enroll-user-id");
    const filterUserSelect = document.getElementById("filter-enroll-user-id");
    if (!formUserSelect && !filterUserSelect) return;

    try {
        const res = await fetch(`${ENROLL_USER_API}/`);
        const data = await res.json();
        if (!res.ok || !Array.isArray(data)) return;

        const mapUser = (u) => ({
            value: u.user_id,
            label: `#${u.user_id} — ${u.first_name} ${u.last_name}`
        });

        fillSelect(formUserSelect, data, "Select User", mapUser);
        fillSelect(filterUserSelect, data, "All Users", mapUser);
    } catch (err) {
    }
}

async function loadCourseDropdowns() {
    const formCourseSelect = document.getElementById("enroll-course-id");
    if (!formCourseSelect) return;

    try {
        const res = await fetch(`${ENROLL_COURSE_API}/`);
        const data = await res.json();
        if (!res.ok || !Array.isArray(data)) return;

        fillSelect(formCourseSelect, data, "Select Course", (c) => ({
            value: c.course_id,
            label: `#${c.course_id} — ${c.course_title}`
        }));
    } catch (err) {
    }
}

function buildEnrollUrl(status, userId) {
    if (userId.trim()) {
        return `${ENROLL_API_BASE}/user/${encodeURIComponent(userId.trim())}`;
    }
    if (status.trim()) {
        const params = new URLSearchParams({ status: status.trim() });
        return `${ENROLL_API_BASE}/?${params.toString()}`;
    }
    return `${ENROLL_API_BASE}/`;
}

function renderEnrollRows(tbody, records) {
    tbody.innerHTML = "";
    if (records.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8">No enrollment records found.</td></tr>`;
        return;
    }

    records.forEach((row) => {
        const uid = Number(row.user_id);
        const cid = Number(row.course_id);
        const safeStatus = JSON.stringify(String(row.completion_status || "In Progress")).replace(/'/g, "&#39;");
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${escapeHtml(row.enrollment_id ?? "-")}</td>
            <td>${escapeHtml(row.user_id)}</td>
            <td>${escapeHtml(row.course_id)}</td>
            <td>${escapeHtml(row.completion_status || "")}</td>
            <td>${escapeHtml(row.date_enrolled || "")}</td>
            <td>${escapeHtml(row.date_last_active || "")}</td>
            <td>${escapeHtml(row.date_complete || "-")}</td>
            <td>
                <button type="button" onclick='startEditEnroll(${uid}, ${cid}, ${safeStatus})'>Edit Status</button>
                <button type="button" onclick='deleteEnroll(${uid}, ${cid})'>Delete</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

async function loadEnrollments(status = "", userId = "") {
    const tbody = document.getElementById("enroll-table-body");
    if (!tbody) return;

    try {
        const res = await fetch(buildEnrollUrl(status, userId));
        const data = await res.json();

        if (!res.ok) {
            tbody.innerHTML = `<tr><td colspan="8">${escapeHtml(data.error || "No enrollments found.")}</td></tr>`;
            return;
        }

        let records = Array.isArray(data) ? data : [];
        if (userId.trim() && status.trim()) {
            records = records.filter((r) => r.completion_status === status.trim());
        }

        renderEnrollRows(tbody, records);
    } catch (err) {
        showEnrollMessage("Network error while fetching enrollments.", true);
    }
}

function startEditEnroll(userId, courseId, currentStatus) {
    const editModeInput = document.getElementById("edit-enroll-mode");
    if (editModeInput) editModeInput.value = "true";

    const userSelect = document.getElementById("enroll-user-id");
    if (userSelect) {
        userSelect.value = String(userId);
        userSelect.disabled = true;
    }

    const courseSelect = document.getElementById("enroll-course-id");
    if (courseSelect) {
        courseSelect.value = String(courseId);
        courseSelect.disabled = true;
    }

    const statusInput = document.getElementById("enroll-status");
    if (statusInput) statusInput.value = currentStatus || "In Progress";

    const cancelBtn = document.getElementById("cancel-enroll-edit-btn");
    if (cancelBtn) cancelBtn.style.display = "inline-block";
}

function resetEnrollForm() {
    document.getElementById("enroll-form")?.reset();

    const editModeInput = document.getElementById("edit-enroll-mode");
    if (editModeInput) editModeInput.value = "";

    const userSelect = document.getElementById("enroll-user-id");
    if (userSelect) userSelect.disabled = false;

    const courseSelect = document.getElementById("enroll-course-id");
    if (courseSelect) courseSelect.disabled = false;

    const cancelBtn = document.getElementById("cancel-enroll-edit-btn");
    if (cancelBtn) cancelBtn.style.display = "none";
}

async function handleEnrollFormSubmit(e) {
    e.preventDefault();
    const isEdit = document.getElementById("edit-enroll-mode")?.value === "true";
    const userId = document.getElementById("enroll-user-id")?.value.trim() || "";
    const courseId = document.getElementById("enroll-course-id")?.value.trim() || "";
    const completionStatus = document.getElementById("enroll-status")?.value.trim() || "In Progress";

    if (!userId || !courseId) {
        showEnrollMessage("Please select both a user and a course.", true);
        return;
    }

    const url = isEdit
        ? `${ENROLL_API_BASE}/${encodeURIComponent(userId)}/${encodeURIComponent(courseId)}`
        : `${ENROLL_API_BASE}/`;
    const method = isEdit ? "PUT" : "POST";

    const payload = isEdit
        ? { completion_status: completionStatus }
        : {
              user_id: Number(userId),
              course_id: Number(courseId),
              completion_status: completionStatus
          };

    try {
        const res = await fetch(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (!res.ok) {
            showEnrollMessage(data.error || "Failed to save enrollment.", true);
            return;
        }

        showEnrollMessage(data.message || "Enrollment saved successfully!", false);
        resetEnrollForm();
        await loadEnrollments();
    } catch (err) {
        showEnrollMessage("Network error while saving enrollment.", true);
    }
}

async function deleteEnroll(userId, courseId) {
    if (!confirm(`Remove enrollment for User #${userId} in Course #${courseId}?`)) return;

    try {
        const res = await fetch(
            `${ENROLL_API_BASE}/${encodeURIComponent(userId)}/${encodeURIComponent(courseId)}`,
            { method: "DELETE" }
        );
        const data = await res.json();

        if (!res.ok) {
            showEnrollMessage(data.error || "Failed to delete enrollment.", true);
            return;
        }

        showEnrollMessage(data.message || "Enrollment deleted.", false);
        await loadEnrollments();
    } catch (err) {
        showEnrollMessage("Network error while deleting enrollment.", true);
    }
}

function showEnrollMessage(msg, isError) {
    const box = document.getElementById("enroll-status-message");
    if (!box) {
        alert(msg);
        return;
    }
    box.textContent = msg;
    box.style.color = isError ? "#b91c1c" : "#15803d";
}

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text ?? "";
    return div.innerHTML;
}