import "../styles/KpiCards.css";

// Internal UI Component
function KpiCard({ icon, label, value, color = "", sub, percent, pulse = false }) {
  return (
    <div className={`hud-panel kpi-card ${color} ${pulse ? "danger-pulse" : ""}`}>
      <div className="kpi-head">
        {icon}
        <span className="kpi-label">{label}</span>
      </div>
      <div className={`kpi-value ${color}`}>{value}</div>
      {sub && <div className="kpi-sub">{sub}</div>}
      {percent !== undefined && (
        <div className="kpi-meter">
          <div className={`kpi-meter-fill ${color}`} style={{ width: `${percent}%` }} />
        </div>
      )}
    </div>
  );
}

export default function KpiCards({ data }) {
  if (!data || data.length === 0) return null;

  return (
    <div className="kpi-row">
      {data.map((item, index) => (
        <KpiCard key={index} {...item} />
      ))}
    </div>
  );
}