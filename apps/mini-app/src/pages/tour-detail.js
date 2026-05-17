import React, { useEffect, useState } from 'react';
import { navigate, showToast } from 'zmp-sdk/apis';
import { museumApi } from '../services/api';

function getIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('id');
}

export default function TourDetailPage() {
  const [tour, setTour] = useState(null);
  const [artifacts, setArtifacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState(null);
  const id = getIdFromUrl();

  useEffect(() => {
    if (!id) { setError('Không tìm thấy hành trình'); setLoading(false); return; }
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
      await showToast({ message: 'Hoàn thành hành trình! 🎉', type: 'success', duration: 3000 });
      navigate({ url: '/' });
    } catch (e) {
      await showToast({ message: `Lỗi: ${e.message}`, type: 'error', duration: 2000 });
    } finally {
      setCompleting(false);
    }
  };

  const goToArtifact = (artifactId) => navigate({ url: `/artifact-detail?id=${artifactId}` });

  if (loading) return <div className="loading">Đang tải...</div>;
  if (error || !tour) return <div className="error">Lỗi: {error || 'Không tìm thấy'}</div>;

  return (
    <div className="page">
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate({ url: '/' })}>← Quay lại</button>
      </div>

      <div className="tour-detail">
        <div className="tour-hero">
          <h1 className="tour-title">{tour.name}</h1>
          <div className="tour-stats">
            <span className="stat">{tour.artifactIds.length} hiện vật</span>
            <span className="stat-sep">·</span>
            <span className="stat">{tour.durationMin} phút</span>
          </div>
        </div>

        <section className="section">
          <h2>Hiện vật trong hành trình</h2>
          <div className="artifact-list">
            {artifacts.map((artifact, idx) => (
              <div key={artifact.id} className="artifact-item" onClick={() => goToArtifact(artifact.id)}>
                <div className="artifact-item-index">{idx + 1}</div>
                <div className="artifact-item-body">
                  <h3 className="artifact-name">{artifact.name}</h3>
                  <p className="artifact-era">{artifact.era}</p>
                </div>
                <span className="chevron">›</span>
              </div>
            ))}
          </div>
        </section>

        <div className="action-bar">
          <button
            className="btn-primary btn-complete"
            onClick={handleComplete}
            disabled={completing}
          >
            {completing ? 'Đang xử lý...' : 'Hoàn thành hành trình ✓'}
          </button>
        </div>
      </div>
    </div>
  );
}
