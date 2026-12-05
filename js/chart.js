export const ThreatChart = (() => {

  let chart = null;

  function init() {

    const canvas =
      document.getElementById("threat-chart");

    if (!canvas) return;

    // Chart.js comes from a CDN. If it failed to load (offline, blocked),
    // skip the chart instead of crashing the whole dashboard.
    if (typeof Chart === "undefined") {
      console.warn("Chart.js not loaded: threat chart disabled.");
      const note = document.createElement("p");
      note.textContent = "Threat chart unavailable (Chart.js failed to load).";
      note.style.cssText = "color:#64748b;font-size:.85rem;";
      canvas.replaceWith(note);
      return;
    }

    chart = new Chart(canvas, {

      type: "line",

      data: {

        labels: [],

        datasets: [

          {

            label: "Threat Level",

            data: [],

            borderColor: "#ff3b3b",

            backgroundColor: "rgba(255,59,59,0.2)",

            fill: true,

            tension: 0.35

          }

        ]

      },

      options: {

        responsive: true,

        animation: false,

        plugins: {

          legend: {

            labels: {

              color: "#ffffff"

            }

          }

        },

        scales: {

          x: {

            ticks: {

              color: "#aaaaaa"

            }

          },

          y: {

            min: 0,

            max: 100,

            ticks: {

              color: "#aaaaaa"

            }

          }

        }

      }

    });

  }

  function update(value) {

    if (!chart) return;

    chart.data.labels.push("");

    chart.data.datasets[0].data.push(value);

    if (chart.data.labels.length > 25) {

      chart.data.labels.shift();

      chart.data.datasets[0].data.shift();

    }

    chart.update();

  }

  return {

    init,

    update

  };

})();
