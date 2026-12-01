const REPORT_ENDPOINTS = {
  reports: "/api/reports",
  unis: "/api/universities",
  courses: "/api/courses",
  enrolls: "/api/enrollments"
};

const REPORT_MONTH_NAMES = [
  "", "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

let activeReportTab = "completion";

document.addEventListener("DOMContentLoaded", () => {
  initReportControls();
  runActiveReport();
});

function initReportControls() {
  const yearSelect = document.getElementById("report-year");
  const monthSelect = document.getElementById("report-month");
  const now = new Date();
  const currentYear = now.getFullYear();

  if (yearSelect) {
    yearSelect.innerHTML = "";
    for (let y = currentYear + 1; y >= 2020; y--) {
      const opt = document.createElement("option");
      opt.value = String(y);
      opt.textContent = String(y);
      if (y === currentYear) opt.selected = true;
      yearSelect.appendChild(opt);
    }
  }

  if (monthSelect) {
    monthSelect.value = String(now.getMonth() + 1);
  }

  document.querySelectorAll("[data-report-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeReportTab = btn.dataset.reportTab;
      syncReportTabUI();
      runActiveReport();
    });
  });

  const form = document.getElementById("report-generator-form");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      runActiveReport();
    });
  }

  syncReportTabUI();
}

function syncReportTabUI() {
  document.querySelectorAll("[data-report-tab]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.reportTab === activeReportTab);
  });

  const monthGroup = document.getElementById("report-month-group");
  if (monthGroup) {
    monthGroup.classList.toggle("hidden", activeReportTab !== "trend");
  }

  const headingEl = document.getElementById("report-heading");
  const titles = {
    completion: "Course Completion Report",
    demographic: "Course Provider Demographic Report",
    benchmark: "University Benchmarking Report",
    trend: "Topic Trend Report"
  };
  if (headingEl) {
    headingEl.textContent = titles[activeReportTab] || "Reports";
  }
}

function setReportStatus(msg, isError = false) {
  const box = document.getElementById("report-status-message");
  if (!box) return;
  box.textContent = msg || "";
  box.style.color = isError ? "#B42318" : "#15803D";
}

function escapeReportHtml(val) {
  const div = document.createElement("div");
  div.textContent = val == null ? "" : String(val);
  return div.innerHTML;
}

function renderSummaryCards(cards) {
  const container = document.getElementById("report-summary-cards");
  if (!container) return;
  container.innerHTML = cards
    .map(
      (c) => `
      <div class="card card-pad">
        <p class="summary-label">${escapeReportHtml(c.label)}</p>
        <p class="summary-value">${escapeReportHtml(c.value)}</p>
      </div>
    `
    )
    .join("");
}

function setTableHeaders(headers) {
  const thead = document.getElementById("report-thead");
  if (!thead) return;
  thead.innerHTML = headers
    .map((h) => `<th${h.right ? ' class="align-right"' : ""}>${escapeReportHtml(h.label)}</th>`)
    .join("");
}

function renderEmptyTable(message, colCount = 3) {
  const tbody = document.getElementById("report-tbody");
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="${colCount}" style="text-align:center;padding:24px">${escapeReportHtml(message)}</td></tr>`;
}

function renderRows(rows, getCells) {
  const tbody = document.getElementById("report-tbody");
  if (!tbody) return;
  tbody.innerHTML = rows
    .map((r) => {
      const cellsHtml = getCells(r)
        .map((c) => `<td${c.right ? ' class="align-right"' : ""}>${c.html}</td>`)
        .join("");
      return `<tr>${cellsHtml}</tr>`;
    })
    .join("");
}

async function fetchJson(url, fallbackMsg) {
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || fallbackMsg);
  return Array.isArray(data) ? data : [];
}

async function renderCompletionReport(year) {
  setTableHeaders([
    { label: "COURSE ID" },
    { label: "COURSE TITLE" },
    { label: "COMPLETED", right: true }
  ]);

  const rows = await fetchJson(
    `${REPORT_ENDPOINTS.reports}/course-completion?year=${encodeURIComponent(year)}`,
    "Failed to load Course Completion Report."
  );

  const totalCompleted = rows.reduce((sum, r) => sum + Number(r.total_completed || 0), 0);

  renderSummaryCards([
    { label: "Total Completions", value: totalCompleted },
    { label: "Courses Ranked", value: rows.length },
    { label: "Report Year", value: year }
  ]);

  if (!rows.length) {
    renderEmptyTable(`No completed enrollments found for ${year}.`, 3);
    return;
  }

  renderRows(rows, (r) => [
    { html: escapeReportHtml(r.course_id) },
    { html: `<strong>${escapeReportHtml(r.course_title)}</strong>` },
    { html: `<strong>${Number(r.total_completed || 0)}</strong>`, right: true }
  ]);
}

async function renderDemographicReport(year) {
  setTableHeaders([
    { label: "REGION" },
    { label: "HOST UNIVERSITIES" },
    { label: "UNIVERSITIES", right: true }
  ]);

  const [unis, courses] = await Promise.all([
    fetchJson(`${REPORT_ENDPOINTS.unis}/`, "Failed to load universities."),
    fetchJson(`${REPORT_ENDPOINTS.courses}/`, "Failed to load courses.")
  ]);

  const selectedYear = Number(year);

  const publishedUniIds = new Set(
    courses
      .filter((c) => {
        if (!c.date_published) return false;
        const pubYear = Number(String(c.date_published).slice(0, 4));
        return !Number.isNaN(pubYear) && pubYear <= selectedYear;
      })
      .map((c) => String(c.university_id).toUpperCase())
  );

  const regionMap = new Map();
  unis.forEach((u) => {
    const uid = String(u.university_id || "").toUpperCase();
    if (!publishedUniIds.has(uid)) return;
    const reg = u.region || "Unspecified";
    if (!regionMap.has(reg)) regionMap.set(reg, []);
    regionMap.get(reg).push(u.university_name);
  });

  const rows = Array.from(regionMap.entries())
    .map(([region, names]) => ({ region, names, count: names.length }))
    .sort((a, b) => b.count - a.count || a.region.localeCompare(b.region));

  const totalUnis = rows.reduce((sum, r) => sum + r.count, 0);

  renderSummaryCards([
    { label: "Regions Represented", value: rows.length },
    { label: "Publishing Universities", value: totalUnis },
    { label: "Through Year", value: selectedYear }
  ]);

  if (!rows.length) {
    renderEmptyTable(`No host universities with courses published through ${year}.`, 3);
    return;
  }

  renderRows(rows, (r) => [
    { html: `<strong>${escapeReportHtml(r.region)}</strong>` },
    { html: escapeReportHtml(r.names.join(", ")) },
    { html: `<strong>${r.count}</strong>`, right: true }
  ]);
}

async function renderBenchmarkReport(year) {
  setTableHeaders([
    { label: "UNIVERSITY" },
    { label: "OFFERINGS", right: true },
    { label: "ENROLLEES", right: true }
  ]);

  const [unis, courses, enrolls] = await Promise.all([
    fetchJson(`${REPORT_ENDPOINTS.unis}/`, "Failed to load universities."),
    fetchJson(`${REPORT_ENDPOINTS.courses}/`, "Failed to load courses."),
    fetchJson(`${REPORT_ENDPOINTS.enrolls}/`, "Failed to load enrollments.")
  ]);

  const courseToUni = new Map(
    courses.map((c) => [String(c.course_id), String(c.university_id).toUpperCase()])
  );

  const offeringsByUni = new Map();
  courses
    .filter((c) => c.date_published && String(c.date_published).startsWith(`${year}-`))
    .forEach((c) => {
      const uid = String(c.university_id).toUpperCase();
      offeringsByUni.set(uid, (offeringsByUni.get(uid) || 0) + 1);
    });

  const enrolleesByUni = new Map();
  enrolls
    .filter((e) => e.date_enrolled && String(e.date_enrolled).startsWith(`${year}-`))
    .forEach((e) => {
      const uid = courseToUni.get(String(e.course_id));
      if (!uid) return;
      enrolleesByUni.set(uid, (enrolleesByUni.get(uid) || 0) + 1);
    });

  const rows = unis
    .map((u) => {
      const uid = String(u.university_id).toUpperCase();
      return {
        university_name: u.university_name,
        offerings: offeringsByUni.get(uid) || 0,
        enrollees: enrolleesByUni.get(uid) || 0
      };
    })
    .filter((r) => r.offerings > 0 || r.enrollees > 0)
    .sort((a, b) => b.enrollees - a.enrollees || b.offerings - a.offerings);

  const totalOfferings = rows.reduce((sum, r) => sum + r.offerings, 0);
  const totalEnrollees = rows.reduce((sum, r) => sum + r.enrollees, 0);

  renderSummaryCards([
    { label: "Universities Compared", value: rows.length },
    { label: "Total Offerings", value: totalOfferings },
    { label: "Total Enrollees", value: totalEnrollees }
  ]);

  if (!rows.length) {
    renderEmptyTable(`No university activity found for ${year}.`, 3);
    return;
  }

  renderRows(rows, (r) => [
    { html: `<strong>${escapeReportHtml(r.university_name)}</strong>` },
    { html: `<strong>${r.offerings}</strong>`, right: true },
    { html: `<strong>${r.enrollees}</strong>`, right: true }
  ]);
}

async function renderTrendReport(month, year) {
  const monthLabel = REPORT_MONTH_NAMES[Number(month)] || month;
  setTableHeaders([
    { label: "COURSE ID" },
    { label: "COURSE TITLE" },
    { label: "ENROLLMENTS", right: true }
  ]);

  const rows = await fetchJson(
    `${REPORT_ENDPOINTS.reports}/topic-trend?month=${encodeURIComponent(month)}&year=${encodeURIComponent(year)}`,
    "Failed to load Topic Trend Report."
  );

  const totalEnrollments = rows.reduce((sum, r) => sum + Number(r.enrollment_count || 0), 0);

  renderSummaryCards([
    { label: "Total Enrollments", value: totalEnrollments },
    { label: "Courses Ranked", value: rows.length },
    { label: "Period", value: `${monthLabel.slice(0, 3)} ${year}` }
  ]);

  if (!rows.length) {
    renderEmptyTable(`No enrollments found for ${monthLabel} ${year}.`, 3);
    return;
  }

  renderRows(rows, (r) => [
    { html: escapeReportHtml(r.course_id) },
    { html: `<strong>${escapeReportHtml(r.course_title)}</strong>` },
    { html: `<strong>${Number(r.enrollment_count || 0)}</strong>`, right: true }
  ]);
}

async function runActiveReport() {
  const year = document.getElementById("report-year")?.value || String(new Date().getFullYear());
  const month = document.getElementById("report-month")?.value || String(new Date().getMonth() + 1);
  const resultsTitle = document.getElementById("report-results-title");

  setReportStatus("");

  if (resultsTitle) {
    const monthLabel = REPORT_MONTH_NAMES[Number(month)] || month;
    resultsTitle.textContent =
      activeReportTab === "trend" ? `Results for ${monthLabel} ${year}` : `Results for ${year}`;
  }

  try {
    if (activeReportTab === "completion") {
      await renderCompletionReport(year);
    } else if (activeReportTab === "demographic") {
      await renderDemographicReport(year);
    } else if (activeReportTab === "benchmark") {
      await renderBenchmarkReport(year);
    } else if (activeReportTab === "trend") {
      await renderTrendReport(month, year);
    }
  } catch (err) {
    setReportStatus(err.message || "Error generating report.", true);
    renderSummaryCards([
      { label: "Summary Metric 1", value: 0 },
      { label: "Summary Metric 2", value: 0 },
      { label: "Summary Metric 3", value: 0 }
    ]);
    renderEmptyTable(err.message, 3);
  }
}