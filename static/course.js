const COURSE_API_BASE = "/api/courses";
const COURSE_UNI_API = "/api/universities";

document.addEventListener("DOMContentLoaded", () => {
    loadCourseFields();
    loadUniversityOptions();
    loadCourses();

    // Open Add Course drawer
    const openAddBtn = document.getElementById("open-add-course-btn");
    if (openAddBtn) {
        openAddBtn.addEventListener("click", () => {
            resetCourseForm();
            openCourseDrawer("Add Course");
        });
    }

    // Close drawer via Close button, backdrop, or Escape key
    const closeDrawerBtn = document.getElementById("close-course-drawer-btn");
    const backdrop = document.getElementById("course-drawer-backdrop");
    if (closeDrawerBtn) {
        closeDrawerBtn.addEventListener("click", closeCourseDrawer);
    }
    if (backdrop) {
        backdrop.addEventListener("click", closeCourseDrawer);
    }
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            const drawer = document.getElementById("course-drawer");
            if (drawer && !drawer.classList.contains("hidden")) {
                closeCourseDrawer();
            }
        }
    });

    // Form submit for Add / Update Course
    const courseForm = document.getElementById("course-form");
    if (courseForm) {
        courseForm.addEventListener("submit", handleCourseFormSubmit);
    }

    // Cancel Edit button
    const cancelEditBtn = document.getElementById("cancel-course-edit-btn");
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener("click", () => {
            resetCourseForm();
            closeCourseDrawer();
        });
    }

    // Filter Courses by Field of Study (and optional University ID)
    const filterForm = document.getElementById("course-filter-form");
    if (filterForm) {
        filterForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const fieldOfStudy = document.getElementById("filter-field-of-study")?.value || "";
            const universityId = document.getElementById("filter-university-id")?.value || "";
            loadCourses(fieldOfStudy, universityId);
        });
    }

    // Reset Filter button
    const resetFilterBtn = document.getElementById("reset-course-filter-btn");
    if (resetFilterBtn) {
        resetFilterBtn.addEventListener("click", () => {
            const fieldSelect = document.getElementById("filter-field-of-study");
            const uniSelect = document.getElementById("filter-university-id");
            if (fieldSelect) fieldSelect.value = "";
            if (uniSelect) uniSelect.value = "";
            loadCourses();
        });
    }

    // View Specific Course by ID
    const searchForm = document.getElementById("course-search-form");
    if (searchForm) {
        searchForm.addEventListener("submit", handleSearchCourseById);
    }
});

function openCourseDrawer(title = "Add / Edit Course") {
    const drawer = document.getElementById("course-drawer");
    const backdrop = document.getElementById("course-drawer-backdrop");
    const titleEl = document.getElementById("course-drawer-title");
    if (titleEl) titleEl.textContent = title;
    if (backdrop) backdrop.classList.remove("hidden");
    if (drawer) drawer.classList.remove("hidden");

    const titleInput = document.getElementById("course-title");
    if (titleInput) titleInput.focus();
}

function closeCourseDrawer() {
    const drawer = document.getElementById("course-drawer");
    const backdrop = document.getElementById("course-drawer-backdrop");
    if (drawer) drawer.classList.add("hidden");
    if (backdrop) backdrop.classList.add("hidden");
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

// 1. FETCH & POPULATE FIELD OF STUDY FILTER DROPDOWN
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
        const currentValue = fieldSelect.value;
        fieldSelect.innerHTML = `<option value="">All Fields of Study</option>`;

        fields.forEach((field) => {
            const value = typeof field === "string" ? field : field.field_of_study;
            if (!value) return;
            const option = document.createElement("option");
            option.value = value;
            option.textContent = value;
            fieldSelect.appendChild(option);
        });

        fieldSelect.value = currentValue;
    } catch (err) {
        showCourseMessage("Network error while loading fields of study.", true);
    }
}

// 2. FETCH & POPULATE UNIVERSITY DROPDOWN(S)
async function loadUniversityOptions() {
    const formUniSelect = document.getElementById("course-university-id");
    const filterUniSelect = document.getElementById("filter-university-id");
    if (!formUniSelect && !filterUniSelect) return;

    try {
        const res = await fetch(`${COURSE_UNI_API}/`);
        const data = await res.json();

        if (!res.ok || !Array.isArray(data)) return;

        if (formUniSelect) {
            const currentFormVal = formUniSelect.value;
            formUniSelect.innerHTML = `<option value="">Select University</option>`;
            data.forEach((uni) => {
                const option = document.createElement("option");
                option.value = uni.university_id;
                option.textContent = `${uni.university_id} — ${uni.university_name}`;
                formUniSelect.appendChild(option);
            });
            formUniSelect.value = currentFormVal;
        }

        if (filterUniSelect) {
            const currentFilterVal = filterUniSelect.value;
            filterUniSelect.innerHTML = `<option value="">All Universities</option>`;
            data.forEach((uni) => {
                const option = document.createElement("option");
                option.value = uni.university_id;
                option.textContent = `${uni.university_id} — ${uni.university_name}`;
                filterUniSelect.appendChild(option);
            });
            filterUniSelect.value = currentFilterVal;
        }
    } catch (err) {
        // Non-blocking if university dropdown isn't rendered yet
    }
}

// 3. FETCH & RENDER ALL COURSES (Optional field_of_study & university_id filters)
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

        tbody.innerHTML = "";
        if (!Array.isArray(data) || data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5">No course records found.</td></tr>`;
            return;
        }

        data.forEach((course) => {
            const tr = document.createElement("tr");
            tr.innerHTML = buildCourseRowHtml(course);
            tbody.appendChild(tr);
        });
    } catch (err) {
        showCourseMessage("Network error while fetching courses.", true);
    }
}

// 4. VIEW SPECIFIC COURSE BY ID IN LOOKUP TABLE
async function handleSearchCourseById(e) {
    e.preventDefault();
    const idInput = document.getElementById("search-course-id");
    const tbody = document.getElementById("course-table-body");
    const courseId = idInput ? idInput.value.trim() : "";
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

// 5. LOAD COURSE INTO DRAWER FORM FOR EDITING
async function startEditCourse(courseId) {
    try {
        const res = await fetch(`${COURSE_API_BASE}/${encodeURIComponent(courseId)}`);
        const data = await res.json();

        if (!res.ok) {
            showCourseMessage(data.error || "Failed to load course for editing.", true);
            return;
        }

        const editIdInput = document.getElementById("edit-course-id");
        if (editIdInput) editIdInput.value = data.course_id;

        const titleInput = document.getElementById("course-title");
        if (titleInput) titleInput.value = data.course_title || "";

        const fieldInput = document.getElementById("field-of-study");
        if (fieldInput) fieldInput.value = data.field_of_study || "";

        const uniSelect = document.getElementById("course-university-id");
        if (uniSelect && data.university_id) {
            uniSelect.value = data.university_id;
        }

        openCourseDrawer(`Edit Course #${data.course_id}`);
    } catch (err) {
        showCourseMessage("Network error while loading course details.", true);
    }
}

// Reset form back to Add Course mode
function resetCourseForm() {
    const form = document.getElementById("course-form");
    if (form) form.reset();

    const editIdInput = document.getElementById("edit-course-id");
    if (editIdInput) editIdInput.value = "";
}

// 6. ADD OR UPDATE COURSE
async function handleCourseFormSubmit(e) {
    e.preventDefault();
    const editIdInput = document.getElementById("edit-course-id");
    const courseId = editIdInput ? editIdInput.value.trim() : "";
    const isEdit = Boolean(courseId);

    const courseTitle = document.getElementById("course-title")?.value.trim() || "";
    const fieldOfStudy = document.getElementById("field-of-study")?.value.trim() || "";
    const universityId = document.getElementById("course-university-id")?.value.trim().toUpperCase() || "";

    const url = isEdit
        ? `${COURSE_API_BASE}/${encodeURIComponent(courseId)}`
        : `${COURSE_API_BASE}/`;
    const method = isEdit ? "PUT" : "POST";

    const payload = {
        course_title: courseTitle,
        field_of_study: fieldOfStudy,
        university_id: universityId
    };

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

        // Keep lookup table in sync if this course is currently shown there
        const lookupBody = document.getElementById("course-lookup-table-body");
        if (isEdit && lookupBody && lookupBody.querySelector(`button[onclick="startEditCourse(${Number(courseId)})"]`)) {
            const refreshRes = await fetch(`${COURSE_API_BASE}/${encodeURIComponent(courseId)}`);
            if (refreshRes.ok) {
                const updatedCourse = await refreshRes.json();
                lookupBody.innerHTML = `<tr>${buildCourseRowHtml(updatedCourse)}</tr>`;
            }
        }
    } catch (err) {
        showCourseMessage("Network error while saving course.", true);
    }
}

// 7. DELETE COURSE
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

        const lookupBody = document.getElementById("course-lookup-table-body");
        if (lookupBody && lookupBody.querySelector(`button[onclick="deleteCourse(${Number(courseId)})"]`)) {
            lookupBody.innerHTML = `<tr><td colspan="5">Course #${escapeHtml(courseId)} was deleted.</td></tr>`;
        }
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