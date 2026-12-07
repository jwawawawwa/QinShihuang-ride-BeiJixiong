export type SceneTheme = 'classic' | 'cyber' | 'night';

export type PatinaMode = 'hd' | 'retro' | 'vintage';

export type MountForm = 'ride_bear' | 'carry_bear' | 'dino_bike';

export type TrackPreset = 'dj' | 'classic';

export type CameraMode =
  | 'auto'
  | 'classic'
  | 'low_hero'
  | 'side_drift'
  | 'dutch_pump'
  | 'top_wall'
  | 'face_closeup'
  | 'orbit_chaos';

export type GagId =
  | 'laser'
  | 'drift'
  | 'turbo'
  | 'handstand'
  | 'seal'
  | 'tassel'
  | 'clones';

export type MusicSection =
  | 'idle'
  | 'intro'
  | 'verse'
  | 'build'
  | 'drop'
  | 'kichiku_break'
  | 'ultra_drop';

export interface ActiveGagsState {
  laser: number;
  drift: number;
  turbo: number;
  handstand: number;
  seal: number;
  tassel: number;
  clones: number;
}

export interface DirectorState {
  playing: boolean;
  speed: number;
  reverse: boolean;
  autoDirector: boolean;
  patina: PatinaMode;
  theme: SceneTheme;
  mountForm: MountForm;
  trackPreset: TrackPreset;
  cameraMode: CameraMode;
  muted: boolean;
  hudMinimal: boolean;
  activeGags: ActiveGagsState;
}

export interface AudioTelemetry {
  playing: boolean;
  currentTime: number;
  duration: number;
  bpm: number;
  beatIndex: number;
  barIndex: number;
  step16: number;
  beatPulse: number;
  snarePulse: number;
  bass: number;
  mid: number;
  treble: number;
  energy: number;
  section: MusicSection;
  sectionLabel: string;
  currentLyric: string;
  subLyric: string;
  sourceMode: 'synth' | 'file';
  trackName: string;
  spectrum: number[];
}

export interface GagDefinition {
  id: GagId;
  keyHint: string;
  label: string;
  shortLabel: string;
  duration: number;
  accent: string;
  description: string;
}

export const MOUNT_FORM_LABELS: Record<MountForm, { label: string; short: string; desc: string }> = {
  ride_bear: {
    label: '始皇骑北极熊',
    short: '骑北极熊',
    desc: '经典千禧名场面：秦始皇策熊狂奔万里长城',
  },
  carry_bear: {
    label: '始皇扛熊狂奔',
    short: '扛熊狂奔',
    desc: '身份反转！秦始皇双腿倒腾如风火轮，头顶扛着懵逼北极熊狂跑',
  },
  dino_bike: {
    label: '始皇骑恐龙·恐龙骑单车',
    short: '恐龙骑单车',
    desc: '终极套娃！霸王龙小短手握车把猛蹬二八大杠，始皇坐龙背挥剑！',
  },
};

export const GAG_DEFINITIONS: GagDefinition[] = [
  {
    id: 'laser',
    keyHint: '1',
    label: '始皇激光眼',
    shortLabel: '激光眼',
    duration: 4.2,
    accent: '#ff385c',
    description: '双目爆射大秦红金死光，镜头剧震',
  },
  {
    id: 'drift',
    keyHint: '2',
    label: '长城漂移',
    shortLabel: '秋名漂移',
    duration: 4.5,
    accent: '#38bdf8',
    description: '长城砖道 45° 侧滑排水渠过弯 + 火星四溅',
  },
  {
    id: 'turbo',
    keyHint: '3',
    label: '涡轮起飞',
    shortLabel: '涡轮起飞',
    duration: 5.0,
    accent: '#f97316',
    description: '双喷口蓝橙尾焰点火，贴长城超音速低空飞行',
  },
  {
    id: 'handstand',
    keyHint: '4',
    label: '倒立鬼步',
    shortLabel: '倒立鬼步',
    duration: 4.2,
    accent: '#a855f7',
    description: '全员反重力倒立/翘头鬼步，始皇岿然不动',
  },
  {
    id: 'seal',
    keyHint: '5',
    label: '玉玺砸屏',
    shortLabel: '玉玺砸屏',
    duration: 3.2,
    accent: '#eab308',
    description: '传国玉玺直砸镜头碎屏，红印“既寿永昌”',
  },
  {
    id: 'tassel',
    keyHint: '6',
    label: '冕旒甩飞',
    shortLabel: '冕旒狂甩',
    duration: 3.8,
    accent: '#f43f5e',
    description: '十二旒珠帘电风扇级暴走甩飞 + 始皇鬼畜摇头',
  },
  {
    id: 'clones',
    keyHint: '7',
    label: '大秦千军',
    shortLabel: '千军冲锋',
    duration: 7.5,
    accent: '#22d3ee',
    description: '召唤北极熊+恐龙单车全员影分身列阵长城狂飙',
  },
];

export const INITIAL_ACTIVE_GAGS: ActiveGagsState = {
  laser: 0,
  drift: 0,
  turbo: 0,
  handstand: 0,
  seal: 0,
  tassel: 0,
  clones: 0,
};

export const INITIAL_TELEMETRY: AudioTelemetry = {
  playing: false,
  currentTime: 0,
  duration: 68.57,
  bpm: 126,
  beatIndex: 0,
  barIndex: 0,
  step16: 0,
  beatPulse: 0,
  snarePulse: 0,
  bass: 0,
  mid: 0,
  treble: 0,
  energy: 0,
  section: 'idle',
  sectionLabel: '待机 · 随时出征',
  currentLyric: '秦始皇骑北极熊 × 《画离弦》',
  subLyric: '支持切形态：骑北极熊 / 扛熊跑 / 恐龙骑单车 · 按 1-7 整活',
  sourceMode: 'file',
  trackName: '《画离弦 (DJ嘉豪版 · 2:34高潮循环)》',
  spectrum: new Array(16).fill(0),
};
