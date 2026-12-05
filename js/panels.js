/*
 * Dashboard panels drawn with plain SVG/DOM (no external library, so they
 * keep working when the Chart.js CDN is unavailable). Every value shown comes
 * from the engine or the API; nothing is invented here.
 */

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs = {}, text) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  if (text !== undefined) node.textContent = text;
  return node;
}

function htmlEl(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export const Panels = (() => {

  // Techniques that have both a detection rule mapping and a playbook in the backend.
  const TECHNIQUES = [
    { id: "T1110", name: "Brute Force", tactic: "Credential Access" },
    { id: "T1110.001", name: "Password Guessing", tactic: "Credential Access" },
    { id: "T1078", name: "Valid Accounts", tactic: "Initial Access / Persistence" },
    { id: "T1059", name: "Command and Scripting Interpreter", tactic: "Execution" },
    { id: "T1190", name: "Exploit Public-Facing Application", tactic: "Initial Access" }
  ];

  const GAUGE_RADIUS = 80;
  const GAUGE_LENGTH = Math.PI * GAUGE_RADIUS;
  const DONUT_RADIUS = 54;
  const DONUT_CIRC = 2 * Math.PI * DONUT_RADIUS;

  const sourceCounts = new Map();
  let gaugeValueEl = null;
  let donutSegs = null;
  let donutTotalEl = null;

  /* ---------- clock ---------- */
  function startClock() {
    const clock = document.getElementById("clock");
    if (!clock) return;
    const tick = () => {
      clock.textContent = new Date().toISOString().slice(11, 19) + " UTC";
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- gauge ---------- */
  function buildGauge() {
    const svg = document.getElementById("gauge");
    if (!svg) return;
    svg.replaceChildren();

    const arc = `M ${100 - GAUGE_RADIUS} 100 A ${GAUGE_RADIUS} ${GAUGE_RADIUS} 0 0 1 ${100 + GAUGE_RADIUS} 100`;
    svg.appendChild(svgEl("path", { d: arc, class: "g-track" }));
    gaugeValueEl = svgEl("path", {
      d: arc,
      class: "g-val",
      "stroke-dasharray": `0 ${GAUGE_LENGTH}`
    });
    svg.appendChild(gaugeValueEl);

    [0, 25, 50, 75, 100].forEach(p => {
      const a = Math.PI - (p / 100) * Math.PI;
      const x1 = 100 + 90 * Math.cos(a);
      const y1 = 100 - 90 * Math.sin(a);
      const x2 = 100 + 96 * Math.cos(a);
      const y2 = 100 - 96 * Math.sin(a);
      svg.appendChild(svgEl("line", { x1, y1, x2, y2, class: "g-tick" }));
    });
    svg.appendChild(svgEl("text", { x: 20, y: 114, class: "g-label", "text-anchor": "middle" }, "0"));
    svg.appendChild(svgEl("text", { x: 180, y: 114, class: "g-label", "text-anchor": "middle" }, "100"));
  }

  function renderGauge(value) {
    const v = Math.max(0, Math.min(100, Number(value) || 0));
    if (gaugeValueEl) {
      gaugeValueEl.setAttribute("stroke-dasharray", `${(GAUGE_LENGTH * v) / 100} ${GAUGE_LENGTH}`);
      gaugeValueEl.style.stroke =
        v >= 70 ? "var(--red)" : v >= 40 ? "var(--amber)" : "var(--cyan)";
    }
    const panel = document.querySelector(".p-gauge");
    if (panel) panel.dataset.level = v >= 70 ? "critical" : v >= 40 ? "elevated" : "normal";
    const svg = document.getElementById("gauge");
    if (svg) svg.setAttribute("aria-label", `Threat level ${Math.round(v)} percent`);
  }

  /* ---------- donut ---------- */
  function buildDonut() {
    const svg = document.getElementById("donut");
    if (!svg) return;
    svg.replaceChildren();
    svg.appendChild(svgEl("circle", { cx: 70, cy: 70, r: DONUT_RADIUS, class: "d-track" }));
    donutSegs = {};
    ["info", "warning", "critical"].forEach(kind => {
      const seg = svgEl("circle", {
        cx: 70, cy: 70, r: DONUT_RADIUS,
        class: `d-seg ${kind}`,
        transform: "rotate(-90 70 70)",
        "stroke-dasharray": `0 ${DONUT_CIRC}`,
        "stroke-dashoffset": 0
      });
      svg.appendChild(seg);
      donutSegs[kind] = seg;
    });
    donutTotalEl = svgEl("text", { x: 70, y: 76, class: "d-total" }, "0");
    svg.appendChild(donutTotalEl);
    svg.appendChild(svgEl("text", { x: 70, y: 90, class: "d-cap" }, "EVENTS"));
  }

  function renderDonut(metrics) {
    if (!donutSegs) return;
    const total = metrics.totalEvents || 0;
    const parts = [
      ["info", metrics.infoCount || 0],
      ["warning", metrics.warningCount || 0],
      ["critical", metrics.criticalCount || 0]
    ];
    let offset = 0;
    parts.forEach(([kind, count]) => {
      const len = total ? (count / total) * DONUT_CIRC : 0;
      donutSegs[kind].setAttribute("stroke-dasharray", `${len} ${DONUT_CIRC - len}`);
      donutSegs[kind].setAttribute("stroke-dashoffset", -offset);
      offset += len;
    });
    if (donutTotalEl) donutTotalEl.textContent = String(total);
    const svg = document.getElementById("donut");
    if (svg) {
      svg.setAttribute(
        "aria-label",
        `Events by severity: ${parts.map(([k, c]) => `${c} ${k}`).join(", ")}`
      );
    }
  }

  /* ---------- top log sources ---------- */
  function record(event) {
    if (!event || !event.source) return;
    sourceCounts.set(event.source, (sourceCounts.get(event.source) || 0) + 1);
  }

  function renderSources() {
    const list = document.getElementById("sources");
    if (!list) return;
    list.replaceChildren();
    const rows = [...sourceCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
    if (rows.length === 0) {
      list.appendChild(htmlEl("li", "empty", "Waiting for events..."));
      return;
    }
    const max = rows[0][1];
    rows.forEach(([name, count]) => {
      const li = htmlEl("li", "bar-row");
      li.appendChild(htmlEl("span", "name", name));
      const track = htmlEl("span", "bar-track");
      const fill = htmlEl("span", "bar-fill");
      fill.style.width = `${(count / max) * 100}%`;
      track.appendChild(fill);
      li.appendChild(track);
      li.appendChild(htmlEl("span", "val", String(count)));
      list.appendChild(li);
    });
  }

  /* ---------- MITRE coverage ---------- */
  function renderCoverage(alerts, onOpen) {
    const box = document.getElementById("coverage");
    if (!box) return;
    const counts = new Map();
    (alerts || []).forEach(a => {
      if (a.mitre_technique_id) {
        counts.set(a.mitre_technique_id, (counts.get(a.mitre_technique_id) || 0) + 1);
      }
    });
    box.replaceChildren();
    TECHNIQUES.forEach(t => {
      const count = counts.get(t.id) || 0;
      const heat = count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : 3;
      const tile = htmlEl("button", "tile");
      tile.type = "button";
      tile.dataset.heat = String(heat);
      tile.setAttribute("aria-label", `${t.id} ${t.name}, ${count} alerts. Open playbook.`);
      tile.appendChild(htmlEl("span", "tid", t.id));
      tile.appendChild(htmlEl("span", "tname", t.name));
      tile.appendChild(htmlEl("span", "ttactic", t.tactic));
      const c = htmlEl("span", "tcount");
      c.appendChild(htmlEl("span", "", "alerts"));
      c.appendChild(htmlEl("b", "", String(count)));
      tile.appendChild(c);
      if (onOpen) tile.addEventListener("click", () => onOpen(t.id, tile));
      box.appendChild(tile);
    });
  }

  function init() {
    buildGauge();
    buildDonut();
    renderGauge(0);
    renderDonut({ totalEvents: 0 });
    renderSources();
    renderCoverage([], null);
    startClock();
  }

  return { init, record, renderGauge, renderDonut, renderSources, renderCoverage };

})();
