const UNI_API_BASE = "/api/universities";

document.addEventListener("DOMContentLoaded", () => {
    loadUniversityFilters();
    loadUniversities();

    // Form submit for Add / Update University
    const uniForm = document.getElementById("uni-form");
    if (uniForm) {
        uniForm.addEventListener("submit", handleUniFormSubmit);
    }

    // Cancel Edit button
    const cancelEditBtn = document.getElementById("cancel-uni-edit-btn");
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener("click", resetUniForm);
        cancelEditBtn.style.display = "none";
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
            const safeId = escapeHtml(uni.university_id);
            const jsId = JSON.stringify(String(uni.university_id));
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${safeId}</td>
                <td>${escapeHtml(uni.university_name)}</td>
                <td>${escapeHtml(uni.municipality)}</td>
                <td>${escapeHtml(uni.region)}</td>
                <td>
                    <button type="button" onclick='startEditUni(${jsId})'>Edit</button>
                    <button type="button" onclick='deleteUni(${jsId})'>Delete</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) {
        showUniMessage("Network error while fetching universities.", true);
    }
}

// 3. VIEW SPECIFIC UNIVERSITY BY ID
async function handleSearchUniById(e) {
    e.preventDefault();
    const idInput = document.getElementById("search-uni-id");
    const resultBox = document.getElementById("single-uni-result");
    const uniId = idInput ? idInput.value.trim().toUpperCase() : "";
    if (!uniId || !resultBox) return;

    try {
        const res = await fetch(`${UNI_API_BASE}/${encodeURIComponent(uniId)}`);
        const data = await res.json();

        if (!res.ok) {
            resultBox.textContent = data.error || "University not found.";
            return;
        }

        resultBox.innerHTML = `
            <strong>${escapeHtml(data.university_id)}:</strong> ${escapeHtml(data.university_name)}
            (${escapeHtml(data.municipality)}, ${escapeHtml(data.region)})
        `;
    } catch (err) {
        resultBox.textContent = "Error looking up university.";
    }
}

// 4. LOAD UNIVERSITY INTO FORM FOR EDITING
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

        const cancelBtn = document.getElementById("cancel-uni-edit-btn");
        if (cancelBtn) cancelBtn.style.display = "inline-block";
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

    const cancelBtn = document.getElementById("cancel-uni-edit-btn");
    if (cancelBtn) cancelBtn.style.display = "none";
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
        await Promise.all([loadUniversities(), loadUniversityFilters()]);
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