import React, { useEffect, useState } from "react";
import { Page, useNavigate } from "zmp-ui";

import { useI18n } from "../i18n";
import { analytics } from "../services/analytics";
import { museumApi } from "../services/api";

const FLOOR_LABELS = { 1: "1F", 2: "2F", 3: "3F" };

export default function IndoorMapPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [floor, setFloor] = useState(1);
  const [position, setPosition] = useState(null);
  const [nearby, setNearby] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bleError, setBleError] = useState(false);

  useEffect(() => {
    analytics.mapView(floor);
    let interval;
    const poll = async () => {
      try {
        const data = await museumApi.getBlePosition();
        if (data?.floor) setFloor(data.floor);
        if (data?.position) setPosition(data.position);
        if (data?.nearbyArtifacts) setNearby(data.nearbyArtifacts);
        setLoading(false);
      } catch {
        setBleError(true);
        setLoading(false);
      }
    };
    poll();
    interval = setInterval(poll, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Page className="page">
      <div className="page-header page-header-row">
        <button className="back-btn" type="button" onClick={() => navigate("/")}>
          {t("common.back")}
        </button>
        <h2 className="page-title">{t("map.title")}</h2>
        <div className="page-header-spacer" />
      </div>

      <div className="map-floor-tabs">
        {Object.entries(FLOOR_LABELS).map(([f, label]) => (
          <button
            key={f}
            type="button"
            className={`floor-tab${floor === Number(f) ? " active" : ""}`}
            onClick={() => setFloor(Number(f))}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="map-canvas">
        <div className="map-placeholder">
          {loading ? (
            <span>{t("map.locating")}</span>
          ) : bleError ? (
            <span className="map-ble-error">📡 {t("map.bleUnavailable")}</span>
          ) : (
            <>
              <div className="map-floor-label">{t("map.floor")} {floor}</div>
              {position && (
                <div
                  className="map-you-dot"
                  style={{
                    left: `${position.x}%`,
                    top: `${position.y}%`,
                  }}
                  title={t("map.yourLocation")}
                  aria-label={t("map.yourLocation")}
                />
              )}
            </>
          )}
        </div>
      </div>

      {nearby.length > 0 && (
        <div className="section map-nearby">
          <h3>{t("map.nearby")}</h3>
          <div className="artifact-list">
            {nearby.map((a) => (
              <button
                key={a.id}
                className="artifact-item"
                type="button"
                onClick={() => navigate(`/artifact-detail?id=${a.id}`)}
              >
                <span className="artifact-item-body">
                  <span className="artifact-name">{a.name}</span>
                  <span className="artifact-era">{a.room}</span>
                </span>
                <span className="chevron">›</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </Page>
  );
}
