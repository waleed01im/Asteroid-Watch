import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from "chart.js";
import { Bar } from "react-chartjs-2";
import "../styles/BarChart.css";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);
ChartJS.defaults.font.family = "'JetBrains Mono', monospace";

const RED = "#f05d55";
const RED_HOVER = "#ff7b73";
const SAFE = "#39c98a";
const SAFE_HOVER = "#4ee5a3";
const TEXT = "#a5adae";

export default function BarChart({ items, title = "Approaches per day", icon: Icon }) {
  const dates = [...new Set(items.map((r) => r.approach_date))].sort();
  const hazardous = dates.map((d) => items.filter((r) => r.approach_date === d && r.is_hazardous).length);
  const safe = dates.map((d) => items.filter((r) => r.approach_date === d && !r.is_hazardous).length);

  const data = {
    labels: dates,
    datasets: [
      {
        label: "Potentially hazardous",
        data: hazardous,
        backgroundColor: RED,
        hoverBackgroundColor: RED_HOVER,
        borderRadius: 6,
        borderSkipped: false,
        barPercentage: 0.8,
        categoryPercentage: 0.8,
      },
      {
        label: "Not hazardous",
        data: safe,
        backgroundColor: SAFE,
        hoverBackgroundColor: SAFE_HOVER,
        borderRadius: 6,
        borderSkipped: false,
        barPercentage: 0.8,
        categoryPercentage: 0.8,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 1500, easing: "easeOutQuart" },
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: {
        display: false,
        position: "top",
        labels: {
          color: TEXT,
          usePointStyle: true,
          pointStyle: "circle",
          boxWidth: 8,
          boxHeight: 8,
          padding: 20,
        },
      },
      tooltip: {
        backgroundColor: "#202426",
        borderColor: "rgba(255, 255, 255, 0.13)",
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
        displayColors: true,
        usePointStyle: true,
        boxWidth: 6,
        boxHeight: 6,
        boxPadding: 4,
      },
    },
    scales: {
      x: {
        stacked: true,
        ticks: {
          color: TEXT,
          maxRotation: 0,
          minRotation: 0,
          font: { size: 9 },
          autoSkip: true,
          maxTicksLimit: 10,
          callback(value) {
            // "2026-11-14" -> "11/14"
            const label = this.getLabelForValue(value);
            return label ? label.slice(5).replace("-", "/") : "";
          },
        },
        grid: { display: false },
      },
      y: {
        stacked: true,
        beginAtZero: true,
        ticks: { display: false, color: TEXT, precision: 0 },
        grid: { display: false },
        border: { display: false },
      },
    },
  };

  return (
    <div className="hud-panel bar-card">
      <div className="bar-header">
        {Icon && <span className="bar-icon"><Icon size={14} /></span>}
        <div className="bar-title">{title}</div>
      </div>
      <div className="bar-canvas">
        <Bar data={data} options={options} />
      </div>
    </div>
  );
}