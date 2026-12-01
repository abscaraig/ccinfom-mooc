const COURSE_API_BASE = "/api/courses";
const COURSE_UNI_API = "/api/universities";

document.addEventListener("DOMContentLoaded", () => {
    loadCourseFields();
    loadUniversityOptions();
    loadCourses();

    document.getElementById("open-add-course-btn")?.addEventListener("click", () => {
        resetCourseForm();
        openCourseDrawer("Add Course");
    });

    document.getElementById("close-course-drawer-btn")?.addEventListener("click", closeCourseDrawer);
    document.getElementById("course-drawer-backdrop")?.addEventListener("click", closeCourseDrawer);

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !document.getElementById("course-drawer")?.classList.contains("hidden")) {
            closeCourseDrawer();
        }
    });

    document.getElementById("course-form")?.addEventListener("submit", handleCourseFormSubmit);

    document.getElementById("cancel-course-edit-btn")?.addEventListener("click", () => {
        resetCourseForm();
        closeCourseDrawer();
    });

    document.getElementById("course-filter-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const fieldOfStudy = document.getElementById("filter-field-of-study")?.value || "";
        const universityId = document.getElementById("filter-university-id")?.value || "";
        loadCourses(fieldOfStudy, universityId);
    });

    document.getElementById("reset-course-filter-btn")?.addEventListener("click", () => {
        const fieldSelect = document.getElementById("filter-field-of-study");
        const uniSelect = document.getElementById("filter-university-id");
        if (fieldSelect) fieldSelect.value = "";
        if (uniSelect) uniSelect.value = "";
        loadCourses();
    });

    document.getElementById("course-search-form")?.addEventListener("submit", handleSearchCourseById);
});

function openCourseDrawer(title = "Add / Edit Course") {
    const drawer = document.getElementById("course-drawer");
    const backdrop = document.getElementById("course-drawer-backdrop");
    const titleEl = document.getElementById("course-drawer-title");
    if (titleEl) titleEl.textContent = title;
    backdrop?.classList.remove("hidden");
    drawer?.classList.remove("hidden");
    document.getElementById("course-title")?.focus();
}

function closeCourseDrawer() {
    document.getElementById("course-drawer")?.classList.add("hidden");
    document.getElementById("course-drawer-backdrop")?.classList.add("hidden");
}

function buildCourseRowHtml(course) {
    const courseId = Number(course.course_id);
    return `
        <td>${escapeHtml(course.course_id)}</td>
        <td>${escapeHtml(course.course_title)}</td>
        <td>${escapeHtml(course.field_of_study)}</td>
        <td>${escapeHtml(course.university_id)}</td>
        <td>
            <button type="button" onclick="startEditCourse(${courseId})">Edit</button>
            <button type="button" onclick="deleteCourse(${courseId})">Delete</button>
        </td>
    `;
}

function populateSelect(selectEl, items, defaultLabel, getValue, getLabel) {
    if (!selectEl) return;
    const prevVal = selectEl.value;
    selectEl.innerHTML = `<option value="">${defaultLabel}</option>`;
    items.forEach((item) => {
        const val = getValue(item);
        const text = getLabel(item);
        if (!val) return;
        const opt = document.createElement("option");
        opt.value = val;
        opt.textContent = text;
        selectEl.appendChild(opt);
    });
    selectEl.value = prevVal;
}

async function loadCourseFields() {
    const fieldSelect = document.getElementById("filter-field-of-study");
    if (!fieldSelect) return;

    try {
        const res = await fetch(`${COURSE_API_BASE}/fields`);
        const data = await res.json();
        if (!res.ok) {
            showCourseMessage(data.error || "Failed to load course fields.", true);
            return;
        }
        const fields = Array.isArray(data) ? data : data.fields_of_study || data.fields || [];
        populateSelect(
            fieldSelect,
            fields,
            "All Fields of Study",
            (f) => (typeof f === "string" ? f : f.field_of_study),
            (f) => (typeof f === "string" ? f : f.field_of_study)
        );
    } catch (err) {
        showCourseMessage("Network error while loading fields of study.", true);
    }
}

async function loadUniversityOptions() {
    const formUniSelect = document.getElementById("course-university-id");
    const filterUniSelect = document.getElementById("filter-university-id");
    if (!formUniSelect && !filterUniSelect) return;

    try {
        const res = await fetch(`${COURSE_UNI_API}/`);
        const data = await res.json();
        if (!res.ok || !Array.isArray(data)) return;

        populateSelect(
            formUniSelect,
            data,
            "Select University",
            (u) => u.university_id,
            (u) => `${u.university_id} — ${u.university_name}`
        );
        populateSelect(
            filterUniSelect,
            data,
            "All Universities",
            (u) => u.university_id,
            (u) => `${u.university_id} — ${u.university_name}`
        );
    } catch (err) {
    }
}

function renderCourseRows(tbody, rows, emptyText) {
    tbody.innerHTML = "";
    if (!Array.isArray(rows) || rows.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5">${escapeHtml(emptyText)}</td></tr>`;
        return;
    }
    rows.forEach((course) => {
        const tr = document.createElement("tr");
        tr.innerHTML = buildCourseRowHtml(course);
        tbody.appendChild(tr);
    });
}

async function loadCourses(fieldOfStudy = "", universityId = "") {
    const tbody = document.getElementById("course-table-body");
    if (!tbody) return;

    const params = new URLSearchParams();
    if (fieldOfStudy.trim()) params.append("field_of_study", fieldOfStudy.trim());
    if (universityId.trim()) params.append("university_id", universityId.trim().toUpperCase());

    const url = params.toString() ? `${COURSE_API_BASE}/?${params.toString()}` : `${COURSE_API_BASE}/`;

    try {
        const res = await fetch(url);
        const data = await res.json();
        if (!res.ok) {
            showCourseMessage(data.error || "Failed to load courses.", true);
            return;
        }
        renderCourseRows(tbody, data, "No course records found.");
    } catch (err) {
        showCourseMessage("Network error while fetching courses.", true);
    }
}

async function handleSearchCourseById(e) {
    e.preventDefault();
    const courseId = document.getElementById("search-course-id")?.value.trim() || "";
    const tbody = document.getElementById("course-table-body");
    if (!courseId || !tbody) return;

    try {
        const res = await fetch(`${COURSE_API_BASE}/${encodeURIComponent(courseId)}`);
        const data = await res.json();
        if (!res.ok) {
            tbody.innerHTML = `<tr><td colspan="5">${escapeHtml(data.error || "Course not found.")}</td></tr>`;
            return;
        }
        tbody.innerHTML = `<tr>${buildCourseRowHtml(data)}</tr>`;
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="5">Error looking up course.</td></tr>`;
    }
}

async function startEditCourse(courseId) {
    try {
        const res = await fetch(`${COURSE_API_BASE}/${encodeURIComponent(courseId)}`);
        const data = await res.json();
        if (!res.ok) {
            showCourseMessage(data.error || "Failed to load course for editing.", true);
            return;
        }

        document.getElementById("edit-course-id").value = data.course_id;
        document.getElementById("course-title").value = data.course_title || "";
        document.getElementById("field-of-study").value = data.field_of_study || "";
        const uniSelect = document.getElementById("course-university-id");
        if (uniSelect && data.university_id) uniSelect.value = data.university_id;

        openCourseDrawer(`Edit Course #${data.course_id}`);
    } catch (err) {
        showCourseMessage("Network error while loading course details.", true);
    }
}

function resetCourseForm() {
    document.getElementById("course-form")?.reset();
    const editIdInput = document.getElementById("edit-course-id");
    if (editIdInput) editIdInput.value = "";
}

async function syncLookupRow(courseId, deleted = false) {
    const lookupBody = document.getElementById("course-lookup-table-body");
    if (!lookupBody) return;
    const btn = lookupBody.querySelector(`button[onclick*="(${Number(courseId)})"]`);
    if (!btn) return;

    if (deleted) {
        lookupBody.innerHTML = `<tr><td colspan="5">Course #${escapeHtml(courseId)} was deleted.</td></tr>`;
        return;
    }

    const res = await fetch(`${COURSE_API_BASE}/${encodeURIComponent(courseId)}`);
    if (res.ok) {
        const updated = await res.json();
        lookupBody.innerHTML = `<tr>${buildCourseRowHtml(updated)}</tr>`;
    }
}

async function handleCourseFormSubmit(e) {
    e.preventDefault();
    const courseId = document.getElementById("edit-course-id")?.value.trim() || "";
    const isEdit = Boolean(courseId);

    const payload = {
        course_title: document.getElementById("course-title")?.value.trim() || "",
        field_of_study: document.getElementById("field-of-study")?.value.trim() || "",
        university_id: document.getElementById("course-university-id")?.value.trim().toUpperCase() || ""
    };

    const url = isEdit ? `${COURSE_API_BASE}/${encodeURIComponent(courseId)}` : `${COURSE_API_BASE}/`;
    const method = isEdit ? "PUT" : "POST";

    try {
        const res = await fetch(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) {
            showCourseMessage(data.error || "Failed to save course.", true);
            return;
        }

        showCourseMessage(data.message || "Course saved successfully!", false);
        resetCourseForm();
        closeCourseDrawer();
        await Promise.all([loadCourses(), loadCourseFields()]);
        if (isEdit) await syncLookupRow(courseId, false);
    } catch (err) {
        showCourseMessage("Network error while saving course.", true);
    }
}

async function deleteCourse(courseId) {
    if (!confirm(`Are you sure you want to delete Course ID ${courseId}?`)) return;

    try {
        const res = await fetch(`${COURSE_API_BASE}/${encodeURIComponent(courseId)}`, {
            method: "DELETE"
        });
        const data = await res.json();
        if (!res.ok) {
            showCourseMessage(data.error || "Failed to delete course.", true);
            return;
        }

        showCourseMessage(data.message || "Course deleted.", false);
        await Promise.all([loadCourses(), loadCourseFields()]);
        await syncLookupRow(courseId, true);
    } catch (err) {
        showCourseMessage("Network error while deleting course.", true);
    }
}

function showCourseMessage(msg, isError) {
    const box = document.getElementById("course-status-message");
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