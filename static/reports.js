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

function renderShareBar(pct) {
  const safePct = Math.max(0, Math.min(100, Number(pct) || 0));
  return `<span class="bar-track"><span class="bar-fill" style="width:${safePct}%"></span></span>`;
}

async function runActiveReport() {
  const year = document.getElementById("report-year")?.value || String(new Date().getFullYear());
  const month = document.getElementById("report-month")?.value || String(new Date().getMonth() + 1);
  const resultsTitle = document.getElementById("report-results-title");
  const thead = document.getElementById("report-thead");
  const tbody = document.getElementById("report-tbody");

  setReportStatus("");

  try {
    // 1. Course Completion Report
    if (activeReportTab === "completion") {
      if (resultsTitle) resultsTitle.textContent = `Results for ${year}`;
      if (thead) {
        thead.innerHTML = `
          <th>COURSE ID</th>
          <th>COURSE TITLE</th>
          <th class="align-right">COMPLETED</th>
          <th>SHARE</th>
        `;
      }

      const res = await fetch(`${REPORT_ENDPOINTS.reports}/course-completion?year=${encodeURIComponent(year)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load Course Completion Report.");

      const rows = Array.isArray(data) ? data : [];
      const totalCompleted = rows.reduce((sum, r) => sum + Number(r.total_completed || 0), 0);
      const maxCompleted = rows.reduce((max, r) => Math.max(max, Number(r.total_completed || 0)), 0);

      renderSummaryCards([
        { label: "Total Completions", value: totalCompleted },
        { label: "Courses Ranked", value: rows.length },
        { label: "Report Year", value: year }
      ]);

      if (!rows.length) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:24px">No completed enrollments found for ${escapeReportHtml(year)}.</td></tr>`;
        return;
      }

      tbody.innerHTML = rows
        .map((r) => {
          const val = Number(r.total_completed || 0);
          const pct = maxCompleted ? Math.round((val / maxCompleted) * 100) : 0;
          return `
            <tr>
              <td>${escapeReportHtml(r.course_id)}</td>
              <td><strong>${escapeReportHtml(r.course_title)}</strong></td>
              <td class="align-right"><strong>${val}</strong></td>
              <td style="width:28%">${renderShareBar(pct)}</td>
            </tr>
          `;
        })
        .join("");
      return;
    }

    // 2. Course Provider Demographic Report
    if (activeReportTab === "demographic") {
      if (resultsTitle) resultsTitle.textContent = `Results for ${year}`;
      if (thead) {
        thead.innerHTML = `
          <th>REGION</th>
          <th>HOST UNIVERSITIES</th>
          <th class="align-right">UNIVERSITIES</th>
          <th>SHARE</th>
        `;
      }

      const [unisRes, coursesRes] = await Promise.all([
        fetch(`${REPORT_ENDPOINTS.unis}/`),
        fetch(`${REPORT_ENDPOINTS.courses}/`)
      ]);
      const unisData = await unisRes.json();
      const coursesData = await coursesRes.json();
      if (!unisRes.ok) throw new Error(unisData.error || "Failed to load universities.");
      if (!coursesRes.ok) throw new Error(coursesData.error || "Failed to load courses.");

      const unis = Array.isArray(unisData) ? unisData : [];
      const courses = Array.isArray(coursesData) ? coursesData : [];

      const publishedUniIds = new Set(
        courses
          .filter((c) => c.date_published && String(c.date_published).startsWith(`${year}-`))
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
      const maxCount = rows.reduce((max, r) => Math.max(max, r.count), 0);

      renderSummaryCards([
        { label: "Regions Represented", value: rows.length },
        { label: "Publishing Universities", value: totalUnis },
        { label: "Publication Year", value: year }
      ]);

      if (!rows.length) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:24px">No host universities with courses published in ${escapeReportHtml(year)}.</td></tr>`;
        return;
      }

      tbody.innerHTML = rows
        .map((r) => {
          const pct = maxCount ? Math.round((r.count / maxCount) * 100) : 0;
          return `
            <tr>
              <td><strong>${escapeReportHtml(r.region)}</strong></td>
              <td>${escapeReportHtml(r.names.join(", "))}</td>
              <td class="align-right"><strong>${r.count}</strong></td>
              <td style="width:28%">${renderShareBar(pct)}</td>
            </tr>
          `;
        })
        .join("");
      return;
    }

    // 3. University Benchmarking Report
    if (activeReportTab === "benchmark") {
      if (resultsTitle) resultsTitle.textContent = `Results for ${year}`;
      if (thead) {
        thead.innerHTML = `
          <th>UNIVERSITY</th>
          <th class="align-right">OFFERINGS</th>
          <th class="align-right">ENROLLEES</th>
          <th>ENROLLEE BAR</th>
        `;
      }

      const [unisRes, coursesRes, enrollsRes] = await Promise.all([
        fetch(`${REPORT_ENDPOINTS.unis}/`),
        fetch(`${REPORT_ENDPOINTS.courses}/`),
        fetch(`${REPORT_ENDPOINTS.enrolls}/`)
      ]);
      const unisData = await unisRes.json();
      const coursesData = await coursesRes.json();
      const enrollsData = await enrollsRes.json();
      if (!unisRes.ok) throw new Error(unisData.error || "Failed to load universities.");
      if (!coursesRes.ok) throw new Error(coursesData.error || "Failed to load courses.");
      if (!enrollsRes.ok) throw new Error(enrollsData.error || "Failed to load enrollments.");

      const unis = Array.isArray(unisData) ? unisData : [];
      const courses = Array.isArray(coursesData) ? coursesData : [];
      const enrolls = Array.isArray(enrollsData) ? enrollsData : [];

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
          const offerings = offeringsByUni.get(uid) || 0;
          const enrollees = enrolleesByUni.get(uid) || 0;
          return {
            university_id: u.university_id,
            university_name: u.university_name,
            offerings,
            enrollees
          };
        })
        .filter((r) => r.offerings > 0 || r.enrollees > 0)
        .sort((a, b) => b.enrollees - a.enrollees || b.offerings - a.offerings);

      const totalOfferings = rows.reduce((sum, r) => sum + r.offerings, 0);
      const totalEnrollees = rows.reduce((sum, r) => sum + r.enrollees, 0);
      const maxEnrollees = rows.reduce((max, r) => Math.max(max, r.enrollees), 0);

      renderSummaryCards([
        { label: "Universities Compared", value: rows.length },
        { label: "Total Offerings", value: totalOfferings },
        { label: "Total Enrollees", value: totalEnrollees }
      ]);

      if (!rows.length) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:24px">No university activity found for ${escapeReportHtml(year)}.</td></tr>`;
        return;
      }

      tbody.innerHTML = rows
        .map((r) => {
          const pct = maxEnrollees ? Math.round((r.enrollees / maxEnrollees) * 100) : 0;
          return `
            <tr>
              <td><strong>${escapeReportHtml(r.university_name)}</strong></td>
              <td class="align-right"><strong>${r.offerings}</strong></td>
              <td class="align-right"><strong>${r.enrollees}</strong></td>
              <td style="width:28%">${renderShareBar(pct)}</td>
            </tr>
          `;
        })
        .join("");
      return;
    }

    // 4. Topic Trend Report
    if (activeReportTab === "trend") {
      const monthLabel = REPORT_MONTH_NAMES[Number(month)] || month;
      if (resultsTitle) resultsTitle.textContent = `Results for ${monthLabel} ${year}`;
      if (thead) {
        thead.innerHTML = `
          <th>COURSE ID</th>
          <th>COURSE TITLE</th>
          <th class="align-right">ENROLLMENTS</th>
          <th>SHARE</th>
        `;
      }

      const res = await fetch(
        `${REPORT_ENDPOINTS.reports}/topic-trend?month=${encodeURIComponent(month)}&year=${encodeURIComponent(year)}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load Topic Trend Report.");

      const rows = Array.isArray(data) ? data : [];
      const totalEnrollments = rows.reduce((sum, r) => sum + Number(r.enrollment_count || 0), 0);
      const maxEnrollments = rows.reduce((max, r) => Math.max(max, Number(r.enrollment_count || 0)), 0);

      renderSummaryCards([
        { label: "Total Enrollments", value: totalEnrollments },
        { label: "Courses Ranked", value: rows.length },
        { label: "Period", value: `${monthLabel.slice(0, 3)} ${year}` }
      ]);

      if (!rows.length) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:24px">No enrollments found for ${escapeReportHtml(monthLabel)} ${escapeReportHtml(year)}.</td></tr>`;
        return;
      }

      tbody.innerHTML = rows
        .map((r) => {
          const val = Number(r.enrollment_count || 0);
          const pct = maxEnrollments ? Math.round((val / maxEnrollments) * 100) : 0;
          return `
            <tr>
              <td>${escapeReportHtml(r.course_id)}</td>
              <td><strong>${escapeReportHtml(r.course_title)}</strong></td>
              <td class="align-right"><strong>${val}</strong></td>
              <td style="width:28%">${renderShareBar(pct)}</td>
            </tr>
          `;
        })
        .join("");
    }
  } catch (err) {
    setReportStatus(err.message || "Error generating report.", true);
    renderSummaryCards([
      { label: "Summary Metric 1", value: 0 },
      { label: "Summary Metric 2", value: 0 },
      { label: "Summary Metric 3", value: 0 }
    ]);
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:24px">${escapeReportHtml(err.message)}</td></tr>`;
  }
}