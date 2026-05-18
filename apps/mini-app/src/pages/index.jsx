import React, { useEffect, useState } from "react";
import { Page, useNavigate } from "zmp-ui";

import { LANGUAGES, useI18n } from "../i18n";
import { analytics } from "../services/analytics";
import { museumApi } from "../services/api";

const QUICK_ACTIONS = [
  { key: "scanQr", icon: "📷", path: "/qr-scanner" },
  { key: "map", icon: "🗺️", path: "/indoor-map" },
  { key: "tickets", icon: "🎟️", path: "/tickets" },
  { key: "itinerary", icon: "📋", path: "/itinerary" },
  { key: "arTour", icon: "🥽", path: "/ar-tour" },
  { key: "chatbot", icon: "🤖", path: "/chatbot" },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { t, lang, setLang, LANGUAGES: langs } = useI18n();
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    analytics.pageView("home");
    museumApi
      .getTours()
      .then((res) => setTours(res.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading)
    return <Page className="state-page">{t("common.loading")}</Page>;
  if (error)
    return (
      <Page className="state-page state-error">
        {t("common.error")}: {error}
      </Page>
    );

  return (
    <Page className="page">
      <div className="lang-bar">
        {langs.map(({ code, flag }) => (
          <button
            key={code}
            type="button"
            className={`lang-flag-btn${lang === code ? " active" : ""}`}
            onClick={() => setLang(code)}
            title={code.toUpperCase()}
          >
            {flag}
          </button>
        ))}
      </div>

      <div className="hero">
        <h1 className="hero-title">{t("app.title")}</h1>
        <p className="hero-sub">{t("app.subtitle")}</p>
      </div>

      <div className="section quick-actions">
        {QUICK_ACTIONS.map(({ key, icon, path }) => (
          <button
            key={key}
            type="button"
            className="quick-action-btn"
            onClick={() => navigate(path)}
          >
            <span className="qa-icon">{icon}</span>
            <span className="qa-label">{t(`home.${key}`)}</span>
          </button>
        ))}
      </div>

      <section className="section">
        <div className="section-header">
          <h2>{t("home.tours")}</h2>
        </div>
        <div className="tour-list">
          {tours.map((tour) => (
            <button
              key={tour.id}
              className="tour-card"
              type="button"
              onClick={() => navigate(`/tour-detail?id=${tour.id}`)}
            >
              <span className="tour-card-body">
                <span className="tour-name">{tour.name}</span>
                <span className="tour-meta">
                  {tour.artifactIds.length} {t("tour.artifacts")} ·{" "}
                  {tour.durationMin} {t("tour.minutes")}
                </span>
              </span>
              <span className="chevron">›</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <h2>{t("home.artifacts")}</h2>
        </div>
        <button
          className="btn-primary"
          type="button"
          onClick={() => navigate("/artifact-list")}
        >
          {t("home.viewAll")}
        </button>
      </section>

      <div className="home-footer">
        <button
          className="home-privacy-link"
          type="button"
          onClick={() => navigate("/settings/privacy")}
        >
          🔒 {t("home.privacy")}
        </button>
      </div>
    </Page>
  );
}
