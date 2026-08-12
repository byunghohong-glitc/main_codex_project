const filters = ["All", "P0", "P1", "P2", "Camera", "Battery", "Connectivity", "Foldable UX", "UI", "Performance"];
let triagedIssues = [];
let activeFilter = "All";

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[char]));

function renderFilters() {
  document.getElementById("filter-bar").innerHTML = filters.map((filter) => `<button class="filter-button${filter === activeFilter ? " is-active" : ""}" data-filter="${escapeHtml(filter)}">${escapeHtml(filter)}</button>`).join("");
  document.querySelectorAll(".filter-button").forEach((button) => button.addEventListener("click", () => { activeFilter = button.dataset.filter; renderFilters(); renderBoard(); }));
}

function renderSummary() {
  ["P0", "P1", "P2"].forEach((priority) => { document.getElementById(`summary-${priority.toLowerCase()}`).textContent = triagedIssues.filter(({ result }) => result.priority === priority).length; });
  document.getElementById("summary-review").textContent = triagedIssues.filter(({ result }) => result.ownerReview).length;
}

function renderBoard() {
  const visible = triagedIssues.filter(({ issue, result }) => activeFilter === "All" || result.priority === activeFilter || issue.area === activeFilter);
  document.getElementById("issue-board").innerHTML = visible.length ? visible.map(({ issue, result }) => `
    <article class="card ${result.priority === "P0" ? "card-p0" : ""}">
      <div class="card-heading"><span class="priority priority-${result.priority.toLowerCase()}">${escapeHtml(result.priority)}</span><span class="issue-id">${escapeHtml(issue.id)}</span></div>
      <h2>${escapeHtml(issue.title)}</h2><p class="card-meta">${escapeHtml(issue.device)} · ${escapeHtml(issue.area)}</p>
      <dl class="facts"><div><dt>Severity</dt><dd>${escapeHtml(issue.severity)}</dd></div><div><dt>Repro rate</dt><dd>${escapeHtml(issue.reproRate)}%</dd></div><div><dt>Impact</dt><dd>${escapeHtml(issue.impactScope)}</dd></div></dl>
      <div class="card-footer"><span>Owner: <strong>${escapeHtml(result.owner)}</strong></span><span class="review ${result.ownerReview ? "needs-review" : ""}">${result.ownerReview ? "Owner review" : "No review"}</span></div>
      <p class="tests"><span>Required tests</span>${result.requiredTests.map(escapeHtml).join(" · ")}</p>
    </article>`).join("") : '<p class="placeholder">No issues match this filter.</p>';
}

async function loadIssues() {
  const res = await fetch("/api/issues");
  if (!res.ok) throw new Error("failed to fetch issues: " + res.status);
  const issues = await res.json();
  triagedIssues = await Promise.all(issues.map(async (issue) => {
    const triage = await fetch("/api/triage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(issue) });
    if (!triage.ok) throw new Error("failed to triage issue: " + triage.status);
    return { issue, result: await triage.json() };
  }));
  renderFilters(); renderSummary(); renderBoard();
}

loadIssues().catch((err) => { console.error(err); const panel = document.getElementById("error-panel"); if (panel) panel.textContent = "Unable to load issues. Check that the server is running."; });
