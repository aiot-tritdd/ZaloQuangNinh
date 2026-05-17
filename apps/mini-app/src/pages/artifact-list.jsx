import React, { useEffect, useState } from "react";
import { Page, useNavigate } from "zmp-ui";

import { museumApi } from "../services/api";

export default function ArtifactListPage() {
  const navigate = useNavigate();
  const [artifacts, setArtifacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    museumApi
      .getArtifacts()
      .then((res) => setArtifacts(res.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const goToDetail = (id) => navigate(`/artifact-detail?id=${id}`);

  if (loading) return <Page className="state-page">Dang tai...</Page>;
  if (error) return <Page className="state-page state-error">Loi: {error}</Page>;

  return (
    <Page className="page">
      <div className="page-header">
        <button className="back-btn" type="button" onClick={() => navigate("/")}>
          ← Quay lai
        </button>
        <h1>Hien vat</h1>
      </div>
      <div className="artifact-list">
        {artifacts.map((artifact) => (
          <button
            key={artifact.id}
            className="artifact-item"
            type="button"
            onClick={() => goToDetail(artifact.id)}
          >
            <span className="artifact-item-body">
              <span className="artifact-name">{artifact.name}</span>
              <span className="artifact-era">{artifact.era}</span>
              <span className="artifact-desc">
                {artifact.description.slice(0, 80)}...
              </span>
            </span>
            <span className="chevron">›</span>
          </button>
        ))}
      </div>
    </Page>
  );
}
