import React, { useRef } from 'react';
import {
  Camera,
  Eye,
  EyeOff,
  Film,
  Music,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Sparkles,
  Square,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AudioTelemetry,
  CameraMode,
  DirectorState,
  GAG_DEFINITIONS,
  GagId,
  MOUNT_FORM_LABELS,
  MountForm,
  PatinaMode,
  SceneTheme,
  TrackPreset,
} from '../types/mv';

interface DirectorConsoleProps {
  state: DirectorState;
  telemetry: AudioTelemetry;
  isRecording: boolean;
  onTogglePlay: () => void;
  onTriggerGag: (gag: GagId) => void;
  onSelectMountForm: (form: MountForm) => void;
  onSelectTrackPreset: (preset: TrackPreset) => void;
  onUploadFile: (file: File) => void;
  onSwitchSynth: () => void;
  onUpdateState: (patch: Partial<DirectorState>) => void;
  onToggleRecord: () => void;
  onSnapshot: () => void;
  onCutoutSnapshot: () => void;
}

const MOUNT_OPTIONS: MountForm[] = ['ride_bear', 'carry_bear', 'dino_bike'];

const CAMERA_OPTIONS: { id: CameraMode; label: string }[] = [
  { id: 'auto', label: '自动卡点' },
  { id: 'classic', label: '原图机位' },
  { id: 'low_hero', label: '低仰霸气' },
  { id: 'side_drift', label: '侧拍漂移' },
  { id: 'face_closeup', label: '始皇特写' },
  { id: 'top_wall', label: '长城俯拍' },
  { id: 'orbit_chaos', label: '360°环绕' },
];

const PATINA_OPTIONS: { id: PatinaMode; label: string }[] = [
  { id: 'hd', label: '高清' },
  { id: 'retro', label: '千禧复古' },
  { id: 'vintage', label: '传世包浆' },
];

const THEME_OPTIONS: { id: SceneTheme; label: string }[] = [
  { id: 'classic', label: '经典长城' },
  { id: 'cyber', label: '赛博大秦' },
  { id: 'night', label: '极夜极光' },
];

export const DirectorConsole: React.FC<DirectorConsoleProps> = ({
  state,
  telemetry,
  isRecording,
  onTogglePlay,
  onTriggerGag,
  onSelectMountForm,
  onSelectTrackPreset,
  onUploadFile,
  onSwitchSynth,
  onUpdateState,
  onToggleRecord,
  onSnapshot,
  onCutoutSnapshot,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <>
      {state.hudMinimal && (
        <button
          className="hud-toggle-fab"
          onClick={() => onUpdateState({ hudMinimal: false })}
          title="展开鬼畜导播台 (快捷键 H)"
        >
          <Eye size={14} /> 展开导播台
        </button>
      )}

      <div className={`director-dock ${state.hudMinimal ? 'collapsed' : ''}`}>
        {/* Row 1: 8 Hardcore Kichiku Gag Pads (Keyboard 1-8) */}
        <div className="gag-grid" role="group" aria-label="鬼畜整活特效键">
          {GAG_DEFINITIONS.map((gag) => {
            const rem = state.activeGags[gag.id];
            const active = rem > 0;
            const pct = active ? Math.min(100, (rem / gag.duration) * 100) : 0;
            return (
              <button
                key={gag.id}
                className={`gag-pad ${active ? 'active' : ''}`}
                style={{ '--pad-accent': gag.accent } as React.CSSProperties}
                onClick={() => onTriggerGag(gag.id)}
                title={`${gag.label} [${gag.keyHint}] — ${gag.description}`}
              >
                <span className="gag-key">{gag.keyHint}</span>
                <span>{gag.shortLabel}</span>
                {active && <span className="gag-progress" style={{ width: `${pct}%` }} />}
              </button>
            );
          })}
        </div>

        {/* Row 2: Audio Transport, Mount Form Switcher, Local MP3 & Cutout/Record Export */}
        <div className="console-row">
          <div className="console-group">
            <button
              className="btn btn-primary"
              onClick={onTogglePlay}
              title="播放 / 暂停 (Space)"
            >
              {state.playing ? <Pause size={14} /> : <Play size={14} />}
              {state.playing ? '暂停演出' : '播放《画离弦》MV'}
            </button>

            {/* 3 Hilarious Mount Forms! */}
            <div className="segmented" title="切换大秦魔性坐骑形态 (快捷键 Q)">
              {MOUNT_OPTIONS.map((m) => (
                <button
                  key={m}
                  className={`seg-btn ${state.mountForm === m ? 'active' : ''}`}
                  onClick={() => onSelectMountForm(m)}
                  title={MOUNT_FORM_LABELS[m].desc}
                >
                  {MOUNT_FORM_LABELS[m].short}
                </button>
              ))}
            </div>

            <button
              className={`btn ${state.autoDirector ? 'btn-active' : ''}`}
              onClick={() => onUpdateState({ autoDirector: !state.autoDirector })}
              title="自动按副歌/鼓点切镜、换坐骑与触发鬼畜动作"
            >
              <Sparkles size={13} />
              自动编导 {state.autoDirector ? 'ON' : 'OFF'}
            </button>

            {/* Track Switcher: DJ嘉豪版 (2:34循环) vs 原版《画离弦》 */}
            <div className="segmented" title="一键切换内置原曲版本">
              <button
                className={`seg-btn ${telemetry.sourceMode === 'file' && state.trackPreset === 'dj' ? 'active' : ''}`}
                onClick={() => onSelectTrackPreset('dj')}
              >
                DJ嘉豪版
              </button>
              <button
                className={`seg-btn ${telemetry.sourceMode === 'file' && state.trackPreset === 'classic' ? 'active' : ''}`}
                onClick={() => onSelectTrackPreset('classic')}
              >
                原版画离弦
              </button>
            </div>

            <button
              className="btn"
              onClick={() => fileInputRef.current?.click()}
              title="拖入或选择本地 MP3/WAV，自动实时 FFT 节拍同步"
            >
              <Upload size={13} />
              导入MP3
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadFile(file);
                e.target.value = '';
              }}
            />

            {telemetry.sourceMode === 'file' && (
              <button className="btn" onClick={onSwitchSynth} title="切回内置古风 DJ 合成器">
                <Music size={13} />
                切回内置
              </button>
            )}
          </div>

          <div className="console-group">
            <button
              className="btn"
              onClick={() => onUpdateState({ muted: !state.muted })}
              title="静音/取消静音"
            >
              {state.muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>

            <button
              className={`btn btn-rec ${isRecording ? 'recording' : ''}`}
              onClick={onToggleRecord}
              title="录制含音频的 WebM 鬼畜视频"
            >
              {isRecording ? <Square size={12} /> : <Film size={13} />}
              {isRecording ? '停止导出' : '录屏 WebM'}
            </button>

            <button
              className="btn btn-active"
              onClick={onCutoutSnapshot}
              title="精细化透明背景抠图（自动紧裁 + 贴纸白边，导出透明 PNG 表情包！）"
            >
              <Scissors size={13} />
              透明抠图 PNG
            </button>

            <button className="btn" onClick={onSnapshot} title="一键导出完整场景 PNG 截图">
              <Camera size={13} />
              全屏截图
            </button>

            <button
              className="btn"
              onClick={() => onUpdateState({ hudMinimal: true })}
              title="收起导播台纯享全屏 (快捷键 H)"
            >
              <EyeOff size={13} />
              纯享
            </button>
          </div>
        </div>

        {/* Row 3: Camera Angles, Patina Shader, Scene Theme, Speed & Reverse */}
        <div className="console-row">
          <div className="console-group">
            <div className="segmented" title="机位运镜模式 (拖拽画布可自由旋转，双击重置)">
              {CAMERA_OPTIONS.map((cam) => (
                <button
                  key={cam.id}
                  className={`seg-btn ${state.cameraMode === cam.id ? 'active' : ''}`}
                  onClick={() => onUpdateState({ cameraMode: cam.id })}
                >
                  {cam.label}
                </button>
              ))}
            </div>
          </div>

          <div className="console-group">
            <div className="segmented" title="画质与电子包浆着色器">
              {PATINA_OPTIONS.map((p) => (
                <button
                  key={p.id}
                  className={`seg-btn ${state.patina === p.id ? 'active' : ''}`}
                  onClick={() => onUpdateState({ patina: p.id })}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="segmented" title="长城场景氛围">
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  className={`seg-btn ${state.theme === t.id ? 'active' : ''}`}
                  onClick={() => onUpdateState({ theme: t.id })}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <label className="speed-control" title="鬼畜变速 0.5x ~ 2.5x">
              <span>倍速</span>
              <input
                type="range"
                min={0.5}
                max={2.5}
                step={0.05}
                value={state.speed}
                onChange={(e) => onUpdateState({ speed: parseFloat(e.target.value) })}
              />
              <span className="speed-val">{state.speed.toFixed(2)}x</span>
            </label>

            <button
              className={`btn ${state.reverse ? 'btn-active' : ''}`}
              onClick={() => onUpdateState({ reverse: !state.reverse })}
              title="鬼畜倒放模式 (快捷键 R)"
            >
              <RotateCcw size={13} />
              倒放
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
