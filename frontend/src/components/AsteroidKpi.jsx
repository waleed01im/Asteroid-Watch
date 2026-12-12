import { useState, useEffect } from "react";
import { FiEye, FiAlertTriangle, FiTarget, FiClock } from "react-icons/fi";
import KpiCards from "./KpiCards";

const DAY_MS = 24 * 60 * 60 * 1000;

export default function AsteroidKpi({ items }) {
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

  const data = [
    { 
      icon: <FiEye />, 
      label: "Tracked", 
      value: total, 
      sub: range 
    },
    { 
      icon: <FiAlertTriangle />, 
      label: "Potentially hazardous", 
      value: hazardous, 
      color: "red", 
      sub: `${percent(hazardous)}% of tracked`, 
      percent: percent(hazardous) 
    },
    { 
      icon: <FiTarget />, 
      label: "Close approaches", 
      value: close, 
      color: "amber", 
      sub: `${percent(close)}% of tracked`, 
      percent: percent(close) 
    },
    { 
      icon: <FiClock />, 
      label: "Newly seen (24h)", 
      value: newlySeen, 
      color: "blue", 
      sub: `${percent(newlySeen)}% of tracked`, 
      percent: percent(newlySeen) 
    }
  ];

  return <KpiCards data={data} />;
}