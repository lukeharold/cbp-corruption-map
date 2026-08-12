import { useState, useMemo, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "./App.css";

const SOURCE_NOTE = "Source: Federal court records (PACER/CourtListener), Department of Justice and U.S. Attorney's Office press releases, and news reporting. Cases reflect publicly available charging documents, plea agreements, and sentencing records. Defendants in pending cases are presumed innocent until proven guilty.";

const createPinIcon = (color, isSelected) => {
  const w = isSelected ? 32 : 25;
  const h = isSelected ? 44 : 34;
  return L.divIcon({
    className: "case-pin",
    html: `<svg width="${w}" height="${h}" viewBox="0 0 24 32" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 0C5.4 0 0 5.4 0 12c0 8.5 12 20 12 20s12-11.5 12-20C24 5.4 18.6 0 12 0z" fill="${color}" stroke="#111" stroke-width="1.5"/>
      <circle cx="12" cy="12" r="4.5" fill="#fff"/>
    </svg>`,
    iconSize: [w, h],
    iconAnchor: [w / 2, h],
    popupAnchor: [0, -h + 6],
  });
};

const STATE_ABBR = { California: "CA", Texas: "TX", Arizona: "AZ" };

const bucketStatus = (status) => {
  if (!status) return "Pending";
  const s = status.toLowerCase();
  if (s.startsWith("convicted")) return "Convicted";
  return "Pending";
};

const STATUS_COLORS = {
  Convicted: "#c0392b",
  Pending: "#b7400a",
};

const StatusBadge = ({ status }) => {
  const bucket = bucketStatus(status);
  return (
    <span style={{ display: "inline-block", fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", padding: "3px 8px", background: STATUS_COLORS[bucket], color: "#fff", fontFamily: "monospace", fontWeight: 700, marginRight: 6 }}>
      {bucket}
    </span>
  );
};

const StateBadge = ({ state }) => (
  <span style={{ fontFamily: "monospace", fontSize: 11, color: "#aaa", letterSpacing: "0.05em" }}>{STATE_ABBR[state] || state}</span>
);

const FlyToSelected = ({ selected }) => {
  const map = useMap();
  useEffect(() => {
    if (selected && selected.lat && selected.lng) {
      map.flyTo([selected.lat, selected.lng], 11, { duration: 0.6 });
    }
  }, [selected, map]);
  return null;
};

const CaseMap = ({ items, selected, onSelect }) => (
  <div className="map-wrap">
    <MapContainer center={[31.8, -110.5]} zoom={5} scrollWheelZoom={true}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FlyToSelected selected={selected} />
      {items.filter(i => i.lat && i.lng).map(item => (
        <Marker
          key={item.id}
          position={[item.lat, item.lng]}
          icon={createPinIcon(STATUS_COLORS[bucketStatus(item.caseStatus)], selected?.id === item.id)}
          eventHandlers={{ click: () => onSelect(item) }}
        >
          <Popup minWidth={260} maxWidth={300}>
            <div style={{ fontFamily: "monospace" }}>
              <div style={{ marginBottom: 6 }}>
                <StatusBadge status={item.caseStatus} />
                <StateBadge state={item.state} />
              </div>
              <div style={{ fontFamily: "'Georgia', serif", fontSize: 15, color: "#111", marginBottom: 4 }}>{item.defendant}</div>
              <div style={{ fontSize: 11, color: "#666", marginBottom: 8 }}>{item.court}</div>
              <div style={{ fontFamily: "'Georgia', serif", fontSize: 12.5, color: "#222", lineHeight: 1.5, marginBottom: 8 }}>{item.narrative}</div>
              <div style={{ fontSize: 11, color: "#444", marginBottom: 2 }}>Charges filed: {item.chargesFiled}</div>
              <div style={{ fontSize: 11, color: "#444", marginBottom: 2 }}>Case type: {item.caseType}</div>
              <div style={{ fontSize: 11, color: "#444", marginBottom: 2 }}>Case no.: {item.caseNo}</div>
              {item.sentence && item.sentence !== "n/a" && <div style={{ fontSize: 11, color: "#444", marginBottom: 2 }}>Sentence: {item.sentence}</div>}
              {item.source && (
                <div style={{ marginTop: 8 }}>
                  <a href={item.source} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: "#111" }}>View Source Document ↗</a>
                </div>
              )}
              <div style={{ marginTop: 10, paddingTop: 8, borderTop: "1px solid #eee", fontSize: 9, color: "#999", lineHeight: 1.5 }}>
                {SOURCE_NOTE}
              </div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  </div>
);

export default function App() {
  const [allCases, setAllCases] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);

  useEffect(() => {
    fetch("/cases.json")
      .then(r => r.json())
      .then(data => setAllCases(Array.isArray(data) ? data : []))
      .catch(() => setAllCases([]));
  }, []);

  const convictedCount = useMemo(() => allCases.filter(c => bucketStatus(c.caseStatus) === "Convicted").length, [allCases]);
  const pendingCount = useMemo(() => allCases.filter(c => bucketStatus(c.caseStatus) === "Pending").length, [allCases]);
  const stateCount = useMemo(() => new Set(allCases.map(c => c.state)).size, [allCases]);

  return (
    <div style={{ background: "#fff", minHeight: "100vh", color: "#111", fontFamily: "monospace" }}>
      <div style={{ background: "#fff", padding: "32px 32px 28px", borderBottom: "1px solid #eee" }}>
        <h1 style={{ fontFamily: "'Georgia', serif", fontSize: 26, fontWeight: 400, color: "#111", margin: "0 0 8px", letterSpacing: "-0.01em", lineHeight: 1.3 }}>
          CBP officers charged or convicted for smuggling drugs and migrants
        </h1>
        <div style={{ fontFamily: "monospace", fontSize: 10, color: "#999", lineHeight: 1.6, marginBottom: 10 }}>
          Tracking federal criminal cases against CBP and Border Patrol agents in California, Arizona, and Texas.
        </div>
        <div style={{ fontFamily: "monospace", fontSize: 10, color: "#999", letterSpacing: "0.04em", lineHeight: 1.8 }}>
          Data compiled by Luke Harold. Coding by Claude.ai.<br />
          Last updated Aug. 11, 2026.
        </div>
      </div>

      <div style={{ padding: "24px 32px", maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 24 }}>
          {[
            { label: "Total Cases", value: allCases.length },
            { label: "Convicted", value: convictedCount },
            { label: "Pending", value: pendingCount },
            { label: "States", value: stateCount },
          ].map(s => (
            <div key={s.label} style={{ background: "#fafafa", border: "1px solid #eee", padding: "14px 18px" }}>
              <div style={{ fontFamily: "monospace", fontSize: 10, color: "#bbb", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
              <div style={{ fontFamily: "monospace", fontSize: 26, color: "#111", fontWeight: 700 }}>{s.value}</div>
            </div>
          ))}
        </div>

        <CaseMap items={allCases} selected={selectedCase} onSelect={setSelectedCase} />

        <div style={{ display: "flex", gap: 16, margin: "10px 0", fontFamily: "monospace", fontSize: 10, color: "#999" }}>
          <span><span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: STATUS_COLORS.Convicted, marginRight: 6 }} />Convicted</span>
          <span><span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: STATUS_COLORS.Pending, marginRight: 6 }} />Pending / In Progress</span>
        </div>
      </div>
    </div>
  );
}
