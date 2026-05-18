import React, { useEffect, useRef, useState } from "react";

import { LANGUAGES, useI18n } from "../i18n";
import { analytics } from "../services/analytics";

const SPEEDS = [0.75, 1, 1.25, 1.5];

function formatTime(s) {
  if (!s || isNaN(s)) return "0:00";
  const m = Math.floor(s / 60);
  const sec = String(Math.floor(s % 60)).padStart(2, "0");
  return `${m}:${sec}`;
}

export default function AudioGuide({ artifactId, audioGuides = {} }) {
  const { t, lang } = useI18n();
  const audioRef = useRef(null);
  const [selectedLang, setSelectedLang] = useState(lang);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const [speed, setSpeed] = useState(1);

  const audioUrl = audioGuides[selectedLang];
  const hasAny = Object.keys(audioGuides).length > 0;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setProgress(audio.currentTime);
    const onDur = () => setDuration(audio.duration);
    const onEnd = () => setPlaying(false);
    const onWait = () => setWaiting(true);
    const onReady = () => setWaiting(false);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("durationchange", onDur);
    audio.addEventListener("ended", onEnd);
    audio.addEventListener("waiting", onWait);
    audio.addEventListener("canplay", onReady);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("durationchange", onDur);
      audio.removeEventListener("ended", onEnd);
      audio.removeEventListener("waiting", onWait);
      audio.removeEventListener("canplay", onReady);
    };
  }, [audioUrl]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed]);

  const switchLang = (code) => {
    if (audioRef.current) audioRef.current.pause();
    setSelectedLang(code);
    setPlaying(false);
    setProgress(0);
    setDuration(0);
  };

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio.playbackRate = speed;
      audio.play().then(() => {
        setPlaying(true);
        analytics.audioPlay(artifactId, selectedLang);
      }).catch(() => {});
    }
  };

  const handleSeek = (e) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * duration;
  };

  if (!hasAny) {
    return (
      <div className="audio-guide audio-empty">
        <span className="audio-empty-icon">🎧</span>
        <span className="audio-empty-text">{t("audio.unavailable")}</span>
      </div>
    );
  }

  return (
    <div className="audio-guide">
      {audioUrl && <audio ref={audioRef} src={audioUrl} preload="metadata" />}

      <div className="audio-header">
        <span className="audio-label">🎧 {t("audio.title")}</span>
        <div className="audio-langs">
          {LANGUAGES.map(({ code, flag }) => (
            <button
              key={code}
              type="button"
              className={`audio-lang-btn${selectedLang === code ? " active" : ""}`}
              onClick={() => switchLang(code)}
              title={code.toUpperCase()}
            >
              {flag}
            </button>
          ))}
        </div>
      </div>

      {audioUrl ? (
        <>
          <div className="audio-player">
            <button
              type="button"
              className="audio-play-btn"
              onClick={togglePlay}
              disabled={waiting}
              aria-label={playing ? t("audio.pause") : t("audio.play")}
            >
              {waiting ? "⏳" : playing ? "⏸" : "▶"}
            </button>

            <div className="audio-progress-wrap">
              <div
                className="audio-progress-track"
                onClick={handleSeek}
                role="slider"
                aria-valuemin={0}
                aria-valuemax={duration || 0}
                aria-valuenow={progress}
              >
                <div
                  className="audio-progress-fill"
                  style={{ width: duration ? `${(progress / duration) * 100}%` : "0%" }}
                />
              </div>
              <div className="audio-time-row">
                <span>{formatTime(progress)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>
          </div>

          <div className="audio-speed-row">
            <span className="audio-speed-label">{t("audio.speed")}</span>
            <div className="audio-speed-btns">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`audio-speed-btn${speed === s ? " active" : ""}`}
                  onClick={() => setSpeed(s)}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        <p className="audio-lang-missing">{t("audio.unavailable")}</p>
      )}
    </div>
  );
}
