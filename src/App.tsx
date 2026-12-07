import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Upload } from 'lucide-react';
import {
  AudioTelemetry,
  DirectorState,
  GAG_DEFINITIONS,
  GagId,
  INITIAL_ACTIVE_GAGS,
  INITIAL_TELEMETRY,
  MOUNT_FORM_LABELS,
  MountForm,
  TrackPreset,
} from './types/mv';
import { BeatEvent, HuaLiXianAudioEngine } from './audio/huaLiXianEngine';
import { QinBearStage } from './scene/QinBearStage';
import { KichikuHudOverlay } from './components/KichikuHudOverlay';
import { DirectorConsole } from './components/DirectorConsole';
import {
  exportPngSnapshot,
  exportTransparentCutoutPng,
  MvRecorder,
} from './utils/exporter';

const INITIAL_STATE: DirectorState = {
  playing: false,
  speed: 1.0,
  reverse: false,
  autoDirector: true,
  patina: 'retro',
  theme: 'classic',
  mountForm: 'ride_bear',
  trackPreset: 'dj',
  cameraMode: 'auto',
  muted: false,
  hudMinimal: false,
  activeGags: { ...INITIAL_ACTIVE_GAGS },
};

const MOUNT_CYCLE: MountForm[] = ['ride_bear', 'carry_bear', 'dino_bike'];

export const App: React.FC = () => {
  const stageHostRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<QinBearStage | null>(null);
  const audioRef = useRef<HuaLiXianAudioEngine | null>(null);
  const recorderRef = useRef<MvRecorder>(new MvRecorder());
  const lastAutoBarRef = useRef<number>(-1);

  const [state, setState] = useState<DirectorState>(INITIAL_STATE);
  const stateRef = useRef<DirectorState>(INITIAL_STATE);

  const [telemetry, setTelemetry] = useState<AudioTelemetry>(INITIAL_TELEMETRY);
  const telemetryRef = useRef<AudioTelemetry>(INITIAL_TELEMETRY);

  const [hasStartedOnce, setHasStartedOnce] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const updateState = useCallback((patch: Partial<DirectorState>) => {
    setState((prev) => {
      const next = { ...prev, ...patch };
      stateRef.current = next;
      return next;
    });
  }, []);

  const selectMountForm = useCallback(
    (form: MountForm, silent = false) => {
      updateState({ mountForm: form });
      if (!silent) {
        if (form === 'dino_bike') {
          audioRef.current?.playBikeBellSfx();
        } else if (form === 'carry_bear') {
          audioRef.current?.triggerGagSfx('handstand');
        }
        showToast(`切换形态：${MOUNT_FORM_LABELS[form].label}`);
      }
    },
    [updateState, showToast]
  );

  const triggerGag = useCallback((gag: GagId, silent = false) => {
    const def = GAG_DEFINITIONS.find((g) => g.id === gag);
    if (!def) return;

    setState((prev) => {
      const next: DirectorState = {
        ...prev,
        activeGags: {
          ...prev.activeGags,
          [gag]: def.duration,
        },
      };
      stateRef.current = next;
      return next;
    });

    stageRef.current?.notifyGagTrigger(gag);
    if (!silent) {
      audioRef.current?.triggerGagSfx(gag);
    }
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.setMuted(state.muted);
    audio.setSpeed(state.speed);
    audio.setReverse(state.reverse);
  }, [state.muted, state.speed, state.reverse]);

  useEffect(() => {
    if (!isRecording) {
      setRecordSeconds(0);
      return;
    }
    const id = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [isRecording]);

  useEffect(() => {
    const host = stageHostRef.current;
    if (!host) return;

    const stage = new QinBearStage(host);
    const audio = new HuaLiXianAudioEngine();
    stageRef.current = stage;
    audioRef.current = audio;

    // Auto-Director beat choreography (strictly deduplicated per bar so stutter can NEVER loop!)
    audio.setOnBeat((evt: BeatEvent) => {
      const cur = stateRef.current;
      if (!cur.autoDirector) return;

      stage.onBeatCut(evt.section, evt.barIndex, evt.isBarStart, evt.isSectionChange);

      if (!evt.isBarStart || evt.barIndex === lastAutoBarRef.current) return;
      lastAutoBarRef.current = evt.barIndex;

      if (evt.section === 'intro' && evt.barIndex === 0) {
        updateState({ mountForm: 'ride_bear' });
      } else if (evt.section === 'build' && evt.barIndex % 2 === 1) {
        triggerGag('tassel', true);
      } else if (evt.section === 'drop') {
        const dropCycle = evt.barIndex % 4;
        if (dropCycle === 0) {
          triggerGag('drift', true);
          triggerGag('laser', true);
        } else if (dropCycle === 1) {
          triggerGag('turbo', true);
        } else if (dropCycle === 2) {
          triggerGag('seal', false);
          triggerGag('tassel', true);
        } else {
          triggerGag('drift', true);
          triggerGag('tassel', true);
        }
      } else if (evt.section === 'kichiku_break') {
        // Auto-switch to 始皇扛熊狂奔 during Kichiku Break!
        if (evt.barIndex === 24 || evt.barIndex % 12 === 6) {
          updateState({ mountForm: 'carry_bear' });
          audio.triggerGagSfx('handstand');
        }
        if (evt.barIndex % 2 === 1) {
          triggerGag('tassel', true);
        }
      } else if (evt.section === 'ultra_drop') {
        // Auto-switch to 始皇骑恐龙·恐龙骑自行车 on Ultra Drop!!
        if (evt.barIndex === 28 || evt.barIndex % 12 === 8) {
          updateState({ mountForm: 'dino_bike' });
          audio.playBikeBellSfx();
        }
        const cycle = evt.barIndex % 4;
        if (cycle === 0) {
          triggerGag('clones', false);
          triggerGag('turbo', true);
        } else if (cycle === 1) {
          triggerGag('laser', true);
          triggerGag('drift', true);
        } else if (cycle === 2) {
          triggerGag('seal', false);
          triggerGag('clones', true);
        } else {
          triggerGag('tassel', true);
          triggerGag('laser', true);
        }
      }
    });

    const onResize = () => stage.resize();
    window.addEventListener('resize', onResize);

    let lastTs = performance.now();
    let uiFlushTimer = 0;
    let rafId = 0;

    const frame = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      const curState = stateRef.current;
      let gagsChanged = false;
      const nextGags = { ...curState.activeGags };
      (Object.keys(nextGags) as GagId[]).forEach((k) => {
        if (nextGags[k] > 0) {
          nextGags[k] = Math.max(0, nextGags[k] - dt);
          gagsChanged = true;
        }
      });
      if (gagsChanged) {
        stateRef.current = { ...curState, activeGags: nextGags };
      }

      const nextTelemetry = audio.update(dt);
      telemetryRef.current = nextTelemetry;

      stage.update(dt, stateRef.current, nextTelemetry);

      uiFlushTimer += dt;
      if (uiFlushTimer >= 1 / 30) {
        uiFlushTimer = 0;
        setTelemetry(nextTelemetry);
        if (gagsChanged) {
          setState(stateRef.current);
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      recorderRef.current.stop();
      audio.dispose();
      stage.dispose();
    };
  }, [triggerGag, updateState]);

  const handleTogglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    const nowPlaying = await audio.togglePlay();
    setHasStartedOnce(true);
    updateState({ playing: nowPlaying });
  }, [updateState]);

  const handleUploadFile = useCallback(
    async (file: File) => {
      const audio = audioRef.current;
      if (!audio) return;
      try {
        await audio.loadAudioFile(file);
        lastAutoBarRef.current = -1;
        setHasStartedOnce(true);
        updateState({ playing: true });
        showToast(`已载入原曲：${file.name}（实时 FFT 卡点同步已开启）`);
      } catch {
        showToast('音频载入失败，请尝试 MP3 / WAV / OGG 文件');
      }
    },
    [updateState, showToast]
  );

  const handleSelectTrackPreset = useCallback(
    async (preset: TrackPreset) => {
      updateState({ trackPreset: preset });
      await audioRef.current?.selectPresetTrack(preset);
      showToast(
        preset === 'dj'
          ? '已切换：《画离弦 (DJ嘉豪版 · 2:34高潮循环)》'
          : '已切换：原版《画离弦》'
      );
    },
    [updateState, showToast]
  );

  const handleSwitchSynth = useCallback(() => {
    lastAutoBarRef.current = -1;
    audioRef.current?.switchToSynth();
    showToast('已切换回内置《画离弦》古风 DJ 合成引擎');
  }, [showToast]);

  const handleToggleRecord = useCallback(() => {
    const stage = stageRef.current;
    const audio = audioRef.current;
    if (!stage || !audio) return;

    if (recorderRef.current.active) {
      recorderRef.current.stop();
      setIsRecording(false);
      return;
    }

    const ok = recorderRef.current.start(
      stage.renderer.domElement,
      audio.getRecordingAudioStream(),
      () => stateRef.current,
      () => telemetryRef.current,
      (kb) => {
        setIsRecording(false);
        showToast(`WebM 鬼畜视频已导出 (${kb} KB)`);
      }
    );
    if (ok) {
      setIsRecording(true);
      showToast('开始录制 WebM（含 3D + 歌词 + 音频）… 再次点击停止导出');
    } else {
      showToast('当前浏览器不支持 MediaRecorder 录屏');
    }
  }, [showToast]);

  const handleSnapshot = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    exportPngSnapshot(stage.renderer.domElement, stateRef.current, telemetryRef.current);
    showToast('已保存完整场景 PNG 截图');
  }, [showToast]);

  const handleCutoutSnapshot = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const cutoutCanvas = stage.captureTransparentCutoutCanvas(true);
    exportTransparentCutoutPng(cutoutCanvas, stateRef.current.mountForm);
    showToast(`已导出透明背景精细抠图 PNG（${MOUNT_FORM_LABELS[stateRef.current.mountForm].short}）`);
  }, [showToast]);

  // Global keyboard shortcuts: Space, 1-8, Q (cycle mount form), R (reverse), H (minimal)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        void handleTogglePlay();
      } else if (e.key >= '1' && e.key <= '7') {
        const idx = parseInt(e.key, 10) - 1;
        const gag = GAG_DEFINITIONS[idx];
        if (gag) triggerGag(gag.id);
      } else if (e.key.toLowerCase() === 'q') {
        const idx = MOUNT_CYCLE.indexOf(stateRef.current.mountForm);
        const nextForm = MOUNT_CYCLE[(idx + 1) % MOUNT_CYCLE.length];
        selectMountForm(nextForm);
      } else if (e.key.toLowerCase() === 'r') {
        updateState({ reverse: !stateRef.current.reverse });
      } else if (e.key.toLowerCase() === 'h') {
        updateState({ hudMinimal: !stateRef.current.hudMinimal });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, triggerGag, selectMountForm, updateState]);

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };
  const onDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget === e.target) setDragOver(false);
  };
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('audio/')) {
      void handleUploadFile(file);
    } else if (file) {
      showToast('请拖入音频文件（MP3 / WAV / OGG / M4A）');
    }
  };

  return (
    <div
      className="app-shell"
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <div className="stage-container" ref={stageHostRef} />

      <KichikuHudOverlay
        state={state}
        telemetry={telemetry}
        isRecording={isRecording}
        recordSeconds={recordSeconds}
      />

      {!hasStartedOnce && (
        <div className="start-cta-backdrop">
          <div className="start-cta-card">
            <h1>秦始皇骑北极熊 × 《画离弦》</h1>
            <p>
              新增三大鬼畜坐骑形态：<strong>骑北极熊 / 扛熊狂奔 / 始皇骑恐龙·恐龙骑二八大杠</strong>（按 <strong>Q</strong> 随时切换）！
              支持拖入本地原版《画离弦》MP3 实时卡点，以及一键<strong>透明背景精细抠图 PNG</strong> 导出！
            </p>
            <button className="start-cta-btn" onClick={() => void handleTogglePlay()}>
              <Play size={18} fill="currentColor" />
              始皇出征 · 播放高燃卡点 MV
            </button>
          </div>
        </div>
      )}

      {dragOver && (
        <div className="audio-drop-overlay">
          <Upload size={48} color="#f5c451" />
          <h2>松手导入《画离弦》本地音频</h2>
          <p style={{ color: '#e3d6be' }}>将自动启用实时 Web Audio FFT 节拍检测驱动 3D 鬼畜卡点</p>
        </div>
      )}

      {toast && <div className="toast-banner">{toast}</div>}

      <DirectorConsole
        state={state}
        telemetry={telemetry}
        isRecording={isRecording}
        onTogglePlay={() => void handleTogglePlay()}
        onTriggerGag={(gag) => triggerGag(gag)}
        onSelectMountForm={(f) => selectMountForm(f)}
        onSelectTrackPreset={(p) => void handleSelectTrackPreset(p)}
        onUploadFile={(f) => void handleUploadFile(f)}
        onSwitchSynth={handleSwitchSynth}
        onUpdateState={updateState}
        onToggleRecord={handleToggleRecord}
        onSnapshot={handleSnapshot}
        onCutoutSnapshot={handleCutoutSnapshot}
      />
    </div>
  );
};

export default App;
