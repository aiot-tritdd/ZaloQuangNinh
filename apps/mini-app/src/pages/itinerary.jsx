import React, { useEffect, useState } from "react";
import { getItem, setItem, showToast } from "zmp-sdk/apis";
import { Page, useNavigate } from "zmp-ui";

import { useI18n } from "../i18n";
import { analytics } from "../services/analytics";
import { museumApi } from "../services/api";

const DURATIONS = [30, 60, 120];
const INTERESTS = ["history", "art", "culture", "nature"];
const ITINERARY_CACHE_KEY = "btqn_itinerary_cache";

export default function ItineraryPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [duration, setDuration] = useState(60);
  const [selectedInterests, setSelectedInterests] = useState([]);
  const [route, setRoute] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [savedIndicator, setSavedIndicator] = useState(false);

  useEffect(() => {
    getItem({ keys: [ITINERARY_CACHE_KEY] })
      .then(({ [ITINERARY_CACHE_KEY]: cached }) => {
        if (cached) {
          const parsed = JSON.parse(cached);
          setRoute(parsed.route);
          setDuration(parsed.duration);
          setSelectedInterests(parsed.interests || []);
        }
      })
      .catch(() => {});
  }, []);

  const toggleInterest = (tag) => {
    setSelectedInterests((prev) =>
      prev.includes(tag) ? prev.filter((i) => i !== tag) : [...prev, tag]
    );
  };

  const durationLabel = (d) => {
    if (d === 30) return t("itinerary.30min");
    if (d === 60) return t("itinerary.60min");
    return t("itinerary.120min");
  };

  const saveOffline = async (result, dur, interests) => {
    try {
      await setItem({
        key: ITINERARY_CACHE_KEY,
        value: JSON.stringify({ route: result, duration: dur, interests, savedAt: Date.now() }),
      });
      setSavedIndicator(true);
      setTimeout(() => setSavedIndicator(false), 2500);
    } catch {
      // offline save is best-effort
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    analytics.itineraryGenerate(duration, selectedInterests);
    try {
      const result = await museumApi.generateItinerary({
        durationMin: duration,
        interests: selectedInterests,
      });
      setRoute(result);
      await saveOffline(result, duration, selectedInterests);
    } catch (e) {
      setError(e.message);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Page className="page">
      <div className="page-header page-header-row">
        <button className="back-btn" type="button" onClick={() => navigate("/")}>
          {t("common.back")}
        </button>
        <h2 className="page-title">{t("itinerary.title")}</h2>
        <div className="page-header-spacer" />
      </div>

      <div className="section">
        <h3 className="form-label">{t("itinerary.duration")}</h3>
        <div className="duration-tabs">
          {DURATIONS.map((d) => (
            <button
              key={d}
              type="button"
              className={`duration-tab${duration === d ? " active" : ""}`}
              onClick={() => setDuration(d)}
            >
              {durationLabel(d)}
            </button>
          ))}
        </div>
      </div>

      <div className="section">
        <h3 className="form-label">{t("itinerary.interests")}</h3>
        <div className="interest-tags">
          {INTERESTS.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`interest-tag${selectedInterests.includes(tag) ? " active" : ""}`}
              onClick={() => toggleInterest(tag)}
            >
              {t(`itinerary.${tag}`)}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="error-banner">⚠ {t("common.error")}: {error}</div>
      )}

      {route && (
        <div className="section itinerary-route">
          <div className="itinerary-route-header">
            <h3>{t("itinerary.route")}</h3>
            {savedIndicator && (
              <span className="itinerary-saved-badge">💾 {t("itinerary.savedOffline")}</span>
            )}
          </div>
          <div className="artifact-list">
            {(route.artifacts || []).map((a, idx) => (
              <button
                key={a.id}
                className="artifact-item"
                type="button"
                onClick={() => navigate(`/artifact-detail?id=${a.id}`)}
              >
                <span className="artifact-item-index">{idx + 1}</span>
                <span className="artifact-item-body">
                  <span className="artifact-name">{a.name}</span>
                  <span className="artifact-era">{a.room || a.era}</span>
                </span>
                <span className="chevron">›</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="action-bar">
        <button
          className="btn-primary"
          type="button"
          onClick={handleGenerate}
          disabled={generating}
        >
          {generating ? t("itinerary.generating") : t("itinerary.generate")}
        </button>
      </div>
    </Page>
  );
}
