import React, { useEffect, useRef, useState } from "react";
import { showToast } from "zmp-sdk/apis";
import { Page, useNavigate } from "zmp-ui";

import { useI18n } from "../i18n";
import { analytics } from "../services/analytics";
import { museumApi } from "../services/api";

const TICKET_TYPES = [
  { key: "adult", price: 50000, labelKey: "ticket.adult" },
  { key: "student", price: 25000, labelKey: "ticket.student" },
  { key: "child", price: 0, labelKey: "ticket.child" },
];

const QR_POLL_INTERVAL = 3000;
const QR_EXPIRY_SECONDS = 300;

function fmtVnd(n) {
  if (n === 0) return "—";
  return n.toLocaleString("vi-VN") + "₫";
}

function QrBankingSheet({ order, onSuccess, onClose, t }) {
  const [timeLeft, setTimeLeft] = useState(QR_EXPIRY_SECONDS);
  const [expired, setExpired] = useState(false);
  const pollRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          setExpired(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    pollRef.current = setInterval(async () => {
      try {
        const status = await museumApi.getOrderStatus(order.orderId);
        if (status?.paid) {
          clearInterval(pollRef.current);
          clearInterval(timerRef.current);
          onSuccess();
        }
      } catch {
        // keep polling
      }
    }, QR_POLL_INTERVAL);

    return () => {
      clearInterval(pollRef.current);
      clearInterval(timerRef.current);
    };
  }, [order.orderId, onSuccess]);

  const mins = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const secs = String(timeLeft % 60).padStart(2, "0");

  return (
    <div className="modal-overlay">
      <div className="modal-card qr-banking-sheet">
        <div className="qr-sheet-header">
          <span className="qr-sheet-title">{t("ticket.qrCode")}</span>
          <button className="back-btn qr-sheet-close" type="button" onClick={onClose}>
            {t("common.close")}
          </button>
        </div>

        {expired ? (
          <div className="qr-expired-msg">
            <p>⏰ {t("ticket.qrExpired")}</p>
            <button className="btn-primary" type="button" onClick={onClose}>
              {t("ticket.qrRefresh")}
            </button>
          </div>
        ) : (
          <>
            <div className="qr-banking-code-box">
              {order.qrDataUrl ? (
                <img src={order.qrDataUrl} alt="QR Banking" className="qr-banking-img" />
              ) : (
                <div className="qr-banking-placeholder">
                  <span className="qr-banking-amount">{fmtVnd(order.total)}</span>
                  <div className="qr-mock-grid">
                    {[...Array(9)].map((_, i) => (
                      <div key={i} className="qr-mock-cell" style={{ opacity: Math.random() > 0.5 ? 1 : 0 }} />
                    ))}
                  </div>
                </div>
              )}
            </div>
            <p className="qr-waiting-text">
              {t("ticket.qrWaiting")}
            </p>
            <p className="qr-expiry-text">
              {t("ticket.qrExpiry")}: <strong>{mins}:{secs}</strong>
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export default function TicketsPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [qty, setQty] = useState({ adult: 1, student: 0, child: 0 });
  const [paying, setPaying] = useState(false);
  const [ticketTypes, setTicketTypes] = useState(TICKET_TYPES);
  const [qrOrder, setQrOrder] = useState(null);

  useEffect(() => {
    museumApi.getTicketTypes().then((types) => {
      if (types?.length) setTicketTypes(types);
    }).catch(() => {});
  }, []);

  const total = ticketTypes.reduce(
    (sum, type) => sum + (qty[type.key] || 0) * (type.price || 0),
    0
  );

  const changeQty = (key, delta) => {
    setQty((prev) => ({
      ...prev,
      [key]: Math.max(0, (prev[key] || 0) + delta),
    }));
  };

  const handlePay = async (method) => {
    if (total === 0 && Object.values(qty).every((q) => q === 0)) return;
    setPaying(true);
    analytics.ticketCheckout(total);
    try {
      const order = await museumApi.createTicketOrder({ qty, total, method });
      if (method === "zalo") {
        const { payment } = await import("zmp-sdk/apis");
        await payment({ appTransId: order.appTransId, token: order.zpToken });
        await showToast({ message: t("ticket.paySuccess"), type: "success", duration: 3000 });
        navigate("/");
      } else if (method === "vnpay") {
        window.open(order.vnpayUrl, "_blank");
      } else if (method === "qr") {
        setQrOrder({ ...order, total });
      }
    } catch (e) {
      await showToast({ message: t("common.error") + ": " + (e.message || ""), type: "error", duration: 2500 });
    } finally {
      setPaying(false);
    }
  };

  const handleQrSuccess = async () => {
    setQrOrder(null);
    await showToast({ message: t("ticket.paySuccess"), type: "success", duration: 3000 });
    navigate("/");
  };

  return (
    <Page className="page">
      <div className="page-header page-header-row">
        <button className="back-btn" type="button" onClick={() => navigate("/")}>
          {t("common.back")}
        </button>
        <h2 className="page-title">{t("ticket.title")}</h2>
        <div className="page-header-spacer" />
      </div>

      <div className="section ticket-list">
        {ticketTypes.map((type) => (
          <div key={type.key} className="ticket-row">
            <div className="ticket-info">
              <span className="ticket-label">{t(type.labelKey)}</span>
              <span className="ticket-price">
                {type.price === 0 ? t("ticket.free") : fmtVnd(type.price)}
              </span>
            </div>
            <div className="ticket-qty-ctrl">
              <button
                type="button"
                className="qty-btn"
                onClick={() => changeQty(type.key, -1)}
                disabled={!qty[type.key]}
              >
                −
              </button>
              <span className="qty-value">{qty[type.key] || 0}</span>
              <button
                type="button"
                className="qty-btn"
                onClick={() => changeQty(type.key, 1)}
              >
                +
              </button>
            </div>
          </div>
        ))}

        <div className="ticket-total-row">
          <span className="ticket-total-label">{t("ticket.total")}</span>
          <span className="ticket-total-value">{fmtVnd(total)}</span>
        </div>
      </div>

      <div className="action-bar ticket-actions">
        <button
          className="btn-primary btn-zalopay"
          type="button"
          onClick={() => handlePay("zalo")}
          disabled={paying || total === 0}
        >
          {t("ticket.payZalo")}
        </button>
        <button
          className="btn-secondary btn-vnpay"
          type="button"
          onClick={() => handlePay("vnpay")}
          disabled={paying || total === 0}
        >
          {t("ticket.payVnpay")}
        </button>
        <button
          className="btn-secondary btn-qrbank"
          type="button"
          onClick={() => handlePay("qr")}
          disabled={paying || total === 0}
        >
          🏦 {t("ticket.payQr")}
        </button>
      </div>

      {qrOrder && (
        <QrBankingSheet
          order={qrOrder}
          onSuccess={handleQrSuccess}
          onClose={() => setQrOrder(null)}
          t={t}
        />
      )}
    </Page>
  );
}
