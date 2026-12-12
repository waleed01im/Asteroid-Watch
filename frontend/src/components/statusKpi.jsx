import { FiDatabase, FiCpu, FiLayers, FiClock } from "react-icons/fi";
import KpiCards from "./KpiCards";

export default function StatusKpi({ status }) {
  const updated = status?.last_update;

  const data = [
    { 
      icon: <FiDatabase />, 
      label: "Database", 
      value: status?.db || "n/a", 
      color: status?.db === "up" ? "safe" : "red" 
    },
    { 
      icon: <FiCpu />, 
      label: "Workers", 
      value: status?.active_workers ?? "n/a" 
    },
    { 
      icon: <FiLayers />, 
      label: "Queue", 
      value: status?.queue_depth ?? "n/a" 
    },
    { 
      icon: <FiClock />, 
      label: "Last update", 
      value: updated ? updated.slice(0, 10) : "n/a", 
      sub: updated ? `${updated.slice(11, 19)} UTC` : undefined 
    }
  ];

  return <KpiCards data={data} />;
}