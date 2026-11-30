const UNI_API_BASE = "/api/universities";

document.addEventListener("DOMContentLoaded", () => {
    loadUniversityFilters();
    loadUniversities();

    // Open Add University drawer
    const openAddBtn = document.getElementById("open-add-uni-btn");
    if (openAddBtn) {
        openAddBtn.addEventListener("click", () => {
            resetUniForm();
            openUniDrawer("Add University");
        });
    }

    // Close drawer via Close button, backdrop, or Escape key
    const closeDrawerBtn = document.getElementById("close-uni-drawer-btn");
    const backdrop = document.getElementById("uni-drawer-backdrop");
    if (closeDrawerBtn) {
        closeDrawerBtn.addEventListener("click", closeUniDrawer);
    }
    if (backdrop) {
        backdrop.addEventListener("click", closeUniDrawer);
    }
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            const drawer = document.getElementById("uni-drawer");
            if (drawer && !drawer.classList.contains("hidden")) {
                closeUniDrawer();
            }
        }
    });

    // Form submit for Add / Update University
    const uniForm = document.getElementById("uni-form");
    if (uniForm) {
        uniForm.addEventListener("submit", handleUniFormSubmit);
    }

    // Cancel Edit button
    const cancelEditBtn = document.getElementById("cancel-uni-edit-btn");
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener("click", () => {
            resetUniForm();
            closeUniDrawer();
        });
    }

    // Filter Universities by Municipality & Region
    const filterForm = document.getElementById("uni-filter-form");
    if (filterForm) {
        filterForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const municipality = document.getElementById("filter-municipality")?.value || "";
            const region = document.getElementById("filter-region")?.value || "";
            loadUniversities(municipality, region);
        });
    }

    // Reset Filter button
    const resetFilterBtn = document.getElementById("reset-uni-filter-btn");
    if (resetFilterBtn) {
        resetFilterBtn.addEventListener("click", () => {
            const muniSelect = document.getElementById("filter-municipality");
            const regionSelect = document.getElementById("filter-region");
            if (muniSelect) muniSelect.value = "";
            if (regionSelect) regionSelect.value = "";
            loadUniversities();
        });
    }

    // View Specific University by ID
    const searchForm = document.getElementById("uni-search-form");
    if (searchForm) {
        searchForm.addEventListener("submit", handleSearchUniById);
    }
});

function openUniDrawer(title = "Add / Edit University") {
    const drawer = document.getElementById("uni-drawer");
    const backdrop = document.getElementById("uni-drawer-backdrop");
    const titleEl = document.getElementById("uni-drawer-title");
    if (titleEl) titleEl.textContent = title;
    if (backdrop) backdrop.classList.remove("hidden");
    if (drawer) drawer.classList.remove("hidden");

    const idInput = document.getElementById("university-id");
    const nameInput = document.getElementById("university-name");
    if (idInput && !idInput.disabled) {
        idInput.focus();
    } else if (nameInput) {
        nameInput.focus();
    }
}

function closeUniDrawer() {
    const drawer = document.getElementById("uni-drawer");
    const backdrop = document.getElementById("uni-drawer-backdrop");
    if (drawer) drawer.classList.add("hidden");
    if (backdrop) backdrop.classList.add("hidden");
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

// 1. FETCH & POPULATE MUNICIPALITY AND REGION FILTER DROPDOWNS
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

        if (muniSelect && Array.isArray(data.municipalities)) {
            const currentMuni = muniSelect.value;
            muniSelect.innerHTML = `<option value="">All Municipalities</option>`;
            data.municipalities.forEach((muni) => {
                const option = document.createElement("option");
                option.value = muni;
                option.textContent = muni;
                muniSelect.appendChild(option);
            });
            muniSelect.value = currentMuni;
        }

        if (regionSelect && Array.isArray(data.regions)) {
            const currentRegion = regionSelect.value;
            regionSelect.innerHTML = `<option value="">All Regions</option>`;
            data.regions.forEach((region) => {
                const option = document.createElement("option");
                option.value = region;
                option.textContent = region;
                regionSelect.appendChild(option);
            });
            regionSelect.value = currentRegion;
        }
    } catch (err) {
        showUniMessage("Network error while loading university filters.", true);
    }
}

// 2. FETCH & RENDER ALL UNIVERSITIES (Optional municipality & region filters)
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

// 3. VIEW SPECIFIC UNIVERSITY BY ID IN LOOKUP TABLE
async function handleSearchUniById(e) {
    e.preventDefault();
    const idInput = document.getElementById("search-uni-id");
    const tbody = document.getElementById("uni-table-body");
    const uniId = idInput ? idInput.value.trim().toUpperCase() : "";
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

// 4. LOAD UNIVERSITY INTO DRAWER FORM FOR EDITING
async function startEditUni(universityId) {
    try {
        const res = await fetch(`${UNI_API_BASE}/${encodeURIComponent(universityId)}`);
        const data = await res.json();

        if (!res.ok) {
            showUniMessage(data.error || "Failed to load university for editing.", true);
            return;
        }

        const editIdInput = document.getElementById("edit-uni-id");
        if (editIdInput) editIdInput.value = data.university_id;

        const idInput = document.getElementById("university-id");
        if (idInput) {
            idInput.value = data.university_id || "";
            idInput.disabled = true;
        }

        const nameInput = document.getElementById("university-name");
        if (nameInput) nameInput.value = data.university_name || "";

        const muniInput = document.getElementById("municipality");
        if (muniInput) muniInput.value = data.municipality || "";

        const regionInput = document.getElementById("region");
        if (regionInput) regionInput.value = data.region || "";

        openUniDrawer(`Edit University (${data.university_id})`);
    } catch (err) {
        showUniMessage("Network error while loading university details.", true);
    }
}

// Reset form back to Add University mode
function resetUniForm() {
    const form = document.getElementById("uni-form");
    if (form) form.reset();

    const editIdInput = document.getElementById("edit-uni-id");
    if (editIdInput) editIdInput.value = "";

    const idInput = document.getElementById("university-id");
    if (idInput) idInput.disabled = false;
}

// 5. ADD OR UPDATE UNIVERSITY
async function handleUniFormSubmit(e) {
    e.preventDefault();
    const editIdInput = document.getElementById("edit-uni-id");
    const existingId = editIdInput ? editIdInput.value.trim() : "";
    const isEdit = Boolean(existingId);

    const rawId = document.getElementById("university-id")?.value.trim().toUpperCase() || "";
    const universityName = document.getElementById("university-name")?.value.trim() || "";
    const municipality = document.getElementById("municipality")?.value.trim() || "";
    const region = document.getElementById("region")?.value.trim().toUpperCase() || "";

    const url = isEdit
        ? `${UNI_API_BASE}/${encodeURIComponent(existingId)}`
        : `${UNI_API_BASE}/`;
    const method = isEdit ? "PUT" : "POST";

    const payload = isEdit
        ? {
              university_name: universityName,
              municipality: municipality,
              region: region
          }
        : {
              university_id: rawId,
              university_name: universityName,
              municipality: municipality,
              region: region
          };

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

        // Keep lookup table in sync if this university is currently shown there
        const lookupBody = document.getElementById("uni-lookup-table-body");
        const targetId = isEdit ? existingId : rawId;
        if (lookupBody && lookupBody.querySelector(`button[onclick='startEditUni(${JSON.stringify(String(targetId))})']`)) {
            const refreshRes = await fetch(`${UNI_API_BASE}/${encodeURIComponent(targetId)}`);
            if (refreshRes.ok) {
                const updatedUni = await refreshRes.json();
                lookupBody.innerHTML = `<tr>${buildUniRowHtml(updatedUni)}</tr>`;
            }
        }
    } catch (err) {
        showUniMessage("Network error while saving university.", true);
    }
}

// 6. DELETE UNIVERSITY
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

        const lookupBody = document.getElementById("uni-lookup-table-body");
        if (lookupBody && lookupBody.querySelector(`button[onclick='deleteUni(${JSON.stringify(String(universityId))})']`)) {
            lookupBody.innerHTML = `<tr><td colspan="5">University ${escapeHtml(universityId)} was deleted.</td></tr>`;
        }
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