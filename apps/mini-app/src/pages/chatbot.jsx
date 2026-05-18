import React, { useEffect, useRef, useState } from "react";
import { Page, useNavigate } from "zmp-ui";

import { LANGUAGES, useI18n } from "../i18n";
import { analytics } from "../services/analytics";
import { museumApi } from "../services/api";

const QUICK_REPLIES_KEYS = ["chat.qr.hours", "chat.qr.tickets", "chat.qr.map", "chat.qr.exhibits"];

function Message({ role, text }) {
  return (
    <div className={`chat-msg chat-msg-${role}`}>
      <div className="chat-bubble">{text}</div>
    </div>
  );
}

export default function ChatbotPage() {
  const navigate = useNavigate();
  const { t, lang, setLang } = useI18n();
  const [messages, setMessages] = useState([
    { role: "bot", text: t("chat.greeting") },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [quickRepliesUsed, setQuickRepliesUsed] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  const send = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text) return;
    setInput("");
    setQuickRepliesUsed(true);
    setMessages((prev) => [...prev, { role: "user", text }]);
    setTyping(true);
    analytics.chatMessage();
    try {
      const res = await museumApi.chatMessage({ message: text, lang });
      setMessages((prev) => [...prev, { role: "bot", text: res.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: t("common.error") + ". " + t("common.retry") },
      ]);
    } finally {
      setTyping(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <Page className="page chatbot-page">
      <div className="page-header page-header-row">
        <button className="back-btn" type="button" onClick={() => navigate("/")}>
          {t("common.back")}
        </button>
        <h2 className="page-title">{t("chat.title")}</h2>
        <div className="chat-lang-switcher">
          {LANGUAGES.map(({ code, flag }) => (
            <button
              key={code}
              type="button"
              className={`lang-flag-btn${lang === code ? " active" : ""}`}
              onClick={() => setLang(code)}
              title={code.toUpperCase()}
            >
              {flag}
            </button>
          ))}
        </div>
      </div>

      <div className="chat-messages">
        {messages.map((m, i) => (
          <Message key={i} role={m.role} text={m.text} />
        ))}
        {typing && (
          <div className="chat-msg chat-msg-bot">
            <div className="chat-bubble chat-typing">
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {!quickRepliesUsed && (
        <div className="chat-quick-replies">
          {QUICK_REPLIES_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              className="chat-chip"
              onClick={() => send(t(key))}
            >
              {t(key)}
            </button>
          ))}
        </div>
      )}

      <div className="chat-input-bar">
        <textarea
          className="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder={t("chat.placeholder")}
          rows={1}
        />
        <button
          type="button"
          className="chat-send-btn"
          onClick={() => send()}
          disabled={!input.trim() || typing}
        >
          ➤
        </button>
      </div>
    </Page>
  );
}
