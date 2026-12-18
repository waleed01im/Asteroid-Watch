import { Chart as ChartJS, LinearScale, PointElement, Tooltip, Legend } from "chart.js";
import { Scatter } from "react-chartjs-2";
import "../styles/BarChart.css";

ChartJS.register(LinearScale, PointElement, Tooltip, Legend);

export default function ScatterCard({ items }) {
  // har asteroid ek point: x = doori, y = size
  const toPoint = (r) => ({
    x: r.miss_distance_km / 1e6,
    y: r.diameter_max_km * 1000,
    name: r.name,
  });

  const data = {
    datasets: [
      { label: "Hazardous", data: items.filter((r) => r.is_hazardous).map(toPoint), backgroundColor: "#f05d55" },
      { label: "Not hazardous", data: items.filter((r) => !r.is_hazardous).map(toPoint), backgroundColor: "#39c98a" },
    ],
  };

  const options = {
    maintainAspectRatio: false,
    plugins: {
      tooltip: {
        callbacks: {
          label: (c) => `${c.raw.name}: ${c.raw.x.toFixed(1)}M km, ${Math.round(c.raw.y)} m`,
        },
      },
    },
    scales: {
      x: { title: { display: true, text: "Miss distance (million km)" } },
      y: { title: { display: true, text: "Diameter (m)" } },
    },
  };

  return (
    <div className="hud-panel bar-card">
      <div className="bar-header">
        <div className="bar-title">Distance vs Size</div>
      </div>
      <div className="bar-canvas">
        <Scatter data={data} options={options} />
      </div>
    </div>
  );
}