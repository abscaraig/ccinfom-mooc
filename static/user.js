const USER_API_BASE = "/api/users";

document.addEventListener("DOMContentLoaded", () => {
    populateYearDropdowns();
    loadUsers();

    // Open Add User drawer
    const openAddBtn = document.getElementById("open-add-user-btn");
    if (openAddBtn) {
        openAddBtn.addEventListener("click", () => {
            resetUserForm();
            openUserDrawer("Add User");
        });
    }

    // Close drawer buttons & backdrop & Escape key
    const closeDrawerBtn = document.getElementById("close-user-drawer-btn");
    const backdrop = document.getElementById("user-drawer-backdrop");
    if (closeDrawerBtn) {
        closeDrawerBtn.addEventListener("click", closeUserDrawer);
    }
    if (backdrop) {
        backdrop.addEventListener("click", closeUserDrawer);
    }
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            const drawer = document.getElementById("user-drawer");
            if (drawer && !drawer.classList.contains("hidden")) {
                closeUserDrawer();
            }
        }
    });

    // Form submit for Add / Update User
    const userForm = document.getElementById("user-form");
    if (userForm) {
        userForm.addEventListener("submit", handleUserFormSubmit);
    }

    // Cancel Edit button
    const cancelEditBtn = document.getElementById("cancel-edit-btn");
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener("click", () => {
            resetUserForm();
            closeUserDrawer();
        });
    }

    // Filter Users by Month & Year
    const filterForm = document.getElementById("user-filter-form");
    if (filterForm) {
        filterForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const searchIdInput = document.getElementById("search-user-id");
            if (searchIdInput) searchIdInput.value = "";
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
            const searchIdInput = document.getElementById("search-user-id");
            if (searchIdInput) searchIdInput.value = "";
            loadUsers();
        });
    }

    // View Specific User by ID directly in the main user table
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

function openUserDrawer(title = "Add / Edit User") {
    const drawer = document.getElementById("user-drawer");
    const backdrop = document.getElementById("user-drawer-backdrop");
    const titleEl = document.getElementById("user-drawer-title");
    if (titleEl) titleEl.textContent = title;
    if (backdrop) backdrop.classList.remove("hidden");
    if (drawer) drawer.classList.remove("hidden");

    const firstNameInput = document.getElementById("first-name");
    if (firstNameInput) firstNameInput.focus();
}

function closeUserDrawer() {
    const drawer = document.getElementById("user-drawer");
    const backdrop = document.getElementById("user-drawer-backdrop");
    if (drawer) drawer.classList.add("hidden");
    if (backdrop) backdrop.classList.add("hidden");
}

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

function renderUsersTable(users, emptyMessage = "No user records found.") {
    const tbody = document.getElementById("user-table-body");
    if (!tbody) return;

    tbody.innerHTML = "";
    if (!Array.isArray(users) || users.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5">${escapeHtml(emptyMessage)}</td></tr>`;
        return;
    }

    users.forEach((user) => {
        const id = Number(user.user_id);
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${escapeHtml(user.user_id)}</td>
            <td>${escapeHtml(user.first_name)}</td>
            <td>${escapeHtml(user.last_name)}</td>
            <td>${escapeHtml(user.date_registered || "")}</td>
            <td>
                <button type="button" onclick="startEditUser(${id})">Edit</button>
                <button type="button" onclick="deleteUser(${id})">Delete</button>
            </td>
        `;
        tbody.appendChild(tr);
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

        renderUsersTable(data, "No user records found.");
    } catch (err) {
        showUserMessage("Network error while fetching users.", true);
    }
}

// 2. VIEW SPECIFIC USER BY ID IN MAIN USER TABLE
async function handleSearchUserById(e) {
    e.preventDefault();
    const idInput = document.getElementById("search-user-id");
    const idValue = idInput ? idInput.value.trim() : "";
    if (!idValue) return;

    try {
        const res = await fetch(`${USER_API_BASE}/${encodeURIComponent(idValue)}`);
        const data = await res.json();

        if (!res.ok) {
            renderUsersTable([], data.error || `User #${idValue} not found.`);
            return;
        }

        renderUsersTable([data]);
    } catch (err) {
        renderUsersTable([], "Error looking up user.");
    }
}

// 3. LOAD USER INTO DRAWER FORM FOR EDITING (Date Registered intentionally excluded)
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

        const manualIdGroup = document.getElementById("new-user-id-group");
        if (manualIdGroup) manualIdGroup.style.display = "none";

        const manualIdInput = document.getElementById("new-user-id");
        if (manualIdInput) {
            manualIdInput.value = "";
            manualIdInput.disabled = true;
        }

        const firstNameInput = document.getElementById("first-name");
        if (firstNameInput) firstNameInput.value = data.first_name || "";

        const lastNameInput = document.getElementById("last-name");
        if (lastNameInput) lastNameInput.value = data.last_name || "";

        openUserDrawer(`Edit User #${data.user_id}`);
    } catch (err) {
        showUserMessage("Network error while loading user details.", true);
    }
}

function resetUserForm() {
    const form = document.getElementById("user-form");
    if (form) form.reset();

    const editIdInput = document.getElementById("edit-user-id");
    if (editIdInput) editIdInput.value = "";

    const manualIdGroup = document.getElementById("new-user-id-group");
    if (manualIdGroup) manualIdGroup.style.display = "";

    const manualIdInput = document.getElementById("new-user-id");
    if (manualIdInput) manualIdInput.disabled = false;
}

// 4. ADD OR UPDATE USER
async function handleUserFormSubmit(e) {
    e.preventDefault();
    const editIdInput = document.getElementById("edit-user-id");
    const userId = editIdInput ? editIdInput.value.trim() : "";
    const manualUserIdInput = document.getElementById("new-user-id");
    const manualUserId = manualUserIdInput ? manualUserIdInput.value.trim() : "";
    const firstName = document.getElementById("first-name").value.trim();
    const lastName = document.getElementById("last-name").value.trim();

    const isEdit = Boolean(userId);
    const url = isEdit ? `${USER_API_BASE}/${encodeURIComponent(userId)}` : `${USER_API_BASE}/`;
    const method = isEdit ? "PUT" : "POST";

    const payload = {
        first_name: firstName,
        last_name: lastName
    };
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
        closeUserDrawer();

        const activeLookupId = document.getElementById("search-user-id")?.value.trim();
        if (activeLookupId) {
            await handleSearchUserById(new Event("submit"));
        } else {
            await loadUsers();
        }
    } catch (err) {
        showUserMessage("Network error while saving user.", true);
    }
}

// 5. DELETE USER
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
        const searchIdInput = document.getElementById("search-user-id");
        if (searchIdInput && searchIdInput.value.trim() === String(userId)) {
            searchIdInput.value = "";
        }
        await loadUsers();
    } catch (err) {
        showUserMessage("Network error while deleting user.", true);
    }
}

// 6. COURSE COMPLETION REPORT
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