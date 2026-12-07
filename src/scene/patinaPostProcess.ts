import * as THREE from 'three';
import { PatinaMode } from '../types/mv';

const VERTEX_SHADER = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// Real 4x4 Bayer dithering + pixelation + color quantization + beat RGB split + VHS glitch + speedlines!
const FRAGMENT_SHADER = `
precision highp float;

uniform sampler2D tDiffuse;
uniform vec2 uResolution;
uniform float uTime;
uniform float uPatina;       // 0.0 HD, 0.55 retro, 1.0 传世包浆
uniform float uChromatic;    // RGB split intensity
uniform float uGlitch;       // Horizontal slice tear
uniform float uFlash;        // Beat/impact flash
uniform float uSpeedLines;   // Radial anime speedlines
uniform float uInvertPulse;  // Kichiku color invert flash

varying vec2 vUv;

float bayer4x4(vec2 pos) {
  int x = int(mod(pos.x, 4.0));
  int y = int(mod(pos.y, 4.0));
  int idx = y * 4 + x;
  if (idx == 0) return 0.0 / 16.0;
  if (idx == 1) return 8.0 / 16.0;
  if (idx == 2) return 2.0 / 16.0;
  if (idx == 3) return 10.0 / 16.0;
  if (idx == 4) return 12.0 / 16.0;
  if (idx == 5) return 4.0 / 16.0;
  if (idx == 6) return 14.0 / 16.0;
  if (idx == 7) return 6.0 / 16.0;
  if (idx == 8) return 3.0 / 16.0;
  if (idx == 9) return 11.0 / 16.0;
  if (idx == 10) return 1.0 / 16.0;
  if (idx == 11) return 9.0 / 16.0;
  if (idx == 12) return 15.0 / 16.0;
  if (idx == 13) return 7.0 / 16.0;
  if (idx == 14) return 13.0 / 16.0;
  return 5.0 / 16.0;
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 uv = vUv;

  // Horizontal kichiku glitch slice displacement
  if (uGlitch > 0.01) {
    float band = floor(uv.y * 28.0);
    float rnd = hash12(vec2(band, floor(uTime * 24.0)));
    if (rnd > 0.62) {
      uv.x += (rnd - 0.8) * 0.11 * uGlitch;
    }
  }

  // Pixelation grid (recreates crunchy 240p/320p GIF resolution in 传世包浆 mode)
  vec2 sampleUv = uv;
  vec2 pixelCoord = gl_FragCoord.xy;
  if (uPatina > 0.05) {
    float targetHeight = mix(uResolution.y, 215.0, uPatina);
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 grid = vec2(targetHeight * aspect, targetHeight);
    sampleUv = (floor(uv * grid) + 0.5) / grid;
    pixelCoord = floor(uv * grid);
  }

  // Chromatic aberration on heavy beats / stutters
  vec2 caOffset = vec2(uChromatic * 0.008, uChromatic * 0.002);
  float r = texture2D(tDiffuse, clamp(sampleUv + caOffset, 0.001, 0.999)).r;
  float g = texture2D(tDiffuse, clamp(sampleUv, 0.001, 0.999)).g;
  float b = texture2D(tDiffuse, clamp(sampleUv - caOffset, 0.001, 0.999)).b;
  vec3 col = vec3(r, g, b);

  // Proper linear -> sRGB gamma lift so WebGLRenderTarget stays bright & crisp!
  col = pow(max(col, 0.0), vec3(1.0 / 2.2));

  // Authentic ordered 4x4 Bayer dithering + vintage GIF palette quantization
  if (uPatina > 0.05) {
    float threshold = bayer4x4(pixelCoord) - 0.5;
    float levels = mix(32.0, 8.5, uPatina);
    col += threshold * (0.95 / levels) * uPatina;
    col = floor(col * levels + 0.5) / levels;

    // Slight warm/yellowed electronic patina tint + fine film grain
    float grain = (hash12(pixelCoord + fract(uTime * 12.0)) - 0.5) * 0.06 * uPatina;
    col += grain;
    col = mix(col, col * vec3(1.02, 1.01, 0.95), uPatina * 0.35);
  }

  // Radial anime speedlines during Turbo Takeoff / Chorus Drop
  if (uSpeedLines > 0.02) {
    vec2 centered = uv - 0.5;
    float dist = length(centered);
    float angle = atan(centered.y, centered.x);
    float rays = pow(abs(sin(angle * 36.0 + uTime * 22.0) * sin(angle * 17.0 - uTime * 14.0)), 4.0);
    float mask = smoothstep(0.26, 0.68, dist) * rays * uSpeedLines;
    col = mix(col, vec3(1.0, 0.96, 0.82), clamp(mask * 0.85, 0.0, 0.9));
  }

  // Kichiku momentary color invert flash on ultra-drop accents
  if (uInvertPulse > 0.01) {
    col = mix(col, vec3(1.0) - col, uInvertPulse * 0.72);
  }

  // Subtle vignette
  vec2 vigUv = uv - 0.5;
  float vig = 1.0 - dot(vigUv, vigUv) * mix(0.45, 0.9, uPatina);
  col *= clamp(vig, 0.45, 1.05);

  // Impact flash (Seal smash / beat slam)
  col = mix(col, vec3(1.0, 0.94, 0.78), clamp(uFlash, 0.0, 0.85));

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export class PatinaPostProcessor {
  private target: THREE.WebGLRenderTarget;
  private quadScene: THREE.Scene;
  private quadCamera: THREE.OrthographicCamera;
  public material: THREE.ShaderMaterial;

  constructor(width: number, height: number) {
    this.target = new THREE.WebGLRenderTarget(Math.max(1, width), Math.max(1, height), {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
    });

    this.quadScene = new THREE.Scene();
    this.quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        tDiffuse: { value: this.target.texture },
        uResolution: { value: new THREE.Vector2(width, height) },
        uTime: { value: 0 },
        uPatina: { value: 0.45 },
        uChromatic: { value: 0 },
        uGlitch: { value: 0 },
        uFlash: { value: 0 },
        uSpeedLines: { value: 0 },
        uInvertPulse: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.quadScene.add(quad);
  }

  public setSize(width: number, height: number): void {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    this.target.setSize(w, h);
    this.material.uniforms.uResolution.value.set(w, h);
  }

  public setPatinaMode(mode: PatinaMode): void {
    const targetVal = mode === 'hd' ? 0.0 : mode === 'retro' ? 0.48 : 1.0;
    this.material.uniforms.uPatina.value = targetVal;
  }

  public render(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    params: {
      time: number;
      chromatic: number;
      glitch: number;
      flash: number;
      speedLines: number;
      invertPulse: number;
      skipSceneRender?: boolean;
    }
  ): void {
    if (!params.skipSceneRender) {
      renderer.setRenderTarget(this.target);
      renderer.render(scene, camera);
    }

    this.material.uniforms.uTime.value = params.time;
    this.material.uniforms.uChromatic.value = params.chromatic;
    this.material.uniforms.uGlitch.value = params.glitch;
    this.material.uniforms.uFlash.value = params.flash;
    this.material.uniforms.uSpeedLines.value = params.speedLines;
    this.material.uniforms.uInvertPulse.value = params.invertPulse;

    renderer.setRenderTarget(null);
    renderer.render(this.quadScene, this.quadCamera);
  }

  public dispose(): void {
    this.target.dispose();
    this.material.dispose();
  }
}
