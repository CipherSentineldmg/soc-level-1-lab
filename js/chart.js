export const ThreatChart = (() => {

  let chart = null;

  const CYAN = "#22d3ee";
  const MUTED = "#86a2ba";
  const GRID = "rgba(31, 74, 110, 0.45)";
  const MAX_POINTS = 40;

  function init() {
    const canvas = document.getElementById("threat-chart");
    if (!canvas) return;

    // Chart.js comes from a CDN. If it failed to load (offline, blocked),
    // skip the chart instead of crashing the whole dashboard.
    if (typeof Chart === "undefined") {
      console.warn("Chart.js not loaded: threat chart disabled.");
      const note = document.createElement("p");
      note.className = "empty";
      note.textContent = "Threat chart unavailable (Chart.js failed to load).";
      canvas.replaceWith(note);
      return;
    }

    chart = new Chart(canvas, {
      type: "line",
      data: {
        labels: [],
        datasets: [{
          label: "Threat level",
          data: [],
          borderColor: CYAN,
          borderWidth: 2,
          backgroundColor: "rgba(34, 211, 238, 0.12)",
          fill: true,
          tension: 0.35,
          pointRadius: 0,
          pointHoverRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: "index", intersect: false },
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: GRID }, ticks: { display: false } },
          y: {
            min: 0,
            max: 100,
            grid: { color: GRID },
            ticks: { color: MUTED, stepSize: 25, font: { family: "JetBrains Mono, monospace", size: 10 } }
          }
        }
      }
    });
  }

  function update(value) {
    if (!chart) return;
    chart.data.labels.push(new Date().toISOString().slice(11, 19));
    chart.data.datasets[0].data.push(value);
    if (chart.data.labels.length > MAX_POINTS) {
      chart.data.labels.shift();
      chart.data.datasets[0].data.shift();
    }
    chart.update();
  }

  return { init, update };

})();
