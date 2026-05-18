import React, { useEffect, useState } from "react";
import { getItem, setItem, showToast } from "zmp-sdk/apis";
import { Page, useNavigate } from "zmp-ui";

import { useI18n } from "../i18n";

const CONSENT_KEY = "btqn_consent_v1";

const DEFAULT_CONSENT = {
  analytics: true,
  itinerary: true,
  ble: false,
};

const CONSENT_ITEMS = [
  {
    key: "analytics",
    icon: "📊",
    labelKey: "privacy.analytics",
    descKey: "privacy.analyticsDesc",
    retentionKey: "privacy.retentionAnalytics",
  },
  {
    key: "itinerary",
    icon: "📋",
    labelKey: "privacy.itinerary",
    descKey: "privacy.itineraryDesc",
    retentionKey: "privacy.retentionItinerary",
  },
  {
    key: "ble",
    icon: "📡",
    labelKey: "privacy.ble",
    descKey: "privacy.bleDesc",
    retentionKey: "privacy.retentionBle",
  },
];

export default function PrivacySettingsPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [consent, setConsent] = useState(DEFAULT_CONSENT);
  const [showWithdrawConfirm, setShowWithdrawConfirm] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getItem({ keys: [CONSENT_KEY] })
      .then(({ [CONSENT_KEY]: saved }) => {
        if (saved) setConsent({ ...DEFAULT_CONSENT, ...JSON.parse(saved) });
      })
      .catch(() => {});
  }, []);

  const toggle = (key) => {
    setConsent((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await setItem({ key: CONSENT_KEY, value: JSON.stringify(consent) });
      await showToast({ message: t("privacy.saveSuccess"), type: "success", duration: 2000 });
    } catch {
      await showToast({ message: t("common.error"), type: "error", duration: 2000 });
    } finally {
      setSaving(false);
    }
  };

  const handleWithdraw = async () => {
    const cleared = { analytics: false, itinerary: false, ble: false };
    setConsent(cleared);
    try {
      await setItem({ key: CONSENT_KEY, value: JSON.stringify(cleared) });
      await showToast({ message: t("privacy.withdrawDone"), type: "success", duration: 2500 });
    } catch {
      await showToast({ message: t("common.error"), type: "error", duration: 2000 });
    }
    setShowWithdrawConfirm(false);
  };

  return (
    <Page className="page">
      <div className="page-header page-header-row">
        <button className="back-btn" type="button" onClick={() => navigate("/")}>
          {t("common.back")}
        </button>
        <h2 className="page-title">{t("privacy.title")}</h2>
        <div className="page-header-spacer" />
      </div>

      <div className="privacy-decree-notice">
        <span className="privacy-decree-icon">⚖️</span>
        <span>{t("privacy.decree")}</span>
      </div>

      <div className="section privacy-list">
        {CONSENT_ITEMS.map((item) => (
          <div key={item.key} className="privacy-item">
            <div className="privacy-item-header">
              <span className="privacy-item-icon">{item.icon}</span>
              <div className="privacy-item-body">
                <span className="privacy-item-label">{t(item.labelKey)}</span>
                <span className="privacy-item-desc">{t(item.descKey)}</span>
                <span className="privacy-retention">{t(item.retentionKey)}</span>
              </div>
              <button
                type="button"
                className={`privacy-toggle${consent[item.key] ? " on" : ""}`}
                onClick={() => toggle(item.key)}
                aria-checked={consent[item.key]}
                role="switch"
                aria-label={t(item.labelKey)}
              >
                <span className="privacy-toggle-thumb" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="action-bar privacy-actions">
        <button
          className="btn-primary"
          type="button"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? t("common.loading") : t("privacy.save")}
        </button>

        <button
          className="btn-text-danger"
          type="button"
          onClick={() => setShowWithdrawConfirm(true)}
        >
          {t("privacy.withdraw")}
        </button>
      </div>

      {showWithdrawConfirm && (
        <div className="modal-overlay">
          <div className="modal-card">
            <p className="modal-msg">{t("privacy.withdrawConfirm")}</p>
            <div className="modal-actions">
              <button
                className="btn-secondary"
                type="button"
                onClick={() => setShowWithdrawConfirm(false)}
              >
                {t("common.close")}
              </button>
              <button
                className="btn-danger"
                type="button"
                onClick={handleWithdraw}
              >
                {t("privacy.withdraw")}
              </button>
            </div>
          </div>
        </div>
      )}
    </Page>
  );
}
