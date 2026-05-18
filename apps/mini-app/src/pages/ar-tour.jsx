import React, { useState } from "react";
import { Page, useNavigate } from "zmp-ui";

import { useI18n } from "../i18n";
import { analytics } from "../services/analytics";

const AR_TOURS = [
  {
    id: "dongson",
    labelKey: "ar.dongsontour",
    icon: "🥁",
    color: "#8B4513",
  },
  {
    id: "halong",
    labelKey: "ar.halongbay",
    icon: "⛵",
    color: "#1843ef",
  },
  {
    id: "traderoute",
    labelKey: "ar.traderoute",
    icon: "🏺",
    color: "#b8860b",
  },
];

export default function ArTourPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [selected, setSelected] = useState(null);
  const [launched, setLaunched] = useState(false);

  const handleLaunch = () => {
    if (!selected) return;
    analytics.arTourLaunch(selected);
    setLaunched(true);
    // AR/VR content URL from backend — iframe or deep link into WebXR viewer
    // Will be implemented when 3D assets are delivered by production team
  };

  if (launched && selected) {
    const tour = AR_TOURS.find((t) => t.id === selected);
    return (
      <Page className="page">
        <div className="page-header page-header-row">
          <button
            className="back-btn"
            type="button"
            onClick={() => setLaunched(false)}
          >
            {t("common.back")}
          </button>
          <h2 className="page-title">{t(tour.labelKey)}</h2>
          <div className="page-header-spacer" />
        </div>
        <div className="ar-viewer-placeholder">
          <div className="ar-unavailable-msg">
            <span className="ar-unavailable-icon">🥽</span>
            <p>{t("ar.unavailable")}</p>
            <p className="ar-unavailable-sub">
              3D assets pending from production team
            </p>
          </div>
        </div>
      </Page>
    );
  }

  return (
    <Page className="page">
      <div className="page-header page-header-row">
        <button className="back-btn" type="button" onClick={() => navigate("/")}>
          {t("common.back")}
        </button>
        <h2 className="page-title">{t("ar.title")}</h2>
        <div className="page-header-spacer" />
      </div>

      <div className="hero">
        <h1 className="hero-title">🥽 {t("ar.title")}</h1>
        <p className="hero-sub">{t("ar.selectTour")}</p>
      </div>

      <div className="section ar-tour-list">
        {AR_TOURS.map((tour) => (
          <button
            key={tour.id}
            type="button"
            className={`ar-tour-card${selected === tour.id ? " selected" : ""}`}
            onClick={() => setSelected(tour.id)}
          >
            <span className="ar-tour-icon" style={{ background: `${tour.color}22`, color: tour.color }}>
              {tour.icon}
            </span>
            <span className="ar-tour-label">{t(tour.labelKey)}</span>
            {selected === tour.id && <span className="ar-tour-check">✓</span>}
          </button>
        ))}
      </div>

      <div className="action-bar">
        <button
          className="btn-primary"
          type="button"
          onClick={handleLaunch}
          disabled={!selected}
        >
          {t("ar.launch")}
        </button>
      </div>
    </Page>
  );
}
