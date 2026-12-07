import { AudioTelemetry, DirectorState, MountForm } from '../types/mv';

function drawCompositeFrame(
  ctx: CanvasRenderingContext2D,
  webglCanvas: HTMLCanvasElement,
  width: number,
  height: number,
  state: DirectorState,
  telemetry: AudioTelemetry
): void {
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(webglCanvas, 0, 0, width, height);

  ctx.save();
  ctx.fillStyle = 'rgba(180, 18, 34, 0.88)';
  ctx.strokeStyle = '#f5c451';
  ctx.lineWidth = 2;
  ctx.fillRect(20, 20, 34, 34);
  ctx.strokeRect(20, 20, 34, 34);
  ctx.fillStyle = '#fff2cc';
  ctx.font = '900 20px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('秦', 37, 38);

  ctx.textAlign = 'left';
  ctx.font = '700 16px "Noto Serif SC", serif';
  ctx.fillStyle = '#ffe8a3';
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 8;
  ctx.fillText('秦始皇骑北极熊 × 《画离弦》', 64, 38);
  ctx.restore();

  if (state.activeGags.seal > 0) {
    const alpha = Math.min(1, state.activeGags.seal / 0.8);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(width * 0.5, height * 0.44);
    ctx.rotate(-0.12);
    const sz = Math.min(width, height) * 0.34;
    ctx.fillStyle = 'rgba(190, 18, 36, 0.88)';
    ctx.strokeStyle = '#ffe494';
    ctx.lineWidth = 6;
    ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
    ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
    ctx.fillStyle = '#fff2cc';
    ctx.font = `900 ${Math.round(sz * 0.19)}px "Noto Serif SC", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('受命于天', 0, -sz * 0.16);
    ctx.fillText('既寿永昌', 0, sz * 0.16);
    ctx.restore();
  }

  ctx.save();
  const fontSize = Math.round(Math.max(22, Math.min(48, width * 0.036)));
  ctx.font = `900 ${fontSize}px "Noto Serif SC", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(38, 6, 12, 0.92)';
  ctx.strokeText(telemetry.currentLyric, width * 0.5, height - 38);
  ctx.fillStyle = '#ffe89e';
  ctx.fillText(telemetry.currentLyric, width * 0.5, height - 38);
  ctx.restore();
}

export function exportPngSnapshot(
  webglCanvas: HTMLCanvasElement,
  state: DirectorState,
  telemetry: AudioTelemetry
): void {
  const w = webglCanvas.width || 1280;
  const h = webglCanvas.height || 720;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return;

  drawCompositeFrame(ctx, webglCanvas, w, h, state, telemetry);

  const link = document.createElement('a');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  link.download = `qin-${state.mountForm}-${state.patina}-${stamp}.png`;
  link.href = out.toDataURL('image/png');
  link.click();
}

export function exportTransparentCutoutPng(
  cutoutCanvas: HTMLCanvasElement,
  mountForm: MountForm
): void {
  const link = document.createElement('a');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  link.download = `qin-cutout-${mountForm}-${stamp}.png`;
  link.href = cutoutCanvas.toDataURL('image/png');
  link.click();
}

export class MvRecorder {
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private compCanvas: HTMLCanvasElement | null = null;
  private compCtx: CanvasRenderingContext2D | null = null;
  private rafId: number | null = null;
  public active = false;

  public start(
    webglCanvas: HTMLCanvasElement,
    audioStream: MediaStream | null,
    getState: () => DirectorState,
    getTelemetry: () => AudioTelemetry,
    onDone: (sizeKb: number) => void
  ): boolean {
    if (this.active || typeof MediaRecorder === 'undefined') return false;

    const w = Math.min(1280, webglCanvas.width || 1280);
    const h = Math.min(720, webglCanvas.height || 720);
    this.compCanvas = document.createElement('canvas');
    this.compCanvas.width = w;
    this.compCanvas.height = h;
    this.compCtx = this.compCanvas.getContext('2d');
    if (!this.compCtx) return false;

    const pump = () => {
      if (!this.active || !this.compCtx) return;
      drawCompositeFrame(this.compCtx, webglCanvas, w, h, getState(), getTelemetry());
      this.rafId = requestAnimationFrame(pump);
    };

    this.active = true;
    pump();

    const videoStream = this.compCanvas.captureStream(30);
    const combined = new MediaStream();
    videoStream.getVideoTracks().forEach((t) => combined.addTrack(t));
    if (audioStream) {
      audioStream.getAudioTracks().forEach((t) => combined.addTrack(t));
    }

    const mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

    this.chunks = [];
    this.recorder = new MediaRecorder(
      combined,
      mimeType ? { mimeType, videoBitsPerSecond: 4_500_000 } : undefined
    );

    this.recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) this.chunks.push(ev.data);
    };

    this.recorder.onstop = () => {
      const blob = new Blob(this.chunks, { type: mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      a.href = url;
      a.download = `qin-polar-bear-mv-${stamp}.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      onDone(Math.round(blob.size / 1024));
    };

    this.recorder.start(250);
    return true;
  }

  public stop(): void {
    this.active = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.recorder && this.recorder.state !== 'inactive') {
      this.recorder.stop();
    }
    this.recorder = null;
  }
}
