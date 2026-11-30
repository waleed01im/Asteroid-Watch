import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import "../styles/WeekChart.css";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);
ChartJS.defaults.font.family = "'JetBrains Mono', monospace";

const RED = "#f05d55";
const RED_HOVER = "#df3f36";
const SAFE = "#39c98a";
const SAFE_HOVER = "#26b476";
const TEXT = "#a5adae";
const GRID = "rgba(255, 255, 255, 0.08)";

export default function WeekChart({ items }) {
  const dates = [...new Set(items.map((r) => r.approach_date))].sort();
  const hazardous = dates.map(
    (d) => items.filter((r) => r.approach_date === d && r.is_hazardous).length
  );
  const safe = dates.map(
    (d) => items.filter((r) => r.approach_date === d && !r.is_hazardous).length
  );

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
        barPercentage: 0.6,
        categoryPercentage: 0.7,
      },
      {
        label: "Not hazardous",
        data: safe,
        backgroundColor: SAFE,
        hoverBackgroundColor: SAFE_HOVER,
        borderRadius: 6,
        borderSkipped: false,
        barPercentage: 0.6,
        categoryPercentage: 0.7,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 900, easing: "easeOutQuart" },
    interaction: { mode: "index", intersect: false },
    plugins: {
            legend: {
        labels: {
          color: TEXT,
          usePointStyle: true,
          pointStyle: "circle",
          boxWidth: 7,
          boxHeight: 7,
        },
      },
      tooltip: {
        backgroundColor: "#202426",
        borderColor: "rgba(255, 255, 255, 0.13)",
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
        displayColors: false,
        usePointStyle: true,
        boxWidth: 6,
        boxHeight: 6,
        titleFont: {size : 11},
        bodyFont: { size: 10 },
      },
    },
    scales: {
      x: { stacked: true, ticks: { color: TEXT }, grid: { display: false } },
      y: {
        stacked: true,
        ticks: { color: TEXT, precision: 0 },
        grid: { color: GRID },
        border: { display: false },
      },
    },
  };

  return (
    <div className="hud-panel week-chart">
      <div className="week-chart-title">Approaches per day</div>
      <div className="week-chart-canvas">
        <Bar data={data} options={options} />
      </div>
    </div>
  );
}