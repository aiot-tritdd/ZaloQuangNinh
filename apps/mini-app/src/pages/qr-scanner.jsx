import React, { useState } from "react";
import { scanQRCode } from "zmp-sdk/apis";
import { Page, useNavigate } from "zmp-ui";

import { useI18n } from "../i18n";
import { analytics } from "../services/analytics";

function parseArtifactId(content) {
  if (!content) return null;
  if (content.startsWith("artifact:")) return content.replace("artifact:", "").trim();
  try {
    const url = new URL(content);
    const id = url.searchParams.get("id") || url.searchParams.get("artifact");
    if (id) return id;
  } catch {
    // not a URL — treat raw content as id if it looks like one
  }
  if (/^[a-zA-Z0-9_-]{1,32}$/.test(content.trim())) return content.trim();
  return null;
}

export default function QrScannerPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState(null);

  const handleScan = async () => {
    setError(null);
    setScanning(true);
    try {
      const { content } = await scanQRCode({ type: "qr" });
      analytics.qrScan(content);

      const artifactId = parseArtifactId(content);
      if (artifactId) {
        navigate(`/artifact-detail?id=${artifactId}`);
      } else {
        setError(t("qr.notFound"));
      }
    } catch (e) {
      // error code 1001 = user cancelled — not an error
      if (e?.code !== 1001) {
        setError(t("qr.notFound"));
      }
    } finally {
      setScanning(false);
    }
  };

  return (
    <Page className="page">
      <div className="page-header page-header-row">
        <button className="back-btn" type="button" onClick={() => navigate("/")}>
          {t("common.back")}
        </button>
        <h2 className="page-title">{t("qr.title")}</h2>
        <div className="page-header-spacer" />
      </div>

      <div className="qr-container">
        <div className="qr-viewfinder">
          <div className="qr-corner qr-tl" />
          <div className="qr-corner qr-tr" />
          <div className="qr-corner qr-bl" />
          <div className="qr-corner qr-br" />
          {scanning && <div className="qr-scan-line" />}
          <div className="qr-icon">
            {scanning ? (
              <span className="qr-icon-pulse">⬛</span>
            ) : (
              <span>▣</span>
            )}
          </div>
        </div>

        <p className="qr-instructions">{t("qr.instructions")}</p>

        {error && (
          <div className="qr-error-box">
            <span>⚠ {error}</span>
          </div>
        )}

        <button
          className="btn-primary qr-btn"
          type="button"
          onClick={handleScan}
          disabled={scanning}
        >
          {scanning
            ? t("qr.scanning")
            : error
            ? t("qr.tryAgain")
            : t("qr.tapToScan")}
        </button>
      </div>
    </Page>
  );
}
