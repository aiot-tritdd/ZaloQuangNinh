import React, { useEffect, useState } from 'react';
import { navigate } from 'zmp-sdk/apis';
import { museumApi } from '../services/api';

export default function ArtifactListPage() {
  const [artifacts, setArtifacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    museumApi.getArtifacts()
      .then((res) => setArtifacts(res.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const goToDetail = (id) => navigate({ url: `/artifact-detail?id=${id}` });
  const goBack = () => navigate({ url: '/' });

  if (loading) return <div className="loading">Đang tải...</div>;
  if (error) return <div className="error">Lỗi: {error}</div>;

  return (
    <div className="page">
      <div className="page-header">
        <button className="back-btn" onClick={goBack}>← Quay lại</button>
        <h1>Hiện vật</h1>
      </div>
      <div className="artifact-list">
        {artifacts.map((artifact) => (
          <div key={artifact.id} className="artifact-item" onClick={() => goToDetail(artifact.id)}>
            <div className="artifact-item-body">
              <h3 className="artifact-name">{artifact.name}</h3>
              <p className="artifact-era">{artifact.era}</p>
              <p className="artifact-desc">{artifact.description.slice(0, 80)}...</p>
            </div>
            <span className="chevron">›</span>
          </div>
        ))}
      </div>
    </div>
  );
}
