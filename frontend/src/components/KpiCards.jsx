import { useState, useEffect } from "react";
import { FiEye, FiAlertTriangle, FiTarget, FiClock } from "react-icons/fi";
import "../styles/KpiCards.css";

const DAY_MS = 24 * 60 * 60 * 1000;

export default function KpiCards({ items }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  const total = items.length;
  const hazardous = items.filter((r) => r.is_hazardous).length;
  const close = items.filter((r) => r.is_close).length;
  const newlySeen = items.filter(
    (r) => now - new Date(r.first_seen_at).getTime() < DAY_MS
  ).length;

  const percent = (n) => (total === 0 ? 0 : Math.round((n / total) * 100));
  const dates = items.map((r) => r.approach_date).sort();
  const range = dates.length ? `${dates[0]} to ${dates[dates.length - 1]}` : "no data";

  return (
    <div className="kpi-row">
      <div className="hud-panel one">
        <div className="kpi-head">
          <FiEye />
          <span className="kpi-label">Tracked</span>
        </div>
        <div className="kpi-value">{total}</div>
        <div className="kpi-sub">{range}</div>
      </div>
      <div className="hud-panel two">
        <div className="kpi-head">
          <FiAlertTriangle />
          <span className="kpi-label">Potentially hazardous</span>
        </div>
        <div className="kpi-value red">{hazardous}</div>
        <div className="kpi-sub">{percent(hazardous)}% of tracked</div>
        <div className="kpi-meter">
          <div className="kpi-meter-fill red" style={{ width: `${percent(hazardous)}%` }} />
        </div>
      </div>
      <div className="hud-panel three">
        <div className="kpi-head ">
          <FiTarget />
          <span className="kpi-label">Close approaches</span>
        </div>
        <div className="kpi-value amber">{close}</div>
        <div className="kpi-sub">{percent(close)}% of tracked</div>
        <div className="kpi-meter">
          <div className="kpi-meter-fill amber" style={{ width: `${percent(close)}%` }} />
        </div>
      </div>
      <div className="hud-panel four">
        <div className="kpi-head ">
          <FiClock />
          <span className="kpi-label">Newly seen (24h)</span>
        </div>
        <div className="kpi-value blue">{newlySeen}</div>
        <div className="kpi-sub">{percent(newlySeen)}% of tracked</div>
        <div className="kpi-meter">
          <div className="kpi-meter-fill blue" style={{ width: `${percent(newlySeen)}%` }} />
        </div>
      </div>
    </div>
  );
}