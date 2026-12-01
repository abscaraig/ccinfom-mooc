const USER_API_BASE = "/api/users";

document.addEventListener("DOMContentLoaded", () => {
    populateYearDropdowns();
    loadUsers();

    document.getElementById("open-add-user-btn")?.addEventListener("click", () => {
        resetUserForm();
        openUserDrawer("Add User");
    });

    document.getElementById("close-user-drawer-btn")?.addEventListener("click", closeUserDrawer);
    document.getElementById("user-drawer-backdrop")?.addEventListener("click", closeUserDrawer);

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !document.getElementById("user-drawer")?.classList.contains("hidden")) {
            closeUserDrawer();
        }
    });

    document.getElementById("user-form")?.addEventListener("submit", handleUserFormSubmit);

    document.getElementById("cancel-edit-btn")?.addEventListener("click", () => {
        resetUserForm();
        closeUserDrawer();
    });

    document.getElementById("user-filter-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const searchIdInput = document.getElementById("search-user-id");
        if (searchIdInput) searchIdInput.value = "";
        const month = document.getElementById("filter-month")?.value || "";
        const year = document.getElementById("filter-year")?.value || "";
        loadUsers(month, year);
    });

    document.getElementById("reset-filter-btn")?.addEventListener("click", () => {
        const monthEl = document.getElementById("filter-month");
        const yearEl = document.getElementById("filter-year");
        const searchIdInput = document.getElementById("search-user-id");
        if (monthEl) monthEl.value = "";
        if (yearEl) yearEl.value = "";
        if (searchIdInput) searchIdInput.value = "";
        loadUsers();
    });

    document.getElementById("user-search-form")?.addEventListener("submit", handleSearchUserById);
});

function openUserDrawer(title = "Add / Edit User") {
    const titleEl = document.getElementById("user-drawer-title");
    if (titleEl) titleEl.textContent = title;
    document.getElementById("user-drawer-backdrop")?.classList.remove("hidden");
    document.getElementById("user-drawer")?.classList.remove("hidden");
    document.getElementById("first-name")?.focus();
}

function closeUserDrawer() {
    document.getElementById("user-drawer")?.classList.add("hidden");
    document.getElementById("user-drawer-backdrop")?.classList.add("hidden");
}

function populateYearDropdowns() {
    const select = document.getElementById("filter-year");
    if (!select) return;
    const currentYear = new Date().getFullYear();

    for (let y = currentYear + 1; y >= 2020; y--) {
        const option = document.createElement("option");
        option.value = y;
        option.textContent = y;
        select.appendChild(option);
    }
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

async function handleSearchUserById(e) {
    e.preventDefault();
    const idValue = document.getElementById("search-user-id")?.value.trim() || "";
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
    document.getElementById("user-form")?.reset();
    const editIdInput = document.getElementById("edit-user-id");
    if (editIdInput) editIdInput.value = "";
}

async function handleUserFormSubmit(e) {
    e.preventDefault();
    const userId = document.getElementById("edit-user-id")?.value.trim() || "";
    const firstName = document.getElementById("first-name")?.value.trim() || "";
    const lastName = document.getElementById("last-name")?.value.trim() || "";

    const isEdit = Boolean(userId);
    const url = isEdit ? `${USER_API_BASE}/${encodeURIComponent(userId)}` : `${USER_API_BASE}/`;
    const method = isEdit ? "PUT" : "POST";

    try {
        const res = await fetch(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ first_name: firstName, last_name: lastName })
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