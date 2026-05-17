import React, { useEffect, useState } from 'react';
import { navigate } from 'zmp-sdk/apis';
import { museumApi } from '../services/api';

export default function HomePage() {
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    museumApi.getTours()
      .then((res) => setTours(res.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const goToTour = (tourId) => navigate({ url: `/tour-detail?id=${tourId}` });
  const goToArtifacts = () => navigate({ url: '/artifact-list' });

  if (loading) return <div className="loading">Đang tải...</div>;
  if (error) return <div className="error">Lỗi: {error}</div>;

  return (
    <div className="page">
      <div className="hero">
        <h1 className="hero-title">Bảo tàng Quảng Ninh</h1>
        <p className="hero-sub">Tham quan thông minh</p>
      </div>

      <section className="section">
        <div className="section-header">
          <h2>Hành trình tham quan</h2>
        </div>
        <div className="tour-list">
          {tours.map((tour) => (
            <div key={tour.id} className="tour-card" onClick={() => goToTour(tour.id)}>
              <div className="tour-card-body">
                <h3 className="tour-name">{tour.name}</h3>
                <p className="tour-meta">{tour.artifactIds.length} hiện vật · {tour.durationMin} phút</p>
              </div>
              <span className="chevron">›</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <h2>Khám phá hiện vật</h2>
        </div>
        <button className="btn-primary" onClick={goToArtifacts}>
          Xem tất cả hiện vật →
        </button>
      </section>
    </div>
  );
}
