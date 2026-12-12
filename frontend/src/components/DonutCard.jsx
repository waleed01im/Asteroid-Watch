import { Chart as ChartJS, ArcElement, Tooltip } from "chart.js";
import { Doughnut } from "react-chartjs-2";
import "../styles/DonutCard.css";

ChartJS.register(ArcElement, Tooltip);

ChartJS.defaults.font.family = "'JetBrains Mono', monospace";

export default function DonutCard({ title, icon : Icon, slices, centerValue, centerLabel }) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const percent = (n) => (total === 0 ? 0 : Math.round((n / total) * 100));

  const data = {
    labels: slices.map((s) => s.label),
    datasets: [
      {
        data: slices.map((s) => s.value),
        backgroundColor: slices.map((s) => s.color),
        borderWidth: 0,
        borderRadius: 0,
        spacing: 0,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "72%",
    animation: { duration: 1500, easing: "easeOutQuart" },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#202426",
        borderColor: "#343a3c",
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
        titleFont: { size: 11 },
        bodyFont: { size: 10 },
      },
    },
  };

  return (
    <div className="hud-panel donut-card">
      <div className="donut-header">
        {Icon && <span className="donut-icon"><Icon size={14} /></span>}
      <div className="donut-title">{title}</div>

      </div>
      
      <div className="donut-wrap">
        <Doughnut data={data} options={options} />
        <div className="donut-center">
          <div className="donut-center-value">{centerValue}</div>
          <div className="donut-center-label">{centerLabel}</div>
        </div>
      </div>

      <ul className="donut-legend">
        {slices.map((s) => (
          <li key={s.label}>
            <span className="donut-dot" style={{ background: s.color }} />
            <span className="donut-name">{s.label}</span>
            <span className="donut-percent">{percent(s.value)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}