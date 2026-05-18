import React, { useEffect, useState } from "react";
import { showToast } from "zmp-sdk/apis";
import { Page, useNavigate } from "zmp-ui";

import AudioGuide from "../components/audio-guide";
import { useI18n } from "../i18n";
import { analytics } from "../services/analytics";
import { museumApi } from "../services/api";

function getIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get("id");
}

export default function ArtifactDetailPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [artifact, setArtifact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const id = getIdFromUrl();

  useEffect(() => {
    if (!id) {
      setError(t("artifact.notFound"));
      setLoading(false);
      return;
    }
    museumApi
      .getArtifact(id)
      .then((a) => {
        setArtifact(a);
        analytics.artifactView(id);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleShare = async () => {
    await showToast({
      message: t("common.copied"),
      type: "success",
      duration: 2000,
    });
  };

  if (loading)
    return <Page className="state-page">{t("common.loading")}</Page>;
  if (error || !artifact) {
    return (
      <Page className="state-page state-error">
        {t("common.error")}: {error || t("artifact.notFound")}
      </Page>
    );
  }

  return (
    <Page className="page">
      <div className="page-header page-header-row">
        <button
          className="back-btn"
          type="button"
          onClick={() => navigate("/artifact-list")}
        >
          {t("common.back")}
        </button>
        <button className="share-btn" type="button" onClick={handleShare}>
          {t("common.share")}
        </button>
      </div>

      <div className="artifact-detail">
        <div className="artifact-hero">
          <div className="artifact-placeholder-img">{t("artifact.era")}</div>
        </div>
        <div className="artifact-info">
          <h1 className="artifact-title">{artifact.name}</h1>
          <div className="artifact-badge">{artifact.era}</div>
          <p className="artifact-description">{artifact.description}</p>
        </div>
      </div>

      <AudioGuide
        artifactId={id}
        audioGuides={artifact.audioGuides || {}}
      />
    </Page>
  );
}
