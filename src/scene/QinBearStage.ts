import * as THREE from 'three';
import {
  AudioTelemetry,
  CameraMode,
  DirectorState,
  GagId,
  MountForm,
  PatinaMode,
  SceneTheme,
} from '../types/mv';
import { createSceneTextures } from './textures';
import {
  createGreatWallEnvironment,
  createQinBearRider,
  GreatWallEnv,
  QinBearRig,
} from './buildModels';
import { PatinaPostProcessor } from './patinaPostProcess';

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  kind: 'spark' | 'smoke' | 'flame';
}

const AUTO_CAM_POOL: Exclude<CameraMode, 'auto'>[] = [
  'classic',
  'low_hero',
  'side_drift',
  'dutch_pump',
  'face_closeup',
  'top_wall',
  'orbit_chaos',
];

const CLONE_OFFSETS: [number, number, number][] = [
  [-2.8, 0, -3.6],
  [2.8, 0, -3.6],
  [-2.0, 0, -7.6],
  [2.0, 0, -7.6],
  [-3.2, 0, -11.4],
  [0, 0, -12.0],
  [3.2, 0, -11.4],
  [-2.4, 0, -16.0],
  [2.4, 0, -16.0],
  [0, 0, -19.5],
];

export class QinBearStage {
  private container: HTMLElement;
  public renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private post: PatinaPostProcessor;

  private env: GreatWallEnv;
  private hero: QinBearRig;
  private clones: QinBearRig[] = [];
  private cloneContainer: THREE.Group;

  private ambientLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.PointLight;
  private laserLight: THREE.PointLight;

  private particles: Particle[] = [];
  private particleGroup: THREE.Group;
  private sparkGeo = new THREE.BoxGeometry(0.14, 0.14, 0.35);
  private smokeGeo = new THREE.SphereGeometry(0.28, 6, 6);

  private currentTheme: SceneTheme = 'classic';
  private currentPatina: PatinaMode = 'retro';

  private simTime = 0;
  private wallScroll = 0;
  private autoCamTarget: Exclude<CameraMode, 'auto'> = 'classic';
  private camPosCurrent = new THREE.Vector3(-4.2, 4.2, 7.4);
  private camLookCurrent = new THREE.Vector3(0.1, 2.2, -0.5);
  private cameraShake = 0;
  private flashPulse = 0;
  private invertPulse = 0;
  private vintageHoldTimer = 0;

  private dragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private userYawOffset = 0;
  private userPitchOffset = 0;

  constructor(container: HTMLElement) {
    this.container = container;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.BasicShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 240);
    this.camera.position.copy(this.camPosCurrent);

    this.post = new PatinaPostProcessor(width, height);
    this.post.setPatinaMode(this.currentPatina);

    this.ambientLight = new THREE.HemisphereLight(0xf3f1e8, 0x4b5342, 1.08);
    this.scene.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight(0xfff7e2, 1.18);
    this.sunLight.position.set(14, 24, 16);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 60;
    const d = 14;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.PointLight(0xff2a5f, 0, 26);
    this.rimLight.position.set(0, 6, -5);
    this.scene.add(this.rimLight);

    this.laserLight = new THREE.PointLight(0xff2244, 0, 18);
    this.scene.add(this.laserLight);

    const textures = createSceneTextures();
    this.env = createGreatWallEnvironment(textures);
    this.scene.add(this.env.root);
    this.env.applyTheme(this.currentTheme, this.scene);

    this.hero = createQinBearRider(textures, false);
    this.scene.add(this.hero.root);

    this.cloneContainer = new THREE.Group();
    this.cloneContainer.visible = false;
    this.scene.add(this.cloneContainer);

    for (let i = 0; i < CLONE_OFFSETS.length; i++) {
      const clone = createQinBearRider(textures, true);
      const [ox, oy, oz] = CLONE_OFFSETS[i];
      clone.root.position.set(ox, oy, oz);
      const scale = 0.84 + (i % 3) * 0.06;
      clone.root.scale.setScalar(scale);
      this.cloneContainer.add(clone.root);
      this.clones.push(clone);
    }

    this.particleGroup = new THREE.Group();
    this.scene.add(this.particleGroup);

    this.bindPointerEvents();
  }

  private bindPointerEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('dblclick', this.onDoubleClick);
  }

  private onPointerDown = (e: PointerEvent) => {
    this.dragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.dragging) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.userYawOffset += dx * 0.0065;
    this.userPitchOffset = Math.max(-0.45, Math.min(0.65, this.userPitchOffset + dy * 0.005));
  };

  private onPointerUp = () => {
    this.dragging = false;
  };

  private onDoubleClick = () => {
    this.userYawOffset = 0;
    this.userPitchOffset = 0;
  };

  public resize(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.post.setSize(width, height);
  }

  public notifyGagTrigger(gag: GagId): void {
    if (gag === 'seal') {
      this.cameraShake = 1.45;
      this.flashPulse = 0.92;
    } else if (gag === 'laser') {
      this.cameraShake = Math.max(this.cameraShake, 0.55);
      this.flashPulse = Math.max(this.flashPulse, 0.35);
    } else if (gag === 'turbo') {
      this.cameraShake = Math.max(this.cameraShake, 0.65);
      this.flashPulse = Math.max(this.flashPulse, 0.45);
    } else if (gag === 'clones') {
      this.flashPulse = Math.max(this.flashPulse, 0.4);
      this.cameraShake = Math.max(this.cameraShake, 0.6);
    }
  }

  public onBeatCut(
    section: AudioTelemetry['section'],
    barIndex: number,
    isBarStart: boolean,
    isSectionChange: boolean
  ): void {
    // Punchy beat-synced screen shake on EVERY track & EVERY section!
    const isHighEnergy = section === 'drop' || section === 'ultra_drop' || section === 'kichiku_break';
    this.cameraShake = Math.max(this.cameraShake, isHighEnergy ? 0.44 : 0.28);

    if (section === 'drop' || section === 'ultra_drop') {
      if (isBarStart) {
        this.flashPulse = Math.max(this.flashPulse, 0.25);
        const idx = (barIndex + (section === 'ultra_drop' ? 2 : 0)) % AUTO_CAM_POOL.length;
        this.autoCamTarget = AUTO_CAM_POOL[idx];
      }
      if (section === 'ultra_drop' && barIndex % 2 === 1 && isBarStart) {
        this.invertPulse = 0.55;
      }
    } else if (section === 'kichiku_break') {
      this.autoCamTarget = barIndex % 2 === 0 ? 'side_drift' : 'classic';
    } else if (section === 'build' && isBarStart) {
      this.autoCamTarget = barIndex % 2 === 0 ? 'low_hero' : 'orbit_chaos';
    } else if (isSectionChange || (isBarStart && barIndex % 2 === 0)) {
      const calmAngles: Exclude<CameraMode, 'auto'>[] = ['classic', 'side_drift', 'low_hero', 'top_wall'];
      this.autoCamTarget = calmAngles[barIndex % calmAngles.length];
    }
  }

  /**
   * Precision Transparent-Background Cutout PNG Capture (精细化透明背景抠图!)
   * Isolates ONLY the Hero Character rig on pure alpha=0 transparent canvas,
   * auto-crops tightly around the character bounding box, and optionally adds
   * a crisp die-cut sticker outline so the PNG is ready for stickers/memes/video overlays!
   */
  public captureTransparentCutoutCanvas(withStickerOutline = true): HTMLCanvasElement {
    const prevBg = this.scene.background;
    const prevFog = this.scene.fog;
    const prevEnvVis = this.env.root.visible;
    const prevClonesVis = this.cloneContainer.visible;
    const prevParticlesVis = this.particleGroup.visible;
    const prevClearAlpha = this.renderer.getClearAlpha();
    const prevClearColor = new THREE.Color();
    this.renderer.getClearColor(prevClearColor);

    // Isolate Hero character only on pure transparent background!
    this.scene.background = null;
    this.scene.fog = null;
    this.env.root.visible = false;
    this.cloneContainer.visible = false;
    this.particleGroup.visible = false;

    this.renderer.setRenderTarget(null);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.clear(true, true, true);
    this.renderer.render(this.scene, this.camera);

    const src = this.renderer.domElement;
    const sw = src.width;
    const sh = src.height;

    const rawCanvas = document.createElement('canvas');
    rawCanvas.width = sw;
    rawCanvas.height = sh;
    const rctx = rawCanvas.getContext('2d')!;
    rctx.drawImage(src, 0, 0);

    // Restore live scene immediately!
    this.scene.background = prevBg;
    this.scene.fog = prevFog;
    this.env.root.visible = prevEnvVis;
    this.cloneContainer.visible = prevClonesVis;
    this.particleGroup.visible = prevParticlesVis;
    this.renderer.setClearColor(prevClearColor, prevClearAlpha);

    // Find tight non-transparent bounding box for precision cutout cropping
    const imgData = rctx.getImageData(0, 0, sw, sh);
    const data = imgData.data;
    let minX = sw;
    let minY = sh;
    let maxX = 0;
    let maxY = 0;
    let found = false;

    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const a = data[(y * sw + x) * 4 + 3];
        if (a > 12) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          found = true;
        }
      }
    }

    if (!found) {
      return rawCanvas;
    }

    const pad = 28;
    const cw = Math.min(sw, maxX - minX + 1 + pad * 2);
    const ch = Math.min(sh, maxY - minY + 1 + pad * 2);
    const out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    const octx = out.getContext('2d')!;

    // Optional clean white die-cut sticker border around the character silhouette!
    if (withStickerOutline) {
      const silCanvas = document.createElement('canvas');
      silCanvas.width = cw;
      silCanvas.height = ch;
      const sctx = silCanvas.getContext('2d')!;
      sctx.drawImage(rawCanvas, minX, minY, maxX - minX + 1, maxY - minY + 1, pad, pad, maxX - minX + 1, maxY - minY + 1);
      sctx.globalCompositeOperation = 'source-in';
      sctx.fillStyle = '#fff9e6';
      sctx.fillRect(0, 0, cw, ch);

      const offsets = [
        [-4, 0], [4, 0], [0, -4], [0, 4],
        [-3, -3], [3, -3], [-3, 3], [3, 3],
      ];
      for (const [ox, oy] of offsets) {
        octx.drawImage(silCanvas, ox, oy);
      }
    }

    // Draw crisp foreground character cutout on top
    octx.drawImage(
      rawCanvas,
      minX,
      minY,
      maxX - minX + 1,
      maxY - minY + 1,
      pad,
      pad,
      maxX - minX + 1,
      maxY - minY + 1
    );

    return out;
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    kind: Particle['kind']
  ): void {
    if (this.particles.length > 90) return;
    let color = 0xffb703;
    let geo: THREE.BufferGeometry = this.sparkGeo;
    if (kind === 'smoke') {
      color = 0xe8eef5;
      geo = this.smokeGeo;
    } else if (kind === 'flame') {
      color = Math.random() > 0.45 ? 0xff5a1f : 0x38e8ff;
      geo = this.smokeGeo;
    }
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: kind === 'smoke' ? 0.55 : 0.95,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    this.particleGroup.add(mesh);
    this.particles.push({
      mesh,
      vx,
      vy,
      vz,
      life: 0,
      maxLife: kind === 'spark' ? 0.42 : 0.58,
      kind,
    });
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particleGroup.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      const ratio = p.life / p.maxLife;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      if (p.kind === 'spark') {
        p.vy -= 14 * dt;
      } else if (p.kind === 'smoke') {
        p.mesh.scale.setScalar(1 + ratio * 2.1);
      } else {
        p.mesh.scale.setScalar(1.2 - ratio * 0.8);
      }
      (p.mesh.material as THREE.MeshBasicMaterial).opacity =
        (p.kind === 'smoke' ? 0.5 : 0.95) * (1 - ratio);
    }
  }

  private animateRider(
    rig: QinBearRig,
    form: MountForm,
    phase: number,
    state: DirectorState,
    telemetry: AudioTelemetry,
    isHero: boolean,
    cloneIdx = 0
  ): void {
    const gags = state.activeGags;
    const laserOn = gags.laser > 0;
    const driftOn = gags.drift > 0;
    const turboOn = gags.turbo > 0;
    const handstandOn = gags.handstand > 0;
    const tasselOn = gags.tassel > 0;
    const beat = telemetry.beatPulse;
    const hot = telemetry.section === 'drop' || telemetry.section === 'ultra_drop';
    const gallop = phase * 9.5 + cloneIdx * 0.7;

    // Shared root drift / turbo / handstand motion
    const targetDriftX = isHero && driftOn ? Math.sin(phase * 3.1) * 1.75 : 0;
    if (isHero) {
      rig.motionGroup.position.x = THREE.MathUtils.lerp(rig.motionGroup.position.x, targetDriftX, 0.14);
    }
    const targetYaw = driftOn
      ? Math.cos(phase * 3.1) * 0.78 + 0.55
      : handstandOn && state.reverse
      ? Math.PI
      : 0;
    rig.motionGroup.rotation.y = THREE.MathUtils.lerp(rig.motionGroup.rotation.y, targetYaw, 0.18);

    const baseLiftY = turboOn
      ? 2.15 + Math.sin(phase * 6 + cloneIdx) * 0.32
      : Math.abs(Math.sin(gallop)) * 0.2 + beat * 0.12;
    rig.motionGroup.position.y = THREE.MathUtils.lerp(rig.motionGroup.position.y, baseLiftY, 0.22);

    const targetRoll = driftOn
      ? -0.32 * Math.sign(Math.cos(phase * 3.1) + 0.1)
      : turboOn
      ? Math.sin(phase * 3.6 + cloneIdx) * 0.26
      : Math.cos(gallop) * 0.04;
    rig.motionGroup.rotation.z = THREE.MathUtils.lerp(rig.motionGroup.rotation.z, targetRoll, 0.18);

    // Toggle active mount sub-assemblies
    const showBear = form === 'ride_bear' || form === 'carry_bear';
    const showDinoBike = form === 'dino_bike';
    rig.bearGroup.visible = showBear;
    rig.dinoBikeGroup.visible = showDinoBike;

    // ===============================================================
    // FORM A: 始皇骑北极熊 (ride_bear)
    // ===============================================================
    if (form === 'ride_bear') {
      rig.bearGroup.position.set(0, 0, 0);
      rig.bearGroup.rotation.set(0, 0, 0);
      rig.bearGroup.scale.setScalar(1);

      if (turboOn) {
        rig.legs.fl.rotation.x = -1.25;
        rig.legs.fr.rotation.x = -1.25;
        rig.legs.bl.rotation.x = 1.25;
        rig.legs.br.rotation.x = 1.25;
      } else if (handstandOn) {
        rig.legs.fl.rotation.x = Math.sin(gallop * 1.4) * 0.65 - 0.5;
        rig.legs.fr.rotation.x = Math.sin(gallop * 1.4 + Math.PI) * 0.65 - 0.5;
        rig.legs.bl.rotation.x = Math.sin(gallop * 2.2) * 0.95 + 0.3;
        rig.legs.br.rotation.x = Math.cos(gallop * 2.2) * 0.95 + 0.3;
      } else {
        rig.legs.fl.rotation.x = Math.sin(gallop) * 0.78;
        rig.legs.fr.rotation.x = Math.sin(gallop + 0.55) * 0.78;
        rig.legs.bl.rotation.x = Math.sin(gallop + Math.PI) * 0.78;
        rig.legs.br.rotation.x = Math.sin(gallop + Math.PI + 0.55) * 0.78;
      }

      const targetPitch = handstandOn ? 1.08 : turboOn ? -0.22 : Math.sin(gallop) * 0.08 - beat * 0.05;
      rig.bearBody.rotation.x = THREE.MathUtils.lerp(rig.bearBody.rotation.x, targetPitch, 0.2);
      rig.bearHead.rotation.x = Math.sin(gallop) * 0.12 + beat * 0.18;
      rig.bearHead.rotation.y = driftOn ? -0.45 : Math.sin(phase * 2.5) * 0.08;

      rig.thrusters.visible = turboOn;
      if (turboOn) {
        rig.thrusterFlames.forEach((f, idx) => {
          f.scale.set(1, 0.85 + Math.random() * 0.55 + beat * 0.4, 1);
          f.rotation.y = phase * (idx % 2 === 0 ? 18 : -22);
        });
      }

      // Emperor sits astride the polar bear
      rig.saddleMesh.visible = true;
      rig.emperorGroup.position.set(0, 2.12 + (handstandOn ? 0.3 : 0), -0.05);
      rig.emperorGroup.rotation.set(turboOn ? 0.16 : 0, 0, 0);
      rig.empLegL.position.set(0.62, -0.05, 0.02);
      rig.empLegR.position.set(-0.62, -0.05, 0.02);
      rig.empLegL.rotation.set(0, 0, 0.24);
      rig.empLegR.rotation.set(0, 0, -0.24);
      rig.swordGroup.visible = true;
    }

    // ===============================================================
    // FORM B: 始皇扛着北极熊狂奔 (carry_bear — HILARIOUS ROLE REVERSAL!)
    // ===============================================================
    else if (form === 'carry_bear') {
      // Qin Shi Huang sprints furiously on the Great Wall roadway!
      rig.saddleMesh.visible = false;
      rig.emperorGroup.position.set(0, 1.02, 0);
      rig.emperorGroup.rotation.set(handstandOn ? Math.PI : 0.22, 0, Math.sin(gallop * 1.4) * 0.08);

      // Cartoon wind-mill sprinting legs!
      const sprint = phase * 18 + cloneIdx;
      rig.empLegL.position.set(0.32, 0.04, 0);
      rig.empLegR.position.set(-0.32, 0.04, 0);
      rig.empLegL.rotation.set(Math.sin(sprint) * 1.15, 0, 0);
      rig.empLegR.rotation.set(Math.sin(sprint + Math.PI) * 1.15, 0, 0);

      // Hoist the giant bewildered polar bear horizontally overhead / across shoulders!
      rig.bearGroup.position.set(0, 2.55 + Math.abs(Math.sin(sprint)) * 0.18, -0.15);
      rig.bearGroup.rotation.set(0.08, Math.PI * 0.5 + Math.sin(sprint * 0.5) * 0.1, Math.sin(sprint) * 0.14);
      rig.bearGroup.scale.setScalar(0.92);
      rig.bearBody.rotation.set(0, 0, 0);

      // Polar bear dangles all 4 little legs helplessly in mid-air!
      rig.legs.fl.rotation.x = -0.45 + Math.sin(sprint * 1.3) * 0.5;
      rig.legs.fr.rotation.x = -0.45 + Math.cos(sprint * 1.3) * 0.5;
      rig.legs.bl.rotation.x = 0.45 + Math.sin(sprint * 1.3 + 1) * 0.5;
      rig.legs.br.rotation.x = 0.45 + Math.cos(sprint * 1.3 + 1) * 0.5;
      rig.bearHead.rotation.y = Math.sin(phase * 7) * 0.55; // Confused looking around!
      rig.bearHead.rotation.x = 0.25;

      rig.thrusters.visible = turboOn;
      if (turboOn) {
        rig.thrusterFlames.forEach((f) => f.scale.set(1, 0.9 + Math.random() * 0.5, 1));
      }
      rig.swordGroup.visible = false; // Both hands busy hoisting the polar bear!
    }

    // ===============================================================
    // FORM C: 始皇骑恐龙，恐龙再骑着自行车!! (dino_bike — ULTIMATE COMBO!)
    // ===============================================================
    else if (form === 'dino_bike') {
      const wheelSpin = phase * (turboOn ? 24 : 13.5) + cloneIdx;
      rig.bikeWheelFront.rotation.x = wheelSpin;
      rig.bikeWheelRear.rotation.x = wheelSpin;
      rig.bikeCrank.rotation.x = wheelSpin * 0.85;
      rig.bikeHandlebar.rotation.y = driftOn ? -0.45 : Math.sin(phase * 4) * 0.12;

      // Wheelie / handstand mode pops the bike's front wheel high into the air!
      const wheeliePitch = handstandOn ? -0.58 : turboOn ? -0.2 : Math.sin(gallop) * 0.04;
      rig.bikeGroup.rotation.x = THREE.MathUtils.lerp(rig.bikeGroup.rotation.x, wheeliePitch, 0.18);
      rig.dinoGroup.rotation.x = rig.bikeGroup.rotation.x * 0.6;

      // T-Rex furiously pedaling the crank with its chunky legs!
      const pedalAngle = wheelSpin * 0.85;
      rig.dinoLegL.rotation.x = Math.sin(pedalAngle) * 0.55 - 0.15;
      rig.dinoLegR.rotation.x = Math.sin(pedalAngle + Math.PI) * 0.55 - 0.15;
      rig.dinoLegL.position.y = 0.16 + Math.cos(pedalAngle) * 0.18;
      rig.dinoLegR.position.y = 0.16 + Math.cos(pedalAngle + Math.PI) * 0.18;

      // T-Rex chomping jaw + wagging tail + steering tiny arms!
      rig.dinoJaw.rotation.x = 0.1 + beat * 0.55 + (hot ? Math.abs(Math.sin(phase * 10)) * 0.25 : 0);
      rig.dinoHead.rotation.y = driftOn ? -0.38 : Math.sin(phase * 3.5) * 0.16;
      rig.dinoTail.rotation.y = Math.sin(phase * 8 + cloneIdx) * 0.42;
      rig.dinoArmL.rotation.x = Math.sin(phase * 4) * 0.08;
      rig.dinoArmR.rotation.x = -Math.sin(phase * 4) * 0.08;

      rig.dinoThrusters.visible = turboOn;
      if (turboOn) {
        rig.dinoThrusterFlames.forEach((f, idx) => {
          f.scale.set(1, 0.9 + Math.random() * 0.55 + beat * 0.4, 1);
          f.rotation.y = phase * (idx % 2 === 0 ? 18 : -22);
        });
      }

      // Qin Shi Huang sits triumphantly on top of the T-Rex's back!!
      rig.saddleMesh.visible = true;
      rig.emperorGroup.position.set(0, 3.32, -0.32);
      rig.emperorGroup.rotation.set(wheeliePitch * 0.4, 0, 0);
      rig.empLegL.position.set(0.58, -0.05, 0.02);
      rig.empLegR.position.set(-0.58, -0.05, 0.02);
      rig.empLegL.rotation.set(0, 0, 0.22);
      rig.empLegR.rotation.set(0, 0, -0.22);
      rig.swordGroup.visible = true;
    }

    // === SHARED EMPEROR TORSO, HEAD, ARMS, CAPE, TASSELS & LASER EYES ===
    rig.emperorTorso.rotation.x =
      (form === 'carry_bear' ? 0.05 : 0.08) +
      beat * 0.1 +
      (tasselOn ? Math.sin(phase * 28) * 0.26 : 0);
    rig.emperorTorso.rotation.z = driftOn ? 0.2 : Math.sin(phase * 4) * 0.04;

    rig.emperorHead.rotation.y = tasselOn
      ? Math.sin(phase * 24) * 0.85
      : laserOn
      ? Math.sin(phase * 6.5) * 0.45
      : Math.sin(phase * 2.1) * 0.08;
    rig.emperorHead.rotation.x = tasselOn ? Math.cos(phase * 22) * 0.35 : -beat * 0.1;

    const whip = tasselOn ? 1.55 : hot || turboOn ? 0.55 : 0.2;
    rig.crownGroup.rotation.z = tasselOn ? Math.sin(phase * 30) * 0.32 : Math.sin(gallop) * 0.04;
    rig.crownGroup.position.y = 0.58 + (tasselOn ? Math.abs(Math.sin(phase * 20)) * 0.14 : beat * 0.04);

    rig.tasselsFront.rotation.x =
      -0.25 - (turboOn ? 0.8 : 0) + Math.sin(phase * (tasselOn ? 34 : 11)) * whip;
    rig.tasselsFront.rotation.z = Math.cos(phase * (tasselOn ? 29 : 8)) * (whip * 0.8);
    rig.tasselsBack.rotation.x =
      0.35 + (turboOn ? 0.85 : 0) + Math.cos(phase * (tasselOn ? 34 : 11)) * whip;
    rig.tasselsBack.rotation.z = Math.sin(phase * (tasselOn ? 29 : 8)) * (whip * 0.8);

    // Arms: raised overhead gripping bear in carry_bear, or waving Taia sword on drops!
    if (form === 'carry_bear') {
      rig.leftArm.rotation.set(-2.35, 0, -0.22);
      rig.rightArm.rotation.set(-2.35, 0, 0.22);
    } else {
      const raiseSword = hot || turboOn || gags.clones > 0 || driftOn || form === 'dino_bike';
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(
        rig.rightArm.rotation.x,
        raiseSword ? -1.48 - beat * 0.32 : -0.15 + Math.sin(gallop) * 0.08,
        0.18
      );
      rig.rightArm.rotation.z = raiseSword ? -0.35 : 0;
      rig.leftArm.rotation.set(-0.1 + Math.sin(gallop) * 0.12 - (driftOn ? 0.45 : 0), 0, 0);
    }

    const capeWind = turboOn ? 1.15 : hot || form === 'carry_bear' ? 0.92 : 0.55;
    rig.capeSegments.forEach((seg, idx) => {
      seg.rotation.x =
        (idx === 0 ? capeWind : 0.14) +
        Math.sin(phase * (turboOn ? 22 : 12) - idx * 1.1) * (0.22 + beat * 0.15);
      seg.rotation.z = Math.cos(phase * 8 - idx) * (driftOn ? 0.3 : 0.08);
    });

    const showLasers = laserOn && (isHero || cloneIdx <= 2);
    rig.laserGroup.visible = showLasers;
    if (showLasers) {
      const pulseScale = 0.8 + Math.sin(phase * 48) * 0.3 + beat * 0.35;
      rig.laserBeams.forEach((beam) => {
        beam.scale.set(pulseScale, 1, pulseScale);
      });
    }
  }

  public update(dt: number, state: DirectorState, telemetry: AudioTelemetry): void {
    const safeDt = Math.min(dt, 0.05);

    if (state.theme !== this.currentTheme) {
      this.currentTheme = state.theme;
      this.env.applyTheme(state.theme, this.scene);
      if (state.theme === 'cyber') {
        this.ambientLight.intensity = 0.68;
        this.sunLight.intensity = 0.72;
        this.rimLight.intensity = 2.6;
      } else if (state.theme === 'night') {
        this.ambientLight.intensity = 0.58;
        this.sunLight.intensity = 0.88;
        this.rimLight.intensity = 1.4;
      } else {
        this.ambientLight.intensity = 1.08;
        this.sunLight.intensity = 1.18;
        this.rimLight.intensity = 0;
      }
    }

    if (state.patina !== this.currentPatina) {
      this.currentPatina = state.patina;
      this.post.setPatinaMode(state.patina);
    }

    const gags = state.activeGags;
    const dir = state.reverse ? -1 : 1;
    const runFactor = state.playing ? state.speed : 0.4;

    this.simTime += safeDt * runFactor * dir;
    const animPhase = this.simTime;

    const wallVelocity =
      (gags.turbo > 0
        ? 34
        : state.mountForm === 'dino_bike'
        ? 22
        : telemetry.section === 'drop' || telemetry.section === 'ultra_drop'
        ? 20
        : 13) *
      runFactor *
      dir;
    this.wallScroll += wallVelocity * safeDt;
    const segLen = this.env.segmentLength;
    const totalLen = segLen * this.env.segments.length;
    for (let i = 0; i < this.env.segments.length; i++) {
      let z = (((i * segLen - this.wallScroll) % totalLen) + totalLen) % totalLen;
      z -= segLen * 2;
      this.env.segments[i].position.z = z;
    }

    if (this.currentTheme === 'cyber') {
      this.rimLight.intensity = 2.0 + telemetry.beatPulse * 4.5;
      this.rimLight.color.setHSL((this.simTime * 0.25) % 1, 0.95, 0.55);
    } else if (this.currentTheme === 'night') {
      this.env.auroraMesh.position.x = Math.sin(this.simTime * 0.4) * 14;
      (this.env.auroraMesh.material as THREE.MeshBasicMaterial).color.setHSL(
        0.44 + Math.sin(this.simTime * 0.5) * 0.12,
        0.85,
        0.55
      );
    }

    // Animate Hero Rider in current Mount Form!
    this.animateRider(this.hero, state.mountForm, animPhase, state, telemetry, true, 0);

    if (gags.laser > 0) {
      this.laserLight.intensity = 4.5 + telemetry.beatPulse * 3.0;
      this.laserLight.position.set(
        this.hero.motionGroup.position.x,
        this.hero.motionGroup.position.y + (state.mountForm === 'dino_bike' ? 4.4 : 3.2),
        3.5
      );
    } else {
      this.laserLight.intensity = 0;
    }

    // Clone Army Stampede (mixes polar bears, carrying-bears, AND T-Rex bikes for maximum chaos!)
    const clonesActive = gags.clones > 0;
    this.cloneContainer.visible = clonesActive;
    if (clonesActive) {
      const surge = Math.min(1, (7.5 - gags.clones) * 1.4);
      const cloneForms: MountForm[] = ['ride_bear', 'dino_bike', 'carry_bear'];
      this.clones.forEach((clone, idx) => {
        const [ox, , oz] = CLONE_OFFSETS[idx];
        clone.root.position.x = ox + Math.sin(animPhase * 2.2 + idx) * 0.25;
        clone.root.position.z = THREE.MathUtils.lerp(oz - 18, oz, surge);
        const cForm = idx < 2 ? state.mountForm : cloneForms[idx % cloneForms.length];
        this.animateRider(clone, cForm, animPhase, state, telemetry, false, idx + 1);
      });
    }

    // Particle emission
    if (gags.drift > 0) {
      const bx = this.hero.motionGroup.position.x;
      for (let i = 0; i < 2; i++) {
        this.spawnParticle(
          bx + (Math.random() - 0.5) * 1.4,
          0.18,
          (Math.random() - 0.5) * 1.6,
          (Math.random() - 0.5) * 4.5,
          2.2 + Math.random() * 3.2,
          -10 - Math.random() * 6,
          'spark'
        );
      }
      if (Math.random() > 0.35) {
        this.spawnParticle(
          bx + (Math.random() - 0.5) * 1.2,
          0.3,
          -0.9,
          (Math.random() - 0.5) * 1.8,
          1.2,
          -8,
          'smoke'
        );
      }
    }
    if (gags.turbo > 0) {
      const bx = this.hero.motionGroup.position.x;
      const by = this.hero.motionGroup.position.y + (state.mountForm === 'dino_bike' ? 1.6 : 1.25);
      for (const side of [-0.62, 0.62]) {
        this.spawnParticle(
          bx + side,
          by,
          -2.1,
          (Math.random() - 0.5) * 1.4,
          (Math.random() - 0.5) * 1.2,
          -18 - Math.random() * 8,
          'flame'
        );
      }
    }
    this.updateParticles(safeDt);

    // === CAMERA CHOREOGRAPHY (adapts height/distance automatically for taller T-Rex bike!) ===
    const activeCam: Exclude<CameraMode, 'auto'> =
      state.cameraMode === 'auto'
        ? state.autoDirector
          ? this.autoCamTarget
          : 'classic'
        : state.cameraMode;

    const isTall = state.mountForm === 'dino_bike';
    const heightBoost = isTall ? 1.05 : state.mountForm === 'carry_bear' ? 0.55 : 0;
    const distScale = isTall ? 1.2 : 1.0;

    const heroPos = new THREE.Vector3(
      this.hero.motionGroup.position.x,
      this.hero.motionGroup.position.y + 1.85 + heightBoost,
      0
    );

    const desiredPos = new THREE.Vector3();
    const desiredLook = heroPos.clone();
    let targetFov = 46;
    let targetRoll = 0;

    switch (activeCam) {
      case 'classic':
        desiredPos.set(-4.3 * distScale, 4.2 + heightBoost, 7.4 * distScale);
        desiredLook.set(0.1, 2.1 + heightBoost * 0.7, -0.5);
        targetFov = 47;
        break;
      case 'low_hero':
        desiredPos.set(4.1 * distScale, 2.0 + heightBoost * 0.5, 7.1 * distScale);
        desiredLook.set(0, 2.4 + heightBoost * 0.8, -0.5);
        targetFov = 52;
        targetRoll = -0.06;
        break;
      case 'side_drift':
        desiredPos.set(7.6 * distScale, 3.0 + heightBoost * 0.6, 1.8);
        desiredLook.set(0, 2.1 + heightBoost * 0.6, 0.1);
        targetFov = 46;
        break;
      case 'dutch_pump':
        desiredPos.set(-3.4 * distScale + Math.sin(this.simTime * 2) * 1.1, 2.8 + heightBoost, 6.6 * distScale);
        desiredLook.set(0, 2.2 + heightBoost * 0.7, 0);
        targetFov = 50 + telemetry.beatPulse * 12;
        targetRoll = Math.sin(this.simTime * 3.2) * 0.22;
        break;
      case 'top_wall':
        desiredPos.set(0.5, 11.0 + heightBoost, 8.8 * distScale);
        desiredLook.set(0, 1.5, clonesActive ? -4.5 : -1.2);
        targetFov = 54;
        break;
      case 'face_closeup': {
        const empHeadY =
          this.hero.motionGroup.position.y +
          (state.mountForm === 'dino_bike' ? 4.9 : state.mountForm === 'carry_bear' ? 2.55 : 3.6);
        desiredPos.set(-0.9, empHeadY + 0.15, 3.25);
        desiredLook.set(heroPos.x, empHeadY, 0.1);
        targetFov = 38 + telemetry.beatPulse * 5;
        break;
      }
      case 'orbit_chaos': {
        const angle = this.simTime * 1.45;
        desiredPos.set(
          Math.sin(angle) * 7.6 * distScale,
          3.7 + heightBoost + Math.cos(angle * 2) * 1.0,
          Math.cos(angle) * 7.6 * distScale
        );
        desiredLook.set(0, 2.2 + heightBoost * 0.6, 0);
        targetFov = 50;
        targetRoll = Math.sin(angle) * 0.1;
        break;
      }
    }

    if (Math.abs(this.userYawOffset) > 0.001 || Math.abs(this.userPitchOffset) > 0.001) {
      const rel = desiredPos.clone().sub(desiredLook);
      rel.applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.userYawOffset);
      rel.y = Math.max(0.7, rel.y + this.userPitchOffset * 5.0);
      desiredPos.copy(desiredLook).add(rel);
    }

    this.camPosCurrent.lerp(desiredPos, 0.11);
    this.camLookCurrent.lerp(desiredLook, 0.16);

    this.cameraShake = Math.max(0, this.cameraShake - safeDt * 3.2);
    this.flashPulse = Math.max(0, this.flashPulse - safeDt * 3.8);
    this.invertPulse = Math.max(0, this.invertPulse - safeDt * 4.5);

    const beatBassShake =
      (state.playing ? telemetry.beatPulse * 0.2 + Math.max(0, telemetry.bass - 0.42) * 0.28 : 0);
    const shakeMag = this.cameraShake * 0.35 + beatBassShake + (gags.laser > 0 ? 0.05 : 0);
    const sx = (Math.random() - 0.5) * shakeMag;
    const sy = (Math.random() - 0.5) * shakeMag;

    this.camera.position.set(
      this.camPosCurrent.x + sx,
      this.camPosCurrent.y + sy,
      this.camPosCurrent.z
    );
    this.camera.lookAt(this.camLookCurrent);
    this.camera.rotation.z += targetRoll;

    const beatZoom =
      telemetry.beatPulse * (telemetry.section === 'drop' || telemetry.section === 'ultra_drop' ? 6.5 : 2.5);
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov - beatZoom, 0.24);
    this.camera.updateProjectionMatrix();

    let skipSceneRender = false;
    if (this.currentPatina === 'vintage') {
      this.vintageHoldTimer += safeDt;
      if (this.vintageHoldTimer < 1 / 15) {
        skipSceneRender = true;
      } else {
        this.vintageHoldTimer = 0;
      }
    }

    const chromatic =
      (gags.laser > 0 ? 0.45 : 0) +
      telemetry.beatPulse * (telemetry.section === 'drop' || telemetry.section === 'ultra_drop' ? 0.6 : 0.15);

    const speedLines =
      (gags.turbo > 0 ? 0.95 : 0) +
      (gags.drift > 0 ? 0.45 : 0) +
      (telemetry.section === 'ultra_drop' ? 0.5 + telemetry.beatPulse * 0.35 : 0);

    this.post.render(this.renderer, this.scene, this.camera, {
      time: this.simTime,
      chromatic,
      glitch: 0,
      flash: this.flashPulse,
      speedLines: Math.min(1, speedLines),
      invertPulse: this.invertPulse,
      skipSceneRender,
    });
  }

  public dispose(): void {
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('dblclick', this.onDoubleClick);
    this.post.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
