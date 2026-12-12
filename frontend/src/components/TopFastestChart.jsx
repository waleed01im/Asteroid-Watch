import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip } from "chart.js";
import { Bar } from "react-chartjs-2";
import { FiZap } from "react-icons/fi"; 
import "../styles/BarChart.css"; 

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);
ChartJS.defaults.font.family = "'JetBrains Mono', monospace";

const TEXT = "#a5adae";
// const GRID = "rgba(255, 255, 255, 0.08)";
const RED = "#f05d55";

export default function TopFastestChart({ items, title = "Top 5 Fastest Asteroids" }) {
  const top5 = [...items]
    .sort((a, b) => b.velocity_kmh - a.velocity_kmh)
    .slice(0, 5);

  const data = {
    // 👈 Yahan humne poora name use kiya hai (split hata diya)
    labels: top5.map((a) => a.name), 
    datasets: [
      {
        label: "Velocity (km/h)",
        data: top5.map((a) => a.velocity_kmh),
        backgroundColor: RED,
        hoverBackgroundColor: "#ff7b73",
        borderRadius: 6,
        borderSkipped: false,
        barPercentage: 0.6, 
      },
    ],
  };

  const options = {
    indexAxis: "y",
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 900, easing: "easeOutQuart" },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#202426",
        borderColor: "rgba(255, 255, 255, 0.13)",
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
        displayColors: false,
        callbacks: {
          label: (context) => `${Math.round(context.raw).toLocaleString()} km/h`,
        },
      },
    },
    scales: {
      x: {
        ticks: { color: TEXT, precision: 0 },
        grid: { display: false },
        border: { display: false },
      },
      y: {
        ticks: { 
          color: TEXT, 
          font: { size: 10 },
          autoSkip: false,
          callback: function(value) {
            const label = this.getLabelForValue(value);
            return label.length > 8 ? label.substring(0, 8) + "..." : label;
          }
        },
        grid: { display: false },
      },
    },
  };

  return (
    <div className="hud-panel bar-card">
      <div className="bar-header">
        <span className="bar-icon"><FiZap size={14} /></span>
        <div className="bar-title">{title}</div>
      </div>
      <div className="bar-canvas">
        <Bar data={data} options={options} />
      </div>
    </div>
  );
}