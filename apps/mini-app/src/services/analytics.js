const BASE_URL = import.meta.env?.VITE_API_URL || "http://localhost:3000";

const queue = [];
let flushTimer = null;

function flush() {
  if (!queue.length) return;
  const batch = queue.splice(0, queue.length);
  fetch(`${BASE_URL}/api/v1/analytics/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Tenant-Id": "btqn" },
    body: JSON.stringify({ events: batch }),
  }).catch(() => {});
}

function enqueue(event) {
  queue.push({ ...event, ts: Date.now() });
  clearTimeout(flushTimer);
  flushTimer = setTimeout(flush, 2000);
}

export const analytics = {
  pageView: (page, params = {}) => enqueue({ type: "page_view", page, ...params }),
  artifactView: (id) => enqueue({ type: "artifact_view", artifactId: id }),
  tourStart: (id) => enqueue({ type: "tour_start", tourId: id }),
  tourComplete: (id) => enqueue({ type: "tour_complete", tourId: id }),
  qrScan: (result) => enqueue({ type: "qr_scan", result }),
  audioPlay: (artifactId, lang) => enqueue({ type: "audio_play", artifactId, lang }),
  ticketCheckout: (amount) => enqueue({ type: "ticket_checkout", amount }),
  chatMessage: () => enqueue({ type: "chat_message" }),
  itineraryGenerate: (duration, interests) =>
    enqueue({ type: "itinerary_generate", duration, interests }),
  arTourLaunch: (tourId) => enqueue({ type: "ar_tour_launch", tourId }),
  mapView: (floor) => enqueue({ type: "map_view", floor }),
};
