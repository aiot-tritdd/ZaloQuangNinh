import React, { useEffect, useState } from "react";
import { showToast } from "zmp-sdk/apis";
import { Page, useNavigate } from "zmp-ui";

import { museumApi } from "../services/api";

function getIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get("id");
}

export default function TourDetailPage() {
  const navigate = useNavigate();
  const [tour, setTour] = useState(null);
  const [artifacts, setArtifacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState(null);
  const id = getIdFromUrl();

  useEffect(() => {
    if (!id) {
      setError("Khong tim thay hanh trinh");
      setLoading(false);
      return;
    }
    Promise.all([museumApi.getTour(id), museumApi.getArtifacts()])
      .then(([tourRes, artifactsRes]) => {
        setTour(tourRes);
        const tourArtifactIds = new Set(tourRes.artifactIds);
        setArtifacts(artifactsRes.data.filter((a) => tourArtifactIds.has(a.id)));
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleComplete = async () => {
    setCompleting(true);
    try {
      await museumApi.completeTour(id);
      await showToast({
        message: "Hoan thanh hanh trinh!",
        type: "success",
        duration: 3000,
      });
      navigate("/");
    } catch (e) {
      await showToast({ message: `Loi: ${e.message}`, type: "error", duration: 2000 });
    } finally {
      setCompleting(false);
    }
  };

  const goToArtifact = (artifactId) => navigate(`/artifact-detail?id=${artifactId}`);

  if (loading) return <Page className="state-page">Dang tai...</Page>;
  if (error || !tour) {
    return <Page className="state-page state-error">Loi: {error || "Khong tim thay"}</Page>;
  }

  return (
    <Page className="page">
      <div className="page-header">
        <button className="back-btn" type="button" onClick={() => navigate("/")}>
          ← Quay lai
        </button>
      </div>

      <div className="tour-detail">
        <div className="tour-hero">
          <h1 className="tour-title">{tour.name}</h1>
          <div className="tour-stats">
            <span className="stat">{tour.artifactIds.length} hien vat</span>
            <span className="stat-sep">·</span>
            <span className="stat">{tour.durationMin} phut</span>
          </div>
        </div>

        <section className="section">
          <h2>Hien vat trong hanh trinh</h2>
          <div className="artifact-list">
            {artifacts.map((artifact, idx) => (
              <button
                key={artifact.id}
                className="artifact-item"
                type="button"
                onClick={() => goToArtifact(artifact.id)}
              >
                <span className="artifact-item-index">{idx + 1}</span>
                <span className="artifact-item-body">
                  <span className="artifact-name">{artifact.name}</span>
                  <span className="artifact-era">{artifact.era}</span>
                </span>
                <span className="chevron">›</span>
              </button>
            ))}
          </div>
        </section>

        <div className="action-bar">
          <button
            className="btn-primary btn-complete"
            type="button"
            onClick={handleComplete}
            disabled={completing}
          >
            {completing ? "Dang xu ly..." : "Hoan thanh hanh trinh"}
          </button>
        </div>
      </div>
    </Page>
  );
}
