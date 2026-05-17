import React, { useEffect, useState } from "react";
import { Page, useNavigate } from "zmp-ui";

import { museumApi } from "../services/api";

function HomePage() {
  const navigate = useNavigate();
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    museumApi
      .getTours()
      .then((res) => setTours(res.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const goToTour = (tourId) => navigate(`/tour-detail?id=${tourId}`);
  const goToArtifacts = () => navigate("/artifact-list");

  if (loading) return <Page className="state-page">Dang tai...</Page>;
  if (error) return <Page className="state-page state-error">Loi: {error}</Page>;

  return (
    <Page className="page">
      <div className="hero">
        <h1 className="hero-title">Bao tang Quang Ninh</h1>
        <p className="hero-sub">Tham quan thong minh</p>
      </div>

      <section className="section">
        <div className="section-header">
          <h2>Hanh trinh tham quan</h2>
        </div>
        <div className="tour-list">
          {tours.map((tour) => (
            <button
              key={tour.id}
              className="tour-card"
              type="button"
              onClick={() => goToTour(tour.id)}
            >
              <span className="tour-card-body">
                <span className="tour-name">{tour.name}</span>
                <span className="tour-meta">
                  {tour.artifactIds.length} hien vat · {tour.durationMin} phut
                </span>
              </span>
              <span className="chevron">›</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <h2>Kham pha hien vat</h2>
        </div>
        <button className="btn-primary" type="button" onClick={goToArtifacts}>
          Xem tat ca hien vat
        </button>
      </section>
    </Page>
  );
}

export default HomePage;
