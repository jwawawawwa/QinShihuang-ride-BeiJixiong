import { AudioTelemetry, GagId, MusicSection, TrackPreset } from '../types/mv';

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Upgraded Guofeng 4536251 progression in D minor (classic viral Douyin 《画离弦》 feel!)
// 8-bar harmonic cycle: Bb -> C -> Am -> Dm -> Gm -> C -> Am -> Dm
const BASS_ROOTS_8BAR = [34, 36, 33, 38, 31, 36, 33, 38];
const ARPEGGIO_CHORDS_8BAR = [
  [58, 62, 65, 69, 74, 77], // Bb maj7
  [60, 64, 67, 72, 76, 79], // C add9
  [57, 60, 64, 69, 72, 76], // Am7
  [62, 65, 69, 74, 77, 81], // Dm pentatonic
  [55, 58, 62, 67, 70, 74], // Gm7
  [60, 64, 67, 72, 76, 79], // C
  [57, 60, 64, 69, 72, 76], // Am
  [62, 65, 69, 74, 77, 81], // Dm
];

// Lyrical Guofeng verse (D minor pentatonic: D4=62, E4=64, F4=65, G4=67, A4=69, C5=72, D5=74, E5=76, F5=77, G5=79, A5=81)
const VERSE_MELODY: (number | null)[] = [
  // Bar 0 (Bb): yearning rising-falling Guofeng motif
  69, null, 72, null, 74, null, 77, null, 74, null, 72, null, 69, null, null, null,
  // Bar 1 (C)
  67, null, 69, null, 72, null, 76, null, 74, null, 72, null, 69, null, 67, null,
  // Bar 2 (Am)
  69, null, 72, null, 74, null, 76, null, 74, null, 72, null, 69, null, null, null,
  // Bar 3 (Dm)
  65, null, 67, null, 69, null, 74, null, 72, null, 69, null, 62, null, null, null,
  // Bar 4 (Gm)
  67, null, 70, null, 74, null, 72, null, 70, null, 69, null, 67, null, null, null,
  // Bar 5 (C)
  67, null, 69, null, 72, null, 76, null, 79, null, 76, null, 74, null, 72, null,
  // Bar 6 (Am)
  76, null, 74, null, 72, null, 69, null, 72, null, 74, null, 76, null, null, null,
  // Bar 7 (Dm)
  74, null, 72, null, 69, null, 67, null, 62, null, null, null, 69, null, 72, null,
];

// High-recognition emotional soaring 《画离弦》-style Guofeng DJ Chorus Drop (128 steps = 8 bars)
const DROP_MELODY: (number | null)[] = [
  // Bar 0 (Bb): Iconic soaring high phrase!
  77, null, 81, null, 81, null, 79, 77, 74, null, 77, null, 74, null, 72, null,
  // Bar 1 (C)
  76, null, 79, null, 79, null, 76, 74, 72, null, 74, null, 76, null, null, null,
  // Bar 2 (Am): Dramatic octave leap & fall
  81, null, 84, null, 81, null, 79, null, 76, null, 74, null, 72, null, 69, null,
  // Bar 3 (Dm)
  74, null, 77, null, 76, null, 74, null, 74, null, null, null, 72, null, 74, null,
  // Bar 4 (Gm)
  77, null, 79, null, 77, null, 74, null, 72, null, 74, null, 77, null, null, null,
  // Bar 5 (C)
  76, null, 74, null, 72, null, 76, null, 79, null, 76, null, 74, null, 72, null,
  // Bar 6 (Am)
  81, null, 79, null, 77, null, 74, null, 76, null, 74, 72, 69, null, 72, null,
  // Bar 7 (Dm): Epic turnaround resolve
  74, null, 77, null, 81, null, 77, null, 74, null, null, 74, 72, null, 69, null,
];

const KICHIKU_MELODY: (number | null)[] = [
  74, 74, null, 77, 81, null, 77, null, 76, 76, null, 74, 72, null, 69, null,
  74, null, 77, 77, 81, null, 79, 77, 74, null, 72, 74, 81, null, 77, null,
];

interface SectionMeta {
  section: MusicSection;
  label: string;
  lyrics: [string, string][];
}

const SECTION_META: Record<MusicSection, SectionMeta> = {
  idle: {
    section: 'idle',
    label: '待机 · 随时出征',
    lyrics: [['秦始皇骑北极熊 × 《画离弦》', '可切换：骑北极熊 / 扛熊跑 / 恐龙骑单车 · 支持拖入原版MP3']],
  },
  intro: {
    section: 'intro',
    label: 'INTRO · 古筝画弦',
    lyrics: [
      ['一曲画离弦 · 始皇御驾亲征', '古筝刮奏起势 · 大秦极地铁骑已就位'],
      ['断弦难续 · 但北极熊可以继续狂奔', '可随时拖入原版《画离弦》MP3 实时踩点'],
    ],
  },
  verse: {
    section: 'verse',
    label: 'VERSE · 长城巡城',
    lyrics: [
      ['秦王扫六合 · 北极熊上阵', '踏碎关山万里雪，始皇稳如老狗'],
      ['山河万里远 · 熊爪踩砖忙', '古风慢摇起拍，镜头准备起飞'],
      ['莫问何处来 · 问就是大秦黑科技', '红尘画卷配北极熊，离谱又上头'],
      ['千禧包浆味 · 越糊越对味', '支持一键「透明抠图 PNG」导表情包'],
    ],
  },
  build: {
    section: 'build',
    label: 'BUILD · 蓄力拉满',
    lyrics: [
      ['画离弦 · 鼓点加速！', '前方高能预警 · 抓紧熊毛'],
      ['3 · 2 · 1 · 大秦涡轮点火！', '全体起立 · 准备迎接副歌 DROP'],
    ],
  },
  drop: {
    section: 'drop',
    label: 'DROP · 高燃卡点！',
    lyrics: [
      ['一曲画离弦 · 始皇漂移过长城！', '北极熊秋名山车神附体 · 火星四溅'],
      ['双目射激光 · 冕旒疯狂甩飞！', '这河里吗？！但这真的太上头了'],
      ['大秦科技 · 领先世界两千年！', '低仰运镜 + 爆闪踩点 · 鬼畜拉满'],
      ['受命于天 · 既寿永昌！', '传国玉玺砸屏警告'],
    ],
  },
  kichiku_break: {
    section: 'kichiku_break',
    label: 'KICHIKU · 扛熊狂奔',
    lyrics: [
      ['反转了！秦始皇扛着北极熊狂跑！', '始皇双腿倒腾成风火轮 · 北极熊一脸懵逼'],
      ['抽搐鬼步不卡顿 · 物理引擎已放飞！', '按 [Q] 可随时在三种魔性坐骑间切换'],
    ],
  },
  ultra_drop: {
    section: 'ultra_drop',
    label: 'ULTRA · 恐龙骑单车冲锋',
    lyrics: [
      ['终极套娃！始皇骑恐龙 · 恐龙骑自行车！', '霸王龙小短手握车把猛蹬二八大杠！'],
      ['大秦千军万马 · 恐龙熊军全员冲锋！', '万里长城塞满奇观 · 史诗级鬼畜终章'],
      ['一统六国算什么 · 骑着霸王龙直冲北极圈！', '点击右下角可一键录屏 WebM 或导出透明抠图'],
      ['受命于天 · 既寿永昌 · 大秦万岁！', '无缝循环 · 整活永不停歇'],
    ],
  },
};

export interface BeatEvent {
  beatIndex: number;
  barIndex: number;
  step16: number;
  section: MusicSection;
  isBarStart: boolean;
  isDownbeat: boolean;
  isSnare: boolean;
  isSectionChange: boolean;
}

export class HuaLiXianAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private mediaDest: MediaStreamAudioDestinationNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private freqData: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(128));
  private prevSpectrum: Float32Array = new Float32Array(64);

  private sourceMode: 'synth' | 'file' = 'file';
  private trackName = '《画离弦 (DJ嘉豪版 · 2:34高潮循环)》';
  private defaultAudioUrl = '/audio/hualixian_dj.mp3';
  private playing = false;
  private muted = false;
  private speed = 1.0;
  private stutterActive = false;
  private reverseActive = false;

  // Stutter state decoupled from timeline step16 so timeline NEVER freezes!
  private stutterAnchor = 0;
  private stutterFlip = 0;

  private baseBpm = 126;
  private step16 = 0;
  private totalSteps = 36 * 16;
  private stepAccumulator = 0;
  private currentTime = 0;
  private lastSection: MusicSection = 'idle';
  private lastNotifiedBar = -1;

  // Local audio file playback
  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private fileUrl: string | null = null;
  private fileBeatCooldown = 0;
  private fileBeatCount = 0;
  private fileEnergyAvg = 0.25;

  private beatPulse = 0;
  private snarePulse = 0;
  private onBeatCallback: ((evt: BeatEvent) => void) | null = null;

  public setOnBeat(cb: (evt: BeatEvent) => void): void {
    this.onBeatCallback = cb;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.78;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.74;
      this.freqData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

      this.mediaDest = this.ctx.createMediaStreamDestination();

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      this.masterGain.connect(this.mediaDest);

      const sampleRate = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sampleRate * 1.5, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getRecordingAudioStream(): MediaStream | null {
    this.ensureContext();
    return this.mediaDest ? this.mediaDest.stream : null;
  }

  private ensureDefaultAudioElement(): void {
    const ctx = this.ensureContext();
    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.crossOrigin = 'anonymous';
      this.audioEl.loop = true;
      this.audioEl.src = this.defaultAudioUrl;
      this.mediaSource = ctx.createMediaElementSource(this.audioEl);
      if (this.masterGain) {
        this.mediaSource.connect(this.masterGain);
      }
    }
  }

  public async play(): Promise<void> {
    this.ensureContext();
    this.playing = true;
    if (this.sourceMode === 'file') {
      this.ensureDefaultAudioElement();
      if (this.audioEl) {
        this.audioEl.playbackRate = Math.max(0.5, Math.min(2.5, this.speed));
        await this.audioEl.play().catch(() => {});
      }
    }
  }

  public pause(): void {
    this.playing = false;
    if (this.sourceMode === 'file' && this.audioEl) {
      this.audioEl.pause();
    }
  }

  public async togglePlay(): Promise<boolean> {
    if (this.playing) {
      this.pause();
      return false;
    }
    await this.play();
    return true;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.78, this.ctx.currentTime, 0.02);
    }
  }

  public setSpeed(speed: number): void {
    this.speed = Math.max(0.5, Math.min(2.5, speed));
    if (this.audioEl) {
      this.audioEl.playbackRate = this.speed;
    }
  }

  public setStutter(active: boolean): void {
    if (active && !this.stutterActive) {
      this.stutterAnchor = this.step16 - (this.step16 % 2);
      this.stutterFlip = 0;
    }
    this.stutterActive = active;
  }

  public setReverse(active: boolean): void {
    this.reverseActive = active;
  }

  public switchToSynth(): void {
    if (this.audioEl) {
      this.audioEl.pause();
    }
    this.sourceMode = 'synth';
    this.trackName = '内置《画离弦》古风DJ编曲 (126 BPM)';
    this.step16 = 0;
    this.stepAccumulator = 0;
    this.currentTime = 0;
    this.lastNotifiedBar = -1;
  }

  public async selectPresetTrack(preset: TrackPreset): Promise<void> {
    this.ensureDefaultAudioElement();
    const url = preset === 'dj' ? '/audio/hualixian_dj.mp3' : '/audio/hualixian.mp3';
    this.defaultAudioUrl = url;
    if (this.audioEl) {
      this.audioEl.src = url;
      this.audioEl.currentTime = 0;
      this.audioEl.playbackRate = this.speed;
      this.sourceMode = 'file';
      this.trackName =
        preset === 'dj'
          ? '《画离弦 (DJ嘉豪版 · 2:34高潮循环)》'
          : '原版《画离弦》· 你抚琵琶奏琴弦';
      this.fileBeatCount = 0;
      this.lastNotifiedBar = -1;
      if (this.playing) {
        await this.audioEl.play().catch(() => {});
      }
    }
  }

  public async loadAudioFile(file: File): Promise<void> {
    const ctx = this.ensureContext();
    if (this.fileUrl) {
      URL.revokeObjectURL(this.fileUrl);
    }
    this.fileUrl = URL.createObjectURL(file);

    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.crossOrigin = 'anonymous';
      this.audioEl.loop = true;
      this.mediaSource = ctx.createMediaElementSource(this.audioEl);
      if (this.masterGain) {
        this.mediaSource.connect(this.masterGain);
      }
    }

    this.audioEl.src = this.fileUrl;
    this.audioEl.playbackRate = this.speed;
    this.sourceMode = 'file';
    this.trackName = `本地原曲 · ${file.name}`;
    this.fileBeatCount = 0;
    this.lastNotifiedBar = -1;
    this.playing = true;
    await this.audioEl.play().catch(() => {});
  }

  private getSectionForBar(bar: number): MusicSection {
    if (!this.playing) return 'idle';
    if (bar < 4) return 'intro';
    if (bar < 12) return 'verse';
    if (bar < 16) return 'build';
    if (bar < 24) return 'drop';
    if (bar < 28) return 'kichiku_break';
    return 'ultra_drop';
  }

  // === PROCEDURAL GUOFENG & DJ SYNTHESIS ===
  private playGuzheng(time: number, midi: number, velocity = 0.24): void {
    if (!this.ctx || !this.masterGain) return;
    const freq = midiToHz(midi);

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq * 1.005, time);
    osc1.frequency.exponentialRampToValueAtTime(freq, time + 0.022);
    osc2.frequency.setValueAtTime(freq * 2, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 8.2, time);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.4, time + 0.5);
    filter.Q.value = 3.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(velocity, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.92);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + 0.95);
    osc2.stop(time + 0.95);
  }

  private playGuzhengGlissando(time: number, ascending = true): void {
    const scale = [62, 64, 65, 69, 72, 74, 76, 77, 81, 84];
    const notes = ascending ? scale : [...scale].reverse();
    notes.forEach((n, idx) => {
      this.playGuzheng(time + idx * 0.032, n, 0.14);
    });
  }

  private playDiziOrErhu(
    time: number,
    midi: number,
    duration: number,
    mode: 'dizi' | 'erhu' | 'suona',
    velocity = 0.24
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const freq = midiToHz(midi);
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const vib = this.ctx.createOscillator();
    const vibGain = this.ctx.createGain();

    if (mode === 'dizi') {
      osc.type = 'sine';
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, time);
    } else if (mode === 'erhu') {
      osc.type = 'sawtooth';
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 1.003, time);
    } else {
      osc.type = 'sawtooth';
      osc2.type = 'square';
      osc2.frequency.setValueAtTime(freq * 0.5, time);
    }

    // Expressive Guofeng pitch bend scoop
    osc.frequency.setValueAtTime(freq * 0.94, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.055);

    vib.frequency.value = mode === 'suona' ? 6.6 : 5.6;
    vibGain.gain.value = freq * (mode === 'dizi' ? 0.012 : 0.02);
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const filter = this.ctx.createBiquadFilter();
    filter.type = mode === 'dizi' ? 'lowpass' : 'bandpass';
    filter.frequency.setValueAtTime(
      mode === 'dizi' ? 3000 : mode === 'erhu' ? 1480 : 1980,
      time
    );
    filter.Q.value = mode === 'dizi' ? 1.2 : mode === 'erhu' ? 2.5 : 1.7;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(velocity, time + 0.032);
    gain.gain.setValueAtTime(velocity * 0.88, time + Math.max(0.05, duration - 0.08));
    gain.gain.exponentialRampToValueAtTime(0.0008, time + duration + 0.06);

    const subGain = this.ctx.createGain();
    subGain.gain.value = mode === 'dizi' ? 0.22 : 0.34;

    osc.connect(filter);
    osc2.connect(subGain);
    subGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    if (mode === 'dizi' && this.noiseBuffer) {
      const breath = this.ctx.createBufferSource();
      breath.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq * 2.4;
      bp.Q.value = 6;
      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(velocity * 0.14, time);
      bg.gain.exponentialRampToValueAtTime(0.0005, time + duration);
      breath.connect(bp);
      bp.connect(bg);
      bg.connect(this.masterGain);
      breath.start(time);
      breath.stop(time + duration + 0.04);
    }

    osc.start(time);
    osc2.start(time);
    vib.start(time);
    osc.stop(time + duration + 0.08);
    osc2.stop(time + duration + 0.08);
    vib.stop(time + duration + 0.08);
  }

  private playKick(time: number, punch = 0.72): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);
    gain.gain.setValueAtTime(punch, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.3);
  }

  private playSnare(time: number, velocity = 0.36): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 1850;
    hp.Q.value = 0.9;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(velocity, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
    noise.connect(hp);
    hp.connect(gain);
    gain.connect(this.masterGain);
    noise.start(time);
    noise.stop(time + 0.18);

    const body = this.ctx.createOscillator();
    const bodyGain = this.ctx.createGain();
    body.frequency.setValueAtTime(220, time);
    body.frequency.exponentialRampToValueAtTime(115, time + 0.08);
    bodyGain.gain.setValueAtTime(velocity * 0.65, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
    body.connect(bodyGain);
    bodyGain.connect(this.masterGain);
    body.start(time);
    body.stop(time + 0.12);
  }

  private playHat(time: number, open = false, velocity = 0.13): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(velocity, time);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + (open ? 0.17 : 0.045));
    noise.connect(hp);
    hp.connect(gain);
    gain.connect(this.masterGain);
    noise.start(time);
    noise.stop(time + (open ? 0.2 : 0.06));
  }

  private playWoodblock(time: number, high = false): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(high ? 940 : 680, time);
    osc.frequency.exponentialRampToValueAtTime(high ? 720 : 520, time + 0.04);
    gain.gain.setValueAtTime(0.16, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.065);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.07);
  }

  private playDjBass(time: number, midi: number, dur: number, velocity = 0.34): void {
    if (!this.ctx || !this.masterGain) return;
    const freq = midiToHz(midi);
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, time);
    filter.frequency.exponentialRampToValueAtTime(140, time + dur);
    filter.Q.value = 3.0;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(velocity, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  public playBikeBellSfx(): void {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;
    const t = ctx.currentTime;
    // Classic 二八大杠 bicycle bell "叮铃铃!"
    [0, 0.09].forEach((off) => {
      [2150, 3220].forEach((f, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(idx === 0 ? 0.2 : 0.1, t + off);
        g.gain.exponentialRampToValueAtTime(0.0008, t + off + 0.28);
        o.connect(g);
        g.connect(this.masterGain!);
        o.start(t + off);
        o.stop(t + off + 0.3);
      });
    });
  }

  public triggerGagSfx(gag: GagId): void {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;
    const t = ctx.currentTime;

    if (gag === 'laser') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1450, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.45);
      gain.gain.setValueAtTime(0.32, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.5);
    } else if (gag === 'drift') {
      if (!this.noiseBuffer) return;
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200, t);
      bp.frequency.linearRampToValueAtTime(3400, t + 0.25);
      bp.frequency.linearRampToValueAtTime(1800, t + 0.65);
      bp.Q.value = 9;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.68);
      n.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      n.start(t);
      n.stop(t + 0.7);
    } else if (gag === 'turbo') {
      this.playKick(t, 0.85);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, t);
      osc.frequency.exponentialRampToValueAtTime(1600, t + 0.7);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.78);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.8);
    } else if (gag === 'seal') {
      this.playKick(t, 0.95);
      [196, 293, 392, 545, 712].forEach((f, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = idx % 2 === 0 ? 'triangle' : 'sine';
        o.frequency.setValueAtTime(f, t);
        o.frequency.exponentialRampToValueAtTime(f * 0.96, t + 1.1);
        g.gain.setValueAtTime(0.16 / (idx * 0.4 + 1), t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 1.2);
        o.connect(g);
        g.connect(this.masterGain!);
        o.start(t);
        o.stop(t + 1.25);
      });
      this.playSnare(t + 0.02, 0.5);
    } else if (gag === 'handstand') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, t);
      osc.frequency.exponentialRampToValueAtTime(760, t + 0.16);
      osc.frequency.exponentialRampToValueAtTime(320, t + 0.34);
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.4);
    } else if (gag === 'tassel') {
      this.playGuzhengGlissando(t, true);
    } else if (gag === 'clones') {
      [38, 45, 50].forEach((m) => {
        const o = ctx.createOscillator();
        const f = ctx.createBiquadFilter();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(midiToHz(m), t);
        f.type = 'lowpass';
        f.frequency.setValueAtTime(950, t);
        f.frequency.exponentialRampToValueAtTime(320, t + 1.1);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.22, t + 0.12);
        g.gain.exponentialRampToValueAtTime(0.001, t + 1.15);
        o.connect(f);
        f.connect(g);
        g.connect(this.masterGain!);
        o.start(t);
        o.stop(t + 1.2);
      });
    }
  }

  private triggerSynthStep(timelineStep: number, soundedStep: number): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + 0.015;

    // Audio synthesis uses soundedStep (allowing crisp 16th-note stutter repeats!)
    const sBar = Math.floor(soundedStep / 16);
    const sInBar = soundedStep % 16;
    const sBeatInBar = Math.floor(sInBar / 4);
    const sIn128 = soundedStep % 128;
    const sIn32 = soundedStep % 32;
    const sSection = this.getSectionForBar(sBar);
    const chordIdx = sBar % 8;
    const arp = ARPEGGIO_CHORDS_8BAR[chordIdx];
    const bassRoot = BASS_ROOTS_8BAR[chordIdx];
    const stepDur = 60 / (this.baseBpm * this.speed) / 4;

    const isDownbeat = sInBar % 4 === 0;
    const isSnare = sInBar === 4 || sInBar === 12;

    // Sweeping Guzheng glissando on Intro start & right before Drop!
    if ((sBar === 0 && sInBar === 0) || (sBar === 15 && sInBar === 12) || (sBar === 27 && sInBar === 12)) {
      this.playGuzhengGlissando(now, true);
    }

    // 1. Guzheng accompaniment
    if (sSection === 'intro' || sSection === 'verse') {
      if (sInBar % 2 === 0) {
        const note = arp[(sInBar / 2) % arp.length];
        this.playGuzheng(now, note, sSection === 'intro' ? 0.23 : 0.17);
      }
    } else if (sSection === 'build') {
      const note = arp[sInBar % arp.length] + (sBar % 2 === 1 ? 12 : 0);
      this.playGuzheng(now, note, 0.2);
    } else if (sSection === 'drop' || sSection === 'ultra_drop') {
      if (sInBar % 2 === 0) {
        const note = arp[(sInBar / 2 + chordIdx) % arp.length];
        this.playGuzheng(now, note, 0.16);
      }
    }

    // 2. Expressive Guofeng Melodies (Dizi / Erhu / Suona)
    if (sSection === 'intro') {
      if (sInBar === 0) {
        this.playDiziOrErhu(now, sBar % 2 === 0 ? 74 : 77, stepDur * 8, 'dizi', 0.21);
      } else if (sInBar === 8) {
        this.playDiziOrErhu(now, sBar % 2 === 0 ? 72 : 74, stepDur * 7, 'erhu', 0.17);
      }
    } else if (sSection === 'verse') {
      const m = VERSE_MELODY[sIn128];
      if (m !== null) {
        this.playDiziOrErhu(now, m, stepDur * 3.4, 'dizi', 0.23);
      }
    } else if (sSection === 'build') {
      if (sInBar % 4 === 0) {
        const climb = 69 + Math.min(12, (sBar - 12) * 3 + sBeatInBar);
        this.playDiziOrErhu(now, climb, stepDur * 3.2, 'erhu', 0.23);
      }
    } else if (sSection === 'drop' || sSection === 'ultra_drop') {
      const m = DROP_MELODY[sIn128];
      if (m !== null) {
        const leadMode = sSection === 'ultra_drop' ? 'suona' : 'erhu';
        this.playDiziOrErhu(now, m, stepDur * 2.9, leadMode, 0.23);
        if (sSection === 'ultra_drop') {
          this.playDiziOrErhu(now, m - 12, stepDur * 2.6, 'dizi', 0.13);
        }
      }
    } else if (sSection === 'kichiku_break') {
      const m = KICHIKU_MELODY[sIn32];
      if (m !== null) {
        this.playDiziOrErhu(now, m, stepDur * 1.4, 'suona', 0.24);
      }
    }

    // 3. Drums & DJ Bassline
    if (sSection === 'intro') {
      if (sInBar === 0 || sInBar === 10) this.playKick(now, 0.45);
      if (sInBar === 8) this.playWoodblock(now, true);
    } else if (sSection === 'verse') {
      if (isDownbeat) this.playKick(now, 0.68);
      if (isSnare) this.playSnare(now, 0.25);
      if (sInBar % 2 === 1) this.playHat(now, false, 0.08);
      if (sInBar === 6 || sInBar === 14) this.playWoodblock(now, sInBar === 14);
      if (sInBar % 4 === 2) this.playDjBass(now, bassRoot, stepDur * 2, 0.26);
    } else if (sSection === 'build') {
      const barsIntoBuild = sBar - 12;
      if (barsIntoBuild < 2 && sInBar % 4 === 0) {
        this.playKick(now, 0.65);
        this.playSnare(now, 0.28);
      } else if (barsIntoBuild === 2 && sInBar % 2 === 0) {
        this.playSnare(now, 0.32);
      } else if (barsIntoBuild === 3) {
        this.playSnare(now, 0.26 + sInBar * 0.015);
      }
      if (sInBar % 4 === 0) this.playDjBass(now, bassRoot + barsIntoBuild, stepDur * 3, 0.28);
    } else if (sSection === 'drop' || sSection === 'ultra_drop') {
      if (isDownbeat) this.playKick(now, 0.86);
      if (isSnare) this.playSnare(now, 0.42);
      if (sSection === 'ultra_drop') {
        this.playHat(now, sInBar % 4 === 2, sInBar % 2 === 0 ? 0.14 : 0.09);
      } else if (sInBar % 2 === 1) {
        this.playHat(now, sInBar % 4 === 3, 0.12);
      }
      if (sInBar % 4 === 2 || (sSection === 'ultra_drop' && sInBar % 4 === 3)) {
        this.playDjBass(now, bassRoot + (sInBar % 8 === 6 ? 12 : 0), stepDur * 1.8, 0.36);
      }
    } else if (sSection === 'kichiku_break') {
      if (sInBar === 0 || sInBar === 3 || sInBar === 6 || sInBar === 10) this.playKick(now, 0.78);
      if (sInBar === 4 || sInBar === 12 || sInBar === 15) this.playSnare(now, 0.4);
      if (sInBar % 2 === 0) this.playWoodblock(now, sInBar % 4 === 0);
      if (sInBar % 4 === 0) this.playDjBass(now, bassRoot + 12, stepDur * 1.5, 0.3);
    }

    if (isDownbeat || (sSection === 'kichiku_break' && sInBar === 6)) {
      this.beatPulse = 1.0;
    }
    if (isSnare) {
      this.snarePulse = 1.0;
    }

    // IMPORTANT: Beat choreography & bar transitions ALWAYS use monotonic timelineStep (NEVER stuck in stutter!)
    const tBar = Math.floor(timelineStep / 16);
    const tInBar = timelineStep % 16;
    const tSection = this.getSectionForBar(tBar);
    const tIsDownbeat = tInBar % 4 === 0;
    const tIsSnare = tInBar === 4 || tInBar === 12;
    const isNewBar = tInBar === 0 && tBar !== this.lastNotifiedBar;
    if (isNewBar) {
      this.lastNotifiedBar = tBar;
    }
    const isSectionChange = tSection !== this.lastSection;
    this.lastSection = tSection;

    if (this.onBeatCallback && (tIsDownbeat || tIsSnare || isSectionChange || isNewBar)) {
      this.onBeatCallback({
        beatIndex: Math.floor(timelineStep / 4),
        barIndex: tBar,
        step16: timelineStep,
        section: tSection,
        isBarStart: isNewBar,
        isDownbeat: tIsDownbeat,
        isSnare: tIsSnare,
        isSectionChange,
      });
    }
  }

  public update(dt: number): AudioTelemetry {
    const safeDt = Math.min(dt, 0.08);
    this.beatPulse = Math.max(0, this.beatPulse - safeDt * 4.8);
    this.snarePulse = Math.max(0, this.snarePulse - safeDt * 5.6);

    let bar = Math.floor(this.step16 / 16);
    let beatIndex = Math.floor(this.step16 / 4);
    let section: MusicSection = this.playing ? this.getSectionForBar(bar) : 'idle';
    let duration = (this.totalSteps * 60) / (this.baseBpm * 4);

    if (this.playing && this.sourceMode === 'synth') {
      const effectiveBpm = this.baseBpm * this.speed;
      const stepDuration = 60 / effectiveBpm / 4;
      this.stepAccumulator += safeDt;

      while (this.stepAccumulator >= stepDuration) {
        this.stepAccumulator -= stepDuration;

        // Compute sounded step (micro-repeats cleanly during stutter) while timeline step16 ALWAYS advances!
        let soundedStep = this.step16;
        if (this.stutterActive) {
          soundedStep = (this.stutterAnchor + (this.stutterFlip % 2)) % this.totalSteps;
          this.stutterFlip += 1;
        }

        this.triggerSynthStep(this.step16, soundedStep);

        if (this.reverseActive) {
          this.step16 = (this.step16 - 1 + this.totalSteps) % this.totalSteps;
        } else {
          this.step16 = (this.step16 + 1) % this.totalSteps;
        }
      }
      this.currentTime = (this.step16 * 60) / (this.baseBpm * 4);
      bar = Math.floor(this.step16 / 16);
      beatIndex = Math.floor(this.step16 / 4);
      section = this.getSectionForBar(bar);
    }

    // FFT Spectral Analysis
    let bass = 0;
    let mid = 0;
    let treble = 0;
    const spectrum = new Array<number>(16).fill(0);

    if (this.analyser) {
      this.analyser.getByteFrequencyData(this.freqData);
      const binCount = this.freqData.length;

      let bassSum = 0;
      for (let i = 0; i < 10; i++) bassSum += this.freqData[i];
      bass = Math.min(1, bassSum / (10 * 215));

      let midSum = 0;
      for (let i = 10; i < 42; i++) midSum += this.freqData[i];
      mid = Math.min(1, midSum / (32 * 185));

      let trebSum = 0;
      for (let i = 42; i < Math.min(100, binCount); i++) trebSum += this.freqData[i];
      treble = Math.min(1, trebSum / (58 * 145));

      const stride = Math.max(1, Math.floor(64 / 16));
      for (let b = 0; b < 16; b++) {
        let sum = 0;
        for (let k = 0; k < stride; k++) {
          sum += this.freqData[b * stride + k] ?? 0;
        }
        spectrum[b] = Math.min(1, sum / (stride * 220));
      }

      if (this.playing && this.sourceMode === 'file' && this.audioEl) {
        this.currentTime = this.audioEl.currentTime || 0;
        duration =
          Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 0
            ? this.audioEl.duration
            : 180;

        let flux = 0;
        for (let i = 0; i < 24; i++) {
          const val = this.freqData[i] / 255;
          const diff = val - this.prevSpectrum[i];
          if (diff > 0) flux += diff;
          this.prevSpectrum[i] = val;
        }
        flux /= 24;

        const energyNow = bass * 0.6 + mid * 0.3 + treble * 0.1;
        this.fileEnergyAvg = this.fileEnergyAvg * 0.96 + energyNow * 0.04;
        this.fileBeatCooldown = Math.max(0, this.fileBeatCooldown - safeDt);

        if (
          (flux > 0.085 || bass > Math.max(0.55, this.fileEnergyAvg * 1.45)) &&
          this.fileBeatCooldown <= 0
        ) {
          this.beatPulse = 1.0;
          this.fileBeatCooldown = 0.28 / this.speed;
          this.fileBeatCount += 1;
          bar = Math.floor(this.fileBeatCount / 4);
          beatIndex = this.fileBeatCount;

          // Cycle through high-energy MV sections smoothly on the real 《画离弦》 track!
          const cycleBar = bar % 12;
          if (cycleBar < 3) {
            section = 'verse';
          } else if (cycleBar < 6) {
            section = 'drop';
          } else if (cycleBar < 8) {
            section = 'kichiku_break';
          } else {
            section = 'ultra_drop';
          }
          const isNewBar = this.fileBeatCount % 4 === 0 && bar !== this.lastNotifiedBar;
          if (isNewBar) this.lastNotifiedBar = bar;
          const isSectionChange = section !== this.lastSection;
          this.lastSection = section;

          if (this.onBeatCallback) {
            this.onBeatCallback({
              beatIndex: this.fileBeatCount,
              barIndex: bar,
              step16: this.fileBeatCount * 4,
              section,
              isBarStart: isNewBar,
              isDownbeat: true,
              isSnare: this.fileBeatCount % 2 === 1,
              isSectionChange,
            });
          }
        } else {
          section = this.lastSection === 'idle' ? 'verse' : this.lastSection;
          bar = Math.floor(this.fileBeatCount / 4);
          beatIndex = this.fileBeatCount;
        }
      }
    }

    const meta = SECTION_META[section];
    const lyricIdx = Math.floor(bar / 2) % meta.lyrics.length;
    const [currentLyric, subLyric] = meta.lyrics[lyricIdx];
    const energy = Math.min(1, bass * 0.5 + mid * 0.35 + treble * 0.15 + this.beatPulse * 0.2);

    return {
      playing: this.playing,
      currentTime: this.currentTime,
      duration,
      bpm: Math.round(this.baseBpm * this.speed),
      beatIndex,
      barIndex: bar,
      step16: this.step16,
      beatPulse: this.beatPulse,
      snarePulse: this.snarePulse,
      bass,
      mid,
      treble,
      energy,
      section,
      sectionLabel: meta.label,
      currentLyric,
      subLyric,
      sourceMode: this.sourceMode,
      trackName: this.trackName,
      spectrum,
    };
  }

  public dispose(): void {
    this.pause();
    if (this.fileUrl) URL.revokeObjectURL(this.fileUrl);
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
