const UNI_API_BASE = "/api/universities";

document.addEventListener("DOMContentLoaded", () => {
    loadUniversityFilters();
    loadUniversities();

    document.getElementById("open-add-uni-btn")?.addEventListener("click", () => {
        resetUniForm();
        openUniDrawer("Add University");
    });

    document.getElementById("close-uni-drawer-btn")?.addEventListener("click", closeUniDrawer);
    document.getElementById("uni-drawer-backdrop")?.addEventListener("click", closeUniDrawer);

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !document.getElementById("uni-drawer")?.classList.contains("hidden")) {
            closeUniDrawer();
        }
    });

    document.getElementById("uni-form")?.addEventListener("submit", handleUniFormSubmit);

    document.getElementById("cancel-uni-edit-btn")?.addEventListener("click", () => {
        resetUniForm();
        closeUniDrawer();
    });

    document.getElementById("uni-filter-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const municipality = document.getElementById("filter-municipality")?.value || "";
        const region = document.getElementById("filter-region")?.value || "";
        loadUniversities(municipality, region);
    });

    document.getElementById("reset-uni-filter-btn")?.addEventListener("click", () => {
        const muniSelect = document.getElementById("filter-municipality");
        const regionSelect = document.getElementById("filter-region");
        if (muniSelect) muniSelect.value = "";
        if (regionSelect) regionSelect.value = "";
        loadUniversities();
    });

    document.getElementById("uni-search-form")?.addEventListener("submit", handleSearchUniById);
});

function openUniDrawer(title = "Add / Edit University") {
    const titleEl = document.getElementById("uni-drawer-title");
    if (titleEl) titleEl.textContent = title;
    document.getElementById("uni-drawer-backdrop")?.classList.remove("hidden");
    document.getElementById("uni-drawer")?.classList.remove("hidden");

    const idInput = document.getElementById("university-id");
    if (idInput && !idInput.disabled) {
        idInput.focus();
    } else {
        document.getElementById("university-name")?.focus();
    }
}

function closeUniDrawer() {
    document.getElementById("uni-drawer")?.classList.add("hidden");
    document.getElementById("uni-drawer-backdrop")?.classList.add("hidden");
}

function buildUniRowHtml(uni) {
    const safeId = escapeHtml(uni.university_id);
    const jsId = JSON.stringify(String(uni.university_id));
    return `
        <td>${safeId}</td>
        <td>${escapeHtml(uni.university_name)}</td>
        <td>${escapeHtml(uni.municipality)}</td>
        <td>${escapeHtml(uni.region)}</td>
        <td>
            <button type="button" onclick='startEditUni(${jsId})'>Edit</button>
            <button type="button" onclick='deleteUni(${jsId})'>Delete</button>
        </td>
    `;
}

function populateFilterOptions(selectEl, items, defaultLabel) {
    if (!selectEl || !Array.isArray(items)) return;
    const prev = selectEl.value;
    selectEl.innerHTML = `<option value="">${defaultLabel}</option>`;
    items.forEach((val) => {
        const option = document.createElement("option");
        option.value = val;
        option.textContent = val;
        selectEl.appendChild(option);
    });
    selectEl.value = prev;
}

async function loadUniversityFilters() {
    const muniSelect = document.getElementById("filter-municipality");
    const regionSelect = document.getElementById("filter-region");
    if (!muniSelect && !regionSelect) return;

    try {
        const res = await fetch(`${UNI_API_BASE}/filters`);
        const data = await res.json();
        if (!res.ok) {
            showUniMessage(data.error || "Failed to load university filters.", true);
            return;
        }

        populateFilterOptions(muniSelect, data.municipalities, "All Municipalities");
        populateFilterOptions(regionSelect, data.regions, "All Regions");
    } catch (err) {
        showUniMessage("Network error while loading university filters.", true);
    }
}

async function loadUniversities(municipality = "", region = "") {
    const tbody = document.getElementById("uni-table-body");
    if (!tbody) return;

    const params = new URLSearchParams();
    if (municipality.trim()) params.append("municipality", municipality.trim());
    if (region.trim()) params.append("region", region.trim());

    const url = params.toString() ? `${UNI_API_BASE}/?${params.toString()}` : `${UNI_API_BASE}/`;

    try {
        const res = await fetch(url);
        const data = await res.json();
        if (!res.ok) {
            showUniMessage(data.error || "Failed to load universities.", true);
            return;
        }

        tbody.innerHTML = "";
        if (!Array.isArray(data) || data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5">No university records found.</td></tr>`;
            return;
        }

        data.forEach((uni) => {
            const tr = document.createElement("tr");
            tr.innerHTML = buildUniRowHtml(uni);
            tbody.appendChild(tr);
        });
    } catch (err) {
        showUniMessage("Network error while fetching universities.", true);
    }
}

async function handleSearchUniById(e) {
    e.preventDefault();
    const uniId = document.getElementById("search-uni-id")?.value.trim().toUpperCase() || "";
    const tbody = document.getElementById("uni-table-body");
    if (!uniId || !tbody) return;

    try {
        const res = await fetch(`${UNI_API_BASE}/${encodeURIComponent(uniId)}`);
        const data = await res.json();
        if (!res.ok) {
            tbody.innerHTML = `<tr><td colspan="5">${escapeHtml(data.error || "University not found.")}</td></tr>`;
            return;
        }
        tbody.innerHTML = `<tr>${buildUniRowHtml(data)}</tr>`;
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="5">Error looking up university.</td></tr>`;
    }
}

async function startEditUni(universityId) {
    try {
        const res = await fetch(`${UNI_API_BASE}/${encodeURIComponent(universityId)}`);
        const data = await res.json();
        if (!res.ok) {
            showUniMessage(data.error || "Failed to load university for editing.", true);
            return;
        }

        document.getElementById("edit-uni-id").value = data.university_id;

        const idInput = document.getElementById("university-id");
        if (idInput) {
            idInput.value = data.university_id || "";
            idInput.disabled = true;
        }

        document.getElementById("university-name").value = data.university_name || "";
        document.getElementById("municipality").value = data.municipality || "";
        document.getElementById("region").value = data.region || "";

        openUniDrawer(`Edit University (${data.university_id})`);
    } catch (err) {
        showUniMessage("Network error while loading university details.", true);
    }
}

function resetUniForm() {
    document.getElementById("uni-form")?.reset();
    const editIdInput = document.getElementById("edit-uni-id");
    if (editIdInput) editIdInput.value = "";
    const idInput = document.getElementById("university-id");
    if (idInput) idInput.disabled = false;
}

async function syncUniLookupRow(targetId, deleted = false) {
    const lookupBody = document.getElementById("uni-lookup-table-body");
    if (!lookupBody) return;
    const selector = `button[onclick*=${JSON.stringify(String(targetId))}]`;
    if (!lookupBody.querySelector(selector)) return;

    if (deleted) {
        lookupBody.innerHTML = `<tr><td colspan="5">University ${escapeHtml(targetId)} was deleted.</td></tr>`;
        return;
    }

    const res = await fetch(`${UNI_API_BASE}/${encodeURIComponent(targetId)}`);
    if (res.ok) {
        const updated = await res.json();
        lookupBody.innerHTML = `<tr>${buildUniRowHtml(updated)}</tr>`;
    }
}

async function handleUniFormSubmit(e) {
    e.preventDefault();
    const existingId = document.getElementById("edit-uni-id")?.value.trim() || "";
    const isEdit = Boolean(existingId);

    const rawId = document.getElementById("university-id")?.value.trim().toUpperCase() || "";
    const universityName = document.getElementById("university-name")?.value.trim() || "";
    const municipality = document.getElementById("municipality")?.value.trim() || "";
    const region = document.getElementById("region")?.value.trim().toUpperCase() || "";

    const url = isEdit ? `${UNI_API_BASE}/${encodeURIComponent(existingId)}` : `${UNI_API_BASE}/`;
    const method = isEdit ? "PUT" : "POST";

    const payload = {
        university_name: universityName,
        municipality: municipality,
        region: region
    };
    if (!isEdit) {
        payload.university_id = rawId;
    }

    try {
        const res = await fetch(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) {
            showUniMessage(data.error || "Failed to save university.", true);
            return;
        }

        showUniMessage(data.message || "University saved successfully!", false);
        resetUniForm();
        closeUniDrawer();
        await Promise.all([loadUniversities(), loadUniversityFilters()]);
        await syncUniLookupRow(isEdit ? existingId : rawId, false);
    } catch (err) {
        showUniMessage("Network error while saving university.", true);
    }
}

async function deleteUni(universityId) {
    if (!confirm(`Are you sure you want to delete University ${universityId}?`)) return;

    try {
        const res = await fetch(`${UNI_API_BASE}/${encodeURIComponent(universityId)}`, {
            method: "DELETE"
        });
        const data = await res.json();
        if (!res.ok) {
            showUniMessage(data.error || "Failed to delete university.", true);
            return;
        }

        showUniMessage(data.message || "University deleted.", false);
        await Promise.all([loadUniversities(), loadUniversityFilters()]);
        await syncUniLookupRow(universityId, true);
    } catch (err) {
        showUniMessage("Network error while deleting university.", true);
    }
}

function showUniMessage(msg, isError) {
    const box = document.getElementById("uni-status-message");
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