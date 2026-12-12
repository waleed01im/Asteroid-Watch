import { 
  Chart as ChartJS, 
  CategoryScale, 
  LinearScale, 
  PointElement, 
  LineElement, 
  Tooltip, 
  Legend, 
  Filler 
} from "chart.js";
import { Line } from "react-chartjs-2";
import "../styles/TrendCard.css";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler);
ChartJS.defaults.font.family = "'JetBrains Mono', monospace";


const CYAN = "#45dccb";       
const CYAN_HOVER = "#8fffef"; 
const TEXT = "#a5adae";       
// const GRID = "#343a3c";

export default function TrendCard({ items, icon: Icon, title = "Approaches trend" }) {
  const dates = [...new Set(items.map((r) => r.approach_date))].sort();
  
  const perDay = dates.map((d) => items.filter((r) => r.approach_date === d).length);

  const data = {
    labels: dates,
    datasets: [
      {
        label: "Total Approaches",
        data: perDay,
        borderColor: CYAN,
        backgroundColor: "rgba(0, 229, 255, 0.15)", 
        borderWidth: 2,
        pointBackgroundColor: CYAN,
        pointBorderColor: "#1e2124", 
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 7,
        pointHoverBackgroundColor: CYAN_HOVER,
        pointHoverBorderColor: "#fff",
        pointHoverBorderWidth: 2,
        tension: 0.4, 
        fill: true,   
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
        display: true,
        position: "top",
        labels: {
          color: TEXT,
          usePointStyle: true,
          pointStyle: "circle",
          boxWidth: 7,
          boxHeight: 7,
          padding: 15,
        },
      },
      tooltip: {
        backgroundColor: "#202426",
        borderColor: "#343a3c",
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
        
        displayColors: true,
        usePointStyle: true,
        boxWidth: 6,
        boxHeight: 6,
        boxPadding: 4,
        
        titleFont: { size: 11 },
        bodyFont: { size: 10 },
      },
    },
    scales: {
      x: { 
        ticks: { color: TEXT, minRotation: 15, maxRotation: 15, font: { size: 9 } }, 
        grid: { display: false }

      },
      y: {
        beginAtZero: true,
        ticks: { display: false,color: TEXT, precision: 0  },
        grid: { display: false },
        border: { display: false },
      },
    },
  };

  return (
    <div className="hud-panel trend-card">
      <div className="trend-header">
        {Icon && <span className="trend-icon"><Icon size={14} /></span>}
        <div className="trend-title">{title}</div>
      </div>
      <div className="trend-canvas">
        <Line data={data} options={options} />
      </div>
    </div>
  );
}