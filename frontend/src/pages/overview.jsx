import { useState } from "react";
import { 
  FiAlertTriangle, FiActivity, FiTarget, 
  FiDatabase, FiCpu, FiLayers, FiInfo 
} from "react-icons/fi";
import "../styles/Overview.css";
import Scene from "../components/3d/Scene";

export default function Overview({ items, status }) {
  
  // --- STATE FOR BOTTOM TABS ---
  const [activeTab, setActiveTab] = useState("ALL OBJECTS");

  // --- DATA CALCULATIONS ---
  const total = items.length;
  const hazardous = items.filter(a => a.is_hazardous).length;
  const close = items.filter(a => a.is_close).length;
  const safe = total - hazardous;

  const hazardousItems = items.filter(a => a.is_hazardous);
  const nextHazardEvent = [...hazardousItems].sort(
    (a, b) => new Date(a.approach_date) - new Date(b.approach_date)
  )[0];
  const closeItems = items.filter(a => a.is_close);

  // Deduplicate arrays for the ticker so we don't show the same asteroid multiple times
  const uniqueHazardous = Array.from(
    new Map(hazardousItems.map(item => [item.asteroid_id, item])).values()
  );
  const uniqueClose = Array.from(
    new Map(closeItems.map(item => [item.asteroid_id, item])).values()
  );

  // Distance & Velocity Metrics
  const itemsToMeasure = closeItems.length > 0 ? closeItems : items; 

  const closestDistance = itemsToMeasure.length > 0 
    ? Math.min(...itemsToMeasure.map(a => parseFloat(a.miss_distance_km))).toLocaleString() 
    : 0;

  const avgDistance = total > 0 
    ? Math.round(items.reduce((sum, a) => sum + parseFloat(a.miss_distance_km), 0) / total).toLocaleString() 
    : 0;

  const maxVelocity = total > 0 
    ? Math.max(...items.map(a => parseFloat(a.velocity_kmh))).toLocaleString() 
    : 0;

    // --- RISK INDEX CALCULATION ---
  let riskScore = "LOW";
  let riskText = "NOMINAL";
  let riskColor = "text-safe";

  if (hazardous > 0 && hazardous <= 5) {
    riskScore = "MED";
    riskText = "MODERATE";
    riskColor = "text-amber";
  } else if (hazardous > 5 && hazardous <= 10) {
    riskScore = "HIGH";
    riskText = "HIGH";
    riskColor = "text-red";
  } else if (hazardous > 10) {
    riskScore = "CRIT";
    riskText = "CRITICAL";
    riskColor = "text-red";
  }

  // --- DYNAMIC TICKER RENDERER ---
  const renderTickerContent = () => {
    switch (activeTab) {
      case "ALERTS":
        return uniqueHazardous.length > 0 ? (
          uniqueHazardous.slice(0, 3).map((a) => (
            <div className="alert-box red" key={a.asteroid_id}>
              <FiAlertTriangle size={12} />
              <span>WARNING: {a.name} - HAZARDOUS</span>
            </div>
          ))
        ) : (
          <div className="alert-box safe">
            <FiInfo size={12} />
            <span>NO HAZARDOUS ALERTS</span>
          </div>
        );

      case "ACTIVE CONJ.":
        return uniqueClose.length > 0 ? (
          uniqueClose.slice(0, 3).map((a) => (
            <div className="alert-box amber" key={a.asteroid_id}>
              <FiTarget size={12} />
              <span>WATCH: {a.name} - CLOSE APPROACH</span>
            </div>
          ))
        ) : (
          <div className="alert-box safe">
            <FiInfo size={12} />
            <span>NO CLOSE APPROACHES</span>
          </div>
        );

      case "MESSAGES":
        return (
          <div className="alert-box blue">
            <FiDatabase size={12} />
            <span>
              PIPELINE: DB is {status?.db?.toUpperCase() || "UNKNOWN"} | 
              Workers: {status?.active_workers ?? "0"} | 
              Queue: {status?.queue_depth ?? "0"}
            </span>
          </div>
        );

      case "CONJUNCTIONS":
        return (
          <div className="alert-box cyan">
            <FiActivity size={12} />
            <span>
              NEXT EVENT: {items[0]?.name || "N/A"} approaching on {items[0]?.approach_date || "N/A"}
            </span>
          </div>
        );

      default: // "ALL OBJECTS"
        return (
          <div className="alert-box safe">
            <FiInfo size={12} />
            <span>
              TOTAL TRACKED: {total} | {hazardous} HAZARDOUS | {close} CLOSE APPROACHES
            </span>
          </div>
        );
    }
  };

  return (
    <div className="overview-container">
      
      {/* BACKGROUND: 3D Earth  */}
      <Scene items={items} />

      {/* LEFT PANEL */}
      <div className="left-panel hud-panel">
        
        {/* Section 1: Tracked Objects */}
        <div className="panel-section border-bottom">
          <div className="section-header">
            <span className="title">TRACKED OBJECTS</span>
            <FiActivity className="text-muted" />
          </div>
          <div className="big-number text-cyan">{total.toLocaleString()}</div>
          <div className="sub-text">computed from TLE data</div>
        </div>

        {/* Section 2: Active Conjunctions */}
        <div className="panel-section border-bottom">
          <div className="section-header">
            <span className="title">ACTIVE CONJUNCTIONS</span>
            <FiAlertTriangle className="text-muted" />
          </div>
          <div className="big-number text-amber">{close}</div>
          <div className="sub-text">close approaches &lt; 10M km</div>
        </div>

        {/* Section 3: Conjunction Events */}
                {/* Section 3: Next Hazardous Event */}
        <div className="panel-section border-bottom">
          <div className="section-header">
            <span className="title">NEXT HAZARDOUS EVENT</span>
            <FiTarget className="text-muted" />
          </div>
          <div className="event-row">
            {nextHazardEvent ? (
              <>
                <div className="badge-square red" style={{ padding: '0 6px', width: 'auto' }}>!</div>
                <span className="sub-text" style={{ color: 'var(--text)' }}>
                  <strong>{nextHazardEvent.name}</strong> <br/> on {nextHazardEvent.approach_date}
                </span>
              </>
            ) : (
              <span className="sub-text">No upcoming hazardous events</span>
            )}
          </div>
        </div>

        {/* Section 4: Hazard Distribution */}
        <div className="panel-section">
          <div className="section-header">
            <span className="title">HAZARD DISTRIBUTION</span>
          </div>
          <div className="dist-row">
            <span className="label"><span className="dot red"></span> Hazardous</span>
            <span className="val">{hazardous}</span>
          </div>
          <div className="dist-row">
            <span className="label"><span className="dot cyan"></span> Safe</span>
            <span className="val">{safe}</span>
          </div>
        </div>

      </div>

      {/* RIGHT PANEL */}
      <div className="right-panel hud-panel">
        
                {/* Section 1: Hazard Risk Index */}
        <div className="panel-section border-bottom">
          <div className="section-header">
            <span className="title">HAZARD RISK INDEX</span>
            <FiAlertTriangle className={hazardous > 0 ? "text-red" : "text-safe"} />
          </div>
          <div className="risk-meters">
            <span className={`meter low ${riskScore === "LOW" ? "active" : ""}`}>LOW</span>
            <span className={`meter med ${riskScore === "MED" ? "active" : ""}`}>MED</span>
            <span className={`meter high ${riskScore === "HIGH" ? "active" : ""}`}>HIGH</span>
            <span className={`meter crit ${riskScore === "CRIT" ? "active" : ""}`}>CRIT</span>
          </div>
          <div className={`big-number ${riskColor} mt-2`}>
            {riskText}
          </div>
          <div className="sub-text">Based on {hazardous} tracked hazardous objects</div>
        </div>

        {/* Section 2: Pipeline Health */}
        <div className="panel-section border-bottom">
          <div className="section-header">
            <span className="title">PIPELINE HEALTH</span>
            <FiDatabase className="text-muted" />
          </div>
          
          <div className="source-row">
            <span><FiDatabase size={10} /> Database</span>
            <span className={`status ${status?.db === "up" ? "text-safe" : "text-red"}`}>
              ● {status?.db?.toUpperCase() || "UNKNOWN"}
            </span>
          </div>
          <div className="source-row">
            <span><FiCpu size={10} /> Workers</span>
            <span className="status text-cyan-2">{status?.active_workers ?? "N/A"}</span>
          </div>
          <div className="source-row">
            <span><FiLayers size={10} /> Queue Depth</span>
            <span className="status text-amber">{status?.queue_depth ?? "N/A"}</span>
          </div>
        </div>

        {/* Section 3: Close Approach Metrics */}
        <div className="panel-section">
          <div className="section-header">
            <span className="title">CLOSE APPROACH METRICS</span>
            <FiActivity className="text-muted" />
          </div>
          
          <div className="prob-row">
            <span className="prob-label">CLOSEST MISS</span>
            <span className="prob-val text-red">{closestDistance} km</span>
          </div>
          <div className="prob-row">
            <span className="prob-label">AVG MISS DISTANCE</span>
            <span className="prob-val text-amber">{avgDistance} km</span>
          </div>
          <div className="prob-row">
            <span className="prob-label">MAX VELOCITY</span>
            <span className="prob-val text-cyan-2">{maxVelocity} km/h</span>
          </div>
          
          <div className="sub-text mt-2">
            *Calculated from currently tracked objects
          </div>
        </div>

      </div>

      {/* BOTTOM TICKER BAR */}
      <div className="bottom-ticker">
        
        {/* LEFT: Dynamic Content based on Active Tab */}
        <div className="ticker-alerts">
          {renderTickerContent()}
        </div>
        
        {/* RIGHT: Functional Tabs */}
        <div className="bottom-tabs">
           <button 
             className={`b-tab ${activeTab === "ALL OBJECTS" ? "active" : ""}`} 
             onClick={() => setActiveTab("ALL OBJECTS")}
           >
             ALL OBJECTS
           </button>
           <button 
             className={`b-tab ${activeTab === "ACTIVE CONJ." ? "active" : ""}`} 
             onClick={() => setActiveTab("ACTIVE CONJ.")}
           >
             ACTIVE CONJ.
           </button>
           <button 
             className={`b-tab ${activeTab === "ALERTS" ? "active" : ""}`} 
             onClick={() => setActiveTab("ALERTS")}
           >
             ALERTS
           </button>
           <button 
             className={`b-tab ${activeTab === "MESSAGES" ? "active" : ""}`} 
             onClick={() => setActiveTab("MESSAGES")}
           >
             MESSAGES
           </button>
           <button 
             className={`b-tab ${activeTab === "CONJUNCTIONS" ? "active" : ""}`} 
             onClick={() => setActiveTab("CONJUNCTIONS")}
           >
             CONJUNCTIONS
           </button>
        </div>

      </div>

    </div>
  );
}