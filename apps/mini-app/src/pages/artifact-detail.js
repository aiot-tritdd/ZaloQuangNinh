import React, { useEffect, useState } from 'react';
import { navigate, showToast } from 'zmp-sdk/apis';
import { museumApi } from '../services/api';

function getIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('id');
}

export default function ArtifactDetailPage() {
  const [artifact, setArtifact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const id = getIdFromUrl();

  useEffect(() => {
    if (!id) { setError('Không tìm thấy hiện vật'); setLoading(false); return; }
    museumApi.getArtifact(id)
      .then(setArtifact)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleShare = async () => {
    await showToast({ message: 'Đã sao chép liên kết hiện vật', type: 'success', duration: 2000 });
  };

  if (loading) return <div className="loading">Đang tải...</div>;
  if (error || !artifact) return <div className="error">Lỗi: {error || 'Không tìm thấy'}</div>;

  return (
    <div className="page">
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate({ url: '/artifact-list' })}>← Quay lại</button>
        <button className="share-btn" onClick={handleShare}>Chia sẻ</button>
      </div>

      <div className="artifact-detail">
        <div className="artifact-hero">
          <div className="artifact-placeholder-img">🏺</div>
        </div>
        <div className="artifact-info">
          <h1 className="artifact-title">{artifact.name}</h1>
          <div className="artifact-badge">{artifact.era}</div>
          <p className="artifact-description">{artifact.description}</p>
        </div>
      </div>
    </div>
  );
}
