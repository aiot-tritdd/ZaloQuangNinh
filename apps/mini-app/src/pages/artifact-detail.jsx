import React, { useEffect, useState } from "react";
import { showToast } from "zmp-sdk/apis";
import { Page, useNavigate } from "zmp-ui";

import { museumApi } from "../services/api";

function getIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get("id");
}

export default function ArtifactDetailPage() {
  const navigate = useNavigate();
  const [artifact, setArtifact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const id = getIdFromUrl();

  useEffect(() => {
    if (!id) {
      setError("Khong tim thay hien vat");
      setLoading(false);
      return;
    }
    museumApi
      .getArtifact(id)
      .then(setArtifact)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleShare = async () => {
    await showToast({
      message: "Da sao chep lien ket hien vat",
      type: "success",
      duration: 2000,
    });
  };

  if (loading) return <Page className="state-page">Dang tai...</Page>;
  if (error || !artifact) {
    return <Page className="state-page state-error">Loi: {error || "Khong tim thay"}</Page>;
  }

  return (
    <Page className="page">
      <div className="page-header page-header-row">
        <button
          className="back-btn"
          type="button"
          onClick={() => navigate("/artifact-list")}
        >
          ← Quay lai
        </button>
        <button className="share-btn" type="button" onClick={handleShare}>
          Chia se
        </button>
      </div>

      <div className="artifact-detail">
        <div className="artifact-hero">
          <div className="artifact-placeholder-img">Hien vat</div>
        </div>
        <div className="artifact-info">
          <h1 className="artifact-title">{artifact.name}</h1>
          <div className="artifact-badge">{artifact.era}</div>
          <p className="artifact-description">{artifact.description}</p>
        </div>
      </div>
    </Page>
  );
}
