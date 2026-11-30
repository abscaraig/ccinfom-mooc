const USER_API_BASE = "/api/users";

document.addEventListener("DOMContentLoaded", () => {
    populateYearDropdowns();
    loadUsers();

    // Form submit for Add / Update User
    const userForm = document.getElementById("user-form");
    if (userForm) {
        userForm.addEventListener("submit", handleUserFormSubmit);
    }

    // Cancel Edit button
    const cancelEditBtn = document.getElementById("cancel-edit-btn");
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener("click", resetUserForm);
        cancelEditBtn.style.display = "none";
    }

    // Filter Users by Month & Year
    const filterForm = document.getElementById("user-filter-form");
    if (filterForm) {
        filterForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const month = document.getElementById("filter-month").value;
            const year = document.getElementById("filter-year").value;
            loadUsers(month, year);
        });
    }

    // Reset Filter button
    const resetFilterBtn = document.getElementById("reset-filter-btn");
    if (resetFilterBtn) {
        resetFilterBtn.addEventListener("click", () => {
            document.getElementById("filter-month").value = "";
            document.getElementById("filter-year").value = "";
            loadUsers();
        });
    }

    // View Specific User by ID
    const searchForm = document.getElementById("user-search-form");
    if (searchForm) {
        searchForm.addEventListener("submit", handleSearchUserById);
    }

    // Generate Course Completion Report
    const reportForm = document.getElementById("completion-report-form");
    if (reportForm) {
        reportForm.addEventListener("submit", handleCompletionReportSubmit);
    }
});

// Populate year dropdowns dynamically (2020 to current year + 1)
function populateYearDropdowns() {
    const currentYear = new Date().getFullYear();
    const yearSelectors = ["filter-year", "report-year"];

    yearSelectors.forEach((id) => {
        const select = document.getElementById(id);
        if (!select) return;
        for (let y = currentYear + 1; y >= 2020; y--) {
            const option = document.createElement("option");
            option.value = y;
            option.textContent = y;
            select.appendChild(option);
        }
    });
}

// 1. FETCH & RENDER ALL USERS (Optional month & year filters)
async function loadUsers(month = "", year = "") {
    const tbody = document.getElementById("user-table-body");
    if (!tbody) return;

    const params = new URLSearchParams();
    if (month) params.append("month", month);
    if (year) params.append("year", year);

    const url = params.toString() ? `${USER_API_BASE}/?${params.toString()}` : `${USER_API_BASE}/`;

    try {
        const res = await fetch(url);
        const data = await res.json();

        if (!res.ok) {
            showUserMessage(data.error || "Failed to load users.", true);
            return;
        }

        tbody.innerHTML = "";
        if (data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5">No user records found.</td></tr>`;
            return;
        }

        data.forEach((user) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${user.user_id}</td>
                <td>${escapeHtml(user.first_name)}</td>
                <td>${escapeHtml(user.last_name)}</td>
                <td>${user.date_registered || ""}</td>
                <td>
                    <button type="button" onclick="startEditUser(${user.user_id})">Edit</button>
                    <button type="button" onclick="deleteUser(${user.user_id})">Delete</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) {
        showUserMessage("Network error while fetching users.", true);
    }
}

// 2. VIEW SPECIFIC USER BY ID
async function handleSearchUserById(e) {
    e.preventDefault();
    const idInput = document.getElementById("search-user-id").value.trim();
    const resultBox = document.getElementById("single-user-result");
    if (!idInput || !resultBox) return;

    try {
        const res = await fetch(`${USER_API_BASE}/${encodeURIComponent(idInput)}`);
        const data = await res.json();

        if (!res.ok) {
            resultBox.textContent = data.error || "User not found.";
            return;
        }

        resultBox.innerHTML = `
            <strong>User #${data.user_id}:</strong> ${escapeHtml(data.first_name)} ${escapeHtml(data.last_name)}
            (Registered: ${data.date_registered})
        `;
    } catch (err) {
        resultBox.textContent = "Error looking up user.";
    }
}

// 3. LOAD USER INTO FORM FOR EDITING
async function startEditUser(userId) {
    try {
        const res = await fetch(`${USER_API_BASE}/${encodeURIComponent(userId)}`);
        const data = await res.json();

        if (!res.ok) {
            showUserMessage(data.error || "Failed to load user for editing.", true);
            return;
        }

        const editIdInput = document.getElementById("edit-user-id");
        if (editIdInput) editIdInput.value = data.user_id;

        const manualIdInput = document.getElementById("new-user-id");
        if (manualIdInput) {
            manualIdInput.value = data.user_id;
            manualIdInput.disabled = true;
        }

        const firstNameInput = document.getElementById("first-name");
        if (firstNameInput) firstNameInput.value = data.first_name || "";

        const lastNameInput = document.getElementById("last-name");
        if (lastNameInput) lastNameInput.value = data.last_name || "";

        const dateInput = document.getElementById("date-registered");
        if (dateInput) dateInput.value = data.date_registered || "";

        const cancelBtn = document.getElementById("cancel-edit-btn");
        if (cancelBtn) cancelBtn.style.display = "inline-block";
    } catch (err) {
        showUserMessage("Network error while loading user details.", true);
    }
}

function resetUserForm() {
    const form = document.getElementById("user-form");
    if (form) form.reset();

    const editIdInput = document.getElementById("edit-user-id");
    if(editIdInput) editIdInput.value = "";

    const manualIdInput = document.getElementById("new-user-id");
    if (manualIdInput) manualIdInput.disabled = false;

    const cancelBtn = document.getElementById("cancel-edit-btn");
    if (cancelBtn) cancelBtn.style.display = "none"
}

// 3. ADD OR UPDATE USER
async function handleUserFormSubmit(e) {
    e.preventDefault();
    const editIdInput = document.getElementById("edit-user-id");
    const userId = editIdInput ? editIdInput.value.trim() : "";
    const manualUserIdInput = document.getElementById("new-user-id");
    const manualUserId = manualUserIdInput ? manualUserIdInput.value.trim() : "";
    const firstName = document.getElementById("first-name").value.trim();
    const lastName = document.getElementById("last-name").value.trim();
    const dateRegistered = document.getElementById("date-registered").value;

    const isEdit = Boolean(userId);
    const url = isEdit ? `${USER_API_BASE}/${encodeURIComponent(userId)}` : `${USER_API_BASE}/`;
    const method = isEdit ? "PUT" : "POST";

    const payload = {
        first_name: firstName,
        last_name: lastName
    };
    if (dateRegistered) {
        payload.date_registered = dateRegistered;
    }
    if (!isEdit && manualUserId) {
        payload.user_id = manualUserId;
    }

    try {
        const res = await fetch(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (!res.ok) {
            showUserMessage(data.error || "Failed to save user.", true);
            return;
        }

        showUserMessage(data.message || "User saved successfully!", false);
        resetUserForm();
        loadUsers();
    } catch (err) {
        showUserMessage("Network error while saving user.", true);
    }
}

// 4. DELETE USER
async function deleteUser(userId) {
    if (!confirm(`Are you sure you want to delete User ID ${userId}?`)) return;

    try {
        const res = await fetch(`${USER_API_BASE}/${encodeURIComponent(userId)}`, { method: "DELETE" });
        const data = await res.json();

        if (!res.ok) {
            showUserMessage(data.error || "Failed to delete user.", true);
            return;
        }

        showUserMessage(data.message || "User deleted.", false);
        loadUsers();
    } catch (err) {
        showUserMessage("Network error while deleting user.", true);
    }
}

// 5. COURSE COMPLETION REPORT
async function handleCompletionReportSubmit(e) {
    e.preventDefault();
    const year = document.getElementById("report-year").value;
    const tbody = document.getElementById("completion-report-body");
    if (!year || !tbody) return;

    try {
        const res = await fetch(`${USER_API_BASE}/reports/course-completion?year=${encodeURIComponent(year)}`);
        const data = await res.json();

        if (!res.ok) {
            showUserMessage(data.error || "Failed to generate report.", true);
            return;
        }

        tbody.innerHTML = "";
        if (data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="3">No completed courses found for ${year}.</td></tr>`;
            return;
        }

        let grandTotal = 0;
        data.forEach((row) => {
            grandTotal += Number(row.total_completed || 0);
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${row.course_id}</td>
                <td>${escapeHtml(row.course_title)}</td>
                <td>${row.total_completed}</td>
            `;
            tbody.appendChild(tr);
        });

        const totalRow = document.createElement("tr");
        totalRow.innerHTML = `
            <td colspan="2"><strong>Total Completions (${year})</strong></td>
            <td><strong>${grandTotal}</strong></td>
        `;
        tbody.appendChild(totalRow);
    } catch (err) {
        showUserMessage("Network error while generating report.", true);
    }
}

function showUserMessage(msg, isError) {
    const box = document.getElementById("user-status-message");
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