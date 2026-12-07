import React from 'react';
import {
  AudioTelemetry,
  DirectorState,
  GAG_DEFINITIONS,
  MOUNT_FORM_LABELS,
} from '../types/mv';

interface KichikuHudOverlayProps {
  state: DirectorState;
  telemetry: AudioTelemetry;
  isRecording: boolean;
  recordSeconds: number;
}

export const KichikuHudOverlay: React.FC<KichikuHudOverlayProps> = ({
  state,
  telemetry,
  isRecording,
  recordSeconds,
}) => {
  const isHot =
    telemetry.section === 'drop' ||
    telemetry.section === 'ultra_drop' ||
    telemetry.section === 'kichiku_break';

  const activeGagsList = GAG_DEFINITIONS.filter((g) => state.activeGags[g.id] > 0);
  const sealRemaining = state.activeGags.seal;
  const sealVisible = sealRemaining > 0;
  const sealOpacity = sealVisible ? Math.min(1, sealRemaining / 0.8) : 0;

  const lyricScale = 1 + telemetry.beatPulse * (isHot ? 0.1 : 0.04);

  const patinaLabel =
    state.patina === 'hd'
      ? 'HD高清'
      : state.patina === 'retro'
      ? '千禧复古'
      : '传世包浆 15FPS';

  const formInfo = MOUNT_FORM_LABELS[state.mountForm];

  return (
    <div className="hud-layer" aria-hidden="true">
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1280 720"
        preserveAspectRatio="none"
        style={{ position: 'absolute', inset: 0, opacity: isHot ? 0.85 : 0.38 }}
      >
        <defs>
          <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f5c451" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#ff385c" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#f5c451" stopOpacity="0.9" />
          </linearGradient>
        </defs>
        <path
          d="M 24 68 L 24 24 L 84 24 M 1196 24 L 1256 24 L 1256 68"
          fill="none"
          stroke="url(#goldGrad)"
          strokeWidth={isHot ? 3.5 : 2}
        />
        {isHot && (
          <g opacity={0.45 + telemetry.beatPulse * 0.5}>
            <path d="M 18 300 L 42 360 L 18 420" fill="none" stroke="#ff385c" strokeWidth="5" />
            <path d="M 1262 300 L 1238 360 L 1262 420" fill="none" stroke="#ff385c" strokeWidth="5" />
          </g>
        )}
      </svg>

      {/* Top Bar */}
      <div className="hud-top-bar">
        <div className="brand-pill">
          <div className="brand-seal">秦</div>
          <div>
            <div className="brand-title">{formInfo.label} · 画离弦</div>
            <div className="brand-sub">
              {patinaLabel} · {state.speed.toFixed(2)}x{state.reverse ? ' · 倒放' : ''} · Bar {telemetry.barIndex + 1}/36
            </div>
          </div>
        </div>

        <div className="telemetry-pill">
          {isRecording && (
            <span className="rec-badge">
              ● REC {String(Math.floor(recordSeconds / 60)).padStart(2, '0')}:
              {String(recordSeconds % 60).padStart(2, '0')}
            </span>
          )}

          <span
            className={`section-badge ${isHot ? 'hot' : ''}`}
            style={{ transform: `scale(${1 + telemetry.beatPulse * 0.08})` }}
          >
            {telemetry.sectionLabel}
          </span>

          <span className="brand-sub" style={{ color: '#ffe8a3' }}>
            {telemetry.bpm} BPM
          </span>

          <svg className="spectrum-svg" viewBox="0 0 80 22">
            {telemetry.spectrum.map((val, idx) => {
              const h = Math.max(2, val * 20);
              return (
                <rect
                  key={idx}
                  x={idx * 5}
                  y={22 - h}
                  width={3.2}
                  height={h}
                  rx={1}
                  fill={isHot ? (idx % 2 === 0 ? '#ff385c' : '#f5c451') : '#f5c451'}
                  opacity={0.7 + val * 0.3}
                />
              );
            })}
          </svg>
        </div>
      </div>

      {/* Active Gag Callout Badges */}
      {activeGagsList.length > 0 && (
        <div className="active-gag-stack">
          {activeGagsList.map((gag) => (
            <div
              key={gag.id}
              className="active-gag-chip"
              style={{ '--chip-color': gag.accent } as React.CSSProperties}
            >
              <span>⚡ {gag.label}</span>
              <span style={{ opacity: 0.72, fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }}>
                {state.activeGags[gag.id].toFixed(1)}s
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Giant Jade Seal Smash + Shattered Screen Cracks SVG */}
      {sealVisible && (
        <div className="seal-smash-overlay" style={{ opacity: sealOpacity }}>
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 1280 720"
            preserveAspectRatio="none"
            style={{ position: 'absolute', inset: 0 }}
          >
            <g stroke="rgba(255,248,230,0.72)" strokeWidth="2.4" fill="none">
              <path d="M 640 310 L 420 110 L 210 50" />
              <path d="M 640 310 L 890 120 L 1140 70" />
              <path d="M 640 310 L 980 390 L 1240 500" />
              <path d="M 640 310 L 760 560 L 820 710" />
              <path d="M 640 310 L 340 500 L 90 640" />
              <path d="M 640 310 L 260 290 L 40 240" />
              <path d="M 480 190 L 580 150 L 710 180 L 810 270 L 770 420 L 540 460 L 430 360 Z" opacity="0.55" />
            </g>
          </svg>

          <div className="seal-stamp-box">
            <svg width="260" height="260" viewBox="0 0 260 260">
              <defs>
                <filter id="sealRough">
                  <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" result="noise" />
                  <feDisplacementMap in="SourceGraphic" in2="noise" scale="3" />
                </filter>
              </defs>
              <g filter="url(#sealRough)">
                <rect
                  x="16"
                  y="16"
                  width="228"
                  height="228"
                  rx="14"
                  fill="rgba(190, 18, 36, 0.88)"
                  stroke="#ffe494"
                  strokeWidth="8"
                />
                <rect
                  x="30"
                  y="30"
                  width="200"
                  height="200"
                  rx="6"
                  fill="none"
                  stroke="#fff0c2"
                  strokeWidth="3"
                />
                <text
                  x="130"
                  y="98"
                  textAnchor="middle"
                  fill="#fff2cc"
                  fontFamily="'Noto Serif SC', serif"
                  fontWeight="900"
                  fontSize="44"
                  letterSpacing="8"
                >
                  受命于天
                </text>
                <text
                  x="130"
                  y="158"
                  textAnchor="middle"
                  fill="#fff2cc"
                  fontFamily="'Noto Serif SC', serif"
                  fontWeight="900"
                  fontSize="44"
                  letterSpacing="8"
                >
                  既寿永昌
                </text>
                <text
                  x="130"
                  y="206"
                  textAnchor="middle"
                  fill="#ffd269"
                  fontFamily="'Noto Serif SC', serif"
                  fontWeight="700"
                  fontSize="18"
                  letterSpacing="6"
                >
                  大秦北极军团特印
                </text>
              </g>
            </svg>
          </div>
        </div>
      )}

      {/* Beat-Reactive Kinetic Lyrics */}
      <div className={`lyric-stage ${state.hudMinimal ? 'minimal' : ''}`}>
        <div className="lyric-main" style={{ transform: `scale(${lyricScale.toFixed(3)})` }}>
          {telemetry.currentLyric}
        </div>
        <div className="lyric-sub">{telemetry.subLyric}</div>
      </div>
    </div>
  );
};
