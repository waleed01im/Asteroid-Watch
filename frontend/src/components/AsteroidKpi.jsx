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

  const next = items
  .filter((r) => r.approach_epoch_ms > now)
  .sort((a, b) => a.approach_epoch_ms - b.approach_epoch_ms)[0];

const mins = next ? Math.round((next.approach_epoch_ms - now) / 60000) : 0;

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

  const top = (isBetter) =>
  items.length ? items.reduce((a, b) => (isBetter(b, a) ? b : a)) : null;

const closest = top((b, a) => b.miss_distance_km < a.miss_distance_km);
const largest = top((b, a) => b.diameter_max_km > a.diameter_max_km);
const fastest = top((b, a) => b.velocity_kmh > a.velocity_kmh);

const isDangerClose =
  closest &&
  (closest.is_hazardous || closest.miss_distance_km < 2_000_000); // < 2M km ≈ 5 Lunar Distances

const records = [
  {
  icon: <FiTarget />,
  label: "Closest approach",
  value: closest ? `${(closest.miss_distance_km / 1e6).toFixed(2)}M km` : "n/a",
  sub: closest?.name,
  pulse: isDangerClose,
  color: isDangerClose ? "red" : undefined,
},
  {
    icon: <FiEye />,
    label: "Largest",
    value: largest ? `${Math.round(largest.diameter_max_km * 1000)} m` : "n/a",
    sub: largest?.name,
  },
  {
    icon: <FiClock />,
    label: "Fastest",
    value: fastest ? `${Math.round(fastest.velocity_kmh).toLocaleString()} km/h` : "n/a",
    sub: fastest?.name,
  },
    {
    icon: <FiClock />,
    label: "Next approach",
    value: next ? `${Math.floor(mins / 60)}h ${mins % 60}m` : "n/a",
    sub: next?.name,
    color: "blue",
  },
];



  return (
  <>
    <KpiCards data={data} />
    <KpiCards data={records} />
  </>
);
}