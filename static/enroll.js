// CHANGED: constants renamed so they no longer collide with user.js / course.js
// when several scripts are loaded on the same page.
const ENROLL_API_BASE = "/api/enrollments";
const ENROLL_USER_API = "/api/users";
const ENROLL_COURSE_API = "/api/courses";

document.addEventListener("DOMContentLoaded", () => {
    populateTrendYearDropdown();
    loadEnrollmentDropdowns();
    loadEnrollments();

    // Form submit for Add Enrollment / Update Enrollment Status
    const enrollForm = document.getElementById("enroll-form");
    if (enrollForm) {
        enrollForm.addEventListener("submit", handleEnrollFormSubmit);
    }

    // Cancel Edit button
    const cancelEditBtn = document.getElementById("cancel-enroll-edit-btn");
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener("click", resetEnrollForm);
        cancelEditBtn.style.display = "none";
    }

    // Filter Enrollments by Status (and optional User ID via /user/<user_id>)
    const filterForm = document.getElementById("enroll-filter-form");
    if (filterForm) {
        filterForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const userId = document.getElementById("filter-enroll-user-id")?.value || "";
            const status = document.getElementById("filter-enroll-status")?.value || "";
            loadEnrollments(status, userId);
        });
    }

    // Reset Filter button
    const resetFilterBtn = document.getElementById("reset-enroll-filter-btn");
    if (resetFilterBtn) {
        resetFilterBtn.addEventListener("click", () => {
            const userSelect = document.getElementById("filter-enroll-user-id");
            const statusSelect = document.getElementById("filter-enroll-status");
            if (userSelect) userSelect.value = "";
            if (statusSelect) statusSelect.value = "";
            loadEnrollments();
        });
    }

    // Topic Trend Report form
    const trendForm = document.getElementById("topic-trend-form");
    if (trendForm) {
        trendForm.addEventListener("submit", handleTopicTrendSubmit);
    }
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

// 1. FETCH & POPULATE USER AND COURSE DROPDOWNS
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

        if (formUserSelect) {
            const currentVal = formUserSelect.value;
            formUserSelect.innerHTML = `<option value="">Select User</option>`;
            data.forEach((user) => {
                const option = document.createElement("option");
                option.value = user.user_id;
                option.textContent = `#${user.user_id} — ${user.first_name} ${user.last_name}`;
                formUserSelect.appendChild(option);
            });
            formUserSelect.value = currentVal;
        }

        if (filterUserSelect) {
            const currentVal = filterUserSelect.value;
            filterUserSelect.innerHTML = `<option value="">All Users</option>`;
            data.forEach((user) => {
                const option = document.createElement("option");
                option.value = user.user_id;
                option.textContent = `#${user.user_id} — ${user.first_name} ${user.last_name}`;
                filterUserSelect.appendChild(option);
            });
            filterUserSelect.value = currentVal;
        }
    } catch (err) {
        // Non-blocking if dropdowns aren't rendered yet
    }
}

async function loadCourseDropdowns() {
    const formCourseSelect = document.getElementById("enroll-course-id");
    if (!formCourseSelect) return;

    try {
        const res = await fetch(`${ENROLL_COURSE_API}/`);
        const data = await res.json();
        if (!res.ok || !Array.isArray(data)) return;

        const currentVal = formCourseSelect.value;
        formCourseSelect.innerHTML = `<option value="">Select Course</option>`;
        data.forEach((course) => {
            const option = document.createElement("option");
            option.value = course.course_id;
            option.textContent = `#${course.course_id} — ${course.course_title}`;
            formCourseSelect.appendChild(option);
        });
        formCourseSelect.value = currentVal;
    } catch (err) {
        // Non-blocking if dropdowns aren't rendered yet
    }
}

// 2. FETCH & RENDER ENROLLMENTS (Optional status & userId)
async function loadEnrollments(status = "", userId = "") {
    const tbody = document.getElementById("enroll-table-body");
    if (!tbody) return;

    let url = `${ENROLL_API_BASE}/`;
    if (userId.trim()) {
        url = `${ENROLL_API_BASE}/user/${encodeURIComponent(userId.trim())}`;
    } else if (status.trim()) {
        const params = new URLSearchParams({ status: status.trim() });
        url = `${ENROLL_API_BASE}/?${params.toString()}`;
    }

    try {
        const res = await fetch(url);
        const data = await res.json();

        if (!res.ok) {
            tbody.innerHTML = `<tr><td colspan="8">${escapeHtml(data.error || "No enrollments found.")}</td></tr>`;
            return;
        }

        let records = Array.isArray(data) ? data : [];
        if (userId.trim() && status.trim()) {
            records = records.filter((r) => r.completion_status === status.trim());
        }

        tbody.innerHTML = "";
        if (records.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8">No enrollment records found.</td></tr>`;
            return;
        }

        records.forEach((row) => {
            const uid = Number(row.user_id);
            const cid = Number(row.course_id);
            const currentStatusLiteral = JSON.stringify(String(row.completion_status || "In Progress"));
            const tr = document.createElement("tr");
            // CHANGED: the onclick attribute is wrapped in single quotes so the
            // double quotes produced by JSON.stringify don't end the attribute early.
            // (JSON.stringify doesn't emit single quotes for these fixed status
            // values, but escape them anyway for safety.)
            const safeStatusLiteral = currentStatusLiteral.replace(/'/g, "&#39;");
            tr.innerHTML = `
                <td>${escapeHtml(row.enrollment_id ?? "-")}</td>
                <td>${escapeHtml(row.user_id)}</td>
                <td>${escapeHtml(row.course_id)}</td>
                <td>${escapeHtml(row.completion_status || "")}</td>
                <td>${escapeHtml(row.date_enrolled || "")}</td>
                <td>${escapeHtml(row.date_last_active || "")}</td>
                <td>${escapeHtml(row.date_complete || "-")}</td>
                <td>
                    <button type="button" onclick='startEditEnroll(${uid}, ${cid}, ${safeStatusLiteral})'>Edit Status</button>
                    <button type="button" onclick='deleteEnroll(${uid}, ${cid})'>Delete</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) {
        showEnrollMessage("Network error while fetching enrollments.", true);
    }
}

// 3. LOAD ENROLLMENT INTO FORM FOR EDITING STATUS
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

// Reset form back to Add Enrollment mode
function resetEnrollForm() {
    const form = document.getElementById("enroll-form");
    if (form) form.reset();

    const editModeInput = document.getElementById("edit-enroll-mode");
    if (editModeInput) editModeInput.value = "";

    const userSelect = document.getElementById("enroll-user-id");
    if (userSelect) userSelect.disabled = false;

    const courseSelect = document.getElementById("enroll-course-id");
    if (courseSelect) courseSelect.disabled = false;

    const cancelBtn = document.getElementById("cancel-enroll-edit-btn");
    if (cancelBtn) cancelBtn.style.display = "none";
}

// 4. ADD ENROLLMENT (POST) OR UPDATE STATUS (PUT)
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

// 5. DELETE ENROLLMENT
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

// 6. TOPIC TREND REPORT
async function handleTopicTrendSubmit(e) {
    e.preventDefault();
    const month = document.getElementById("trend-month")?.value || "";
    const year = document.getElementById("trend-year")?.value || "";
    const tbody = document.getElementById("topic-trend-body");
    if (!month || !year || !tbody) return;

    try {
        const params = new URLSearchParams({ month, year });
        const res = await fetch(`${ENROLL_API_BASE}/reports/topic-trend?${params.toString()}`);
        const data = await res.json();

        if (!res.ok) {
            showEnrollMessage(data.error || "Failed to load topic trend report.", true);
            return;
        }

        tbody.innerHTML = "";
        if (!Array.isArray(data) || data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="3">No completed enrollments found for ${escapeHtml(month)}/${escapeHtml(year)}.</td></tr>`;
            return;
        }

        data.forEach((row) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${escapeHtml(row.course_id)}</td>
                <td>${escapeHtml(row.course_title)}</td>
                <td>${escapeHtml(row.enrollment_count)}</td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) {
        showEnrollMessage("Network error while loading topic trend report.", true);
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