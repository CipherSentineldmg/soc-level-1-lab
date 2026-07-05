export const ThreatChart = (() => {

  let chart = null;

  function init() {

    const canvas =
      document.getElementById("threat-chart");

    if (!canvas) return;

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
