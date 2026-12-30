import * as THREE from 'three';
import type { StageVisualParams } from './types';

const AURORA_VERTEX = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const AURORA_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uGlitch;
  varying vec3 vWorldDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = p * 2.06 + vec3(0.27, -0.19, 0.31);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 d = normalize(vWorldDir);
    // Abyssal Cryo-Obsidian (#04060D) -> Deep Crimson Shadow (#0D050C)
    vec3 abyssalBlue = vec3(0.0157, 0.0235, 0.0510);
    vec3 crimsonVoid = vec3(0.0510, 0.0196, 0.0471);
    float diagBias = clamp(d.y * 0.55 - d.x * 0.35 + 0.5, 0.0, 1.0);
    vec3 col = mix(abyssalBlue, crimsonVoid, diagBias * (0.55 + uGlitch * 0.35));

    // Glacial Cryo-Cyan Aurora Curtain
    float bandCyan = exp(-pow((d.y - d.x * 0.38 - 0.08) * 3.0, 2.0));
    float n1 = fbm(d * 3.2 + vec3(uTime * 0.016, -uTime * 0.01, 0.0));
    float auroraCyan = bandCyan * smoothstep(0.36, 0.84, n1);

    // Breach-Crimson Deep Cyber Horizon Vein
    float bandRed = exp(-pow((d.y + d.x * 0.44 + 0.12) * 3.5, 2.0));
    float n2 = fbm(d * 3.8 - vec3(uTime * 0.02, uTime * 0.012, 0.0));
    float auroraRed = bandRed * smoothstep(0.40, 0.86, n2);

    vec3 cryoGlow = vec3(0.03, 0.32, 0.46);
    vec3 breachGlow = vec3(0.42, 0.03, 0.10);

    col += cryoGlow * auroraCyan * (0.28 + (1.0 - uGlitch * 0.35) * 0.14);
    col += breachGlow * auroraRed * (0.22 + uGlitch * 0.34);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const STAR_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aColorMix;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uWarp;

  varying float vTwinkle;
  varying float vColorMix;

  void main() {
    vec3 pos = position;
    float spin = uTime * (0.012 + uWarp * 0.045);
    float cs = cos(spin);
    float sn = sin(spin);
    pos.xz = mat2(cs, -sn, sn, cs) * pos.xz;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float twinkle = 0.60 + 0.40 * sin(uTime * (1.3 + aPhase * 1.7) + aPhase * 6.2831);
    vTwinkle = twinkle * (1.0 + uWarp * 0.35);
    vColorMix = aColorMix;

    float distScale = 240.0 / max(-mvPos.z, 6.0);
    gl_PointSize = clamp(aSize * distScale * uPixelRatio * (1.0 + uWarp * 0.28), 1.2, 16.0);
  }
`;

const STAR_FRAGMENT = /* glsl */ `
  varying float vTwinkle;
  varying float vColorMix;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    float core = exp(-d * d * 28.0);
    float halo = smoothstep(0.5, 0.0, d) * 0.45;
    float alpha = (core + halo) * vTwinkle;

    vec3 glacialWhite = vec3(0.95, 0.97, 1.0);
    vec3 cryoCyan = vec3(0.133, 0.925, 1.0);
    vec3 breachCrimson = vec3(1.0, 0.102, 0.208);

    vec3 col = vColorMix < 0.55
      ? mix(glacialWhite, cryoCyan, vColorMix / 0.55)
      : (vColorMix < 0.85
        ? cryoCyan
        : mix(glacialWhite, breachCrimson, (vColorMix - 0.85) / 0.15));

    gl_FragColor = vec4(col, alpha * 0.88);
  }
`;

const FROST_VERTEX = /* glsl */ `
  attribute float aSeed;
  attribute float aRadius;
  attribute float aAngle;
  attribute float aSize;
  attribute float aHeightSpan;

  uniform float uTime;
  uniform float uDriftSpeed;
  uniform float uBrightness;
  uniform float uPixelRatio;

  varying float vAlpha;
  varying float vTone;
  varying float vSpin;

  void main() {
    // Graceful drifting glacial snowflakes & cryo frost crystals floating downward & spiraling
    float cycle = fract(aSeed - uTime * (0.036 + aSeed * 0.025) * uDriftSpeed);
    float y = (cycle - 0.5) * aHeightSpan;

    float theta = aAngle + uTime * (0.08 + aSeed * 0.06) + sin(cycle * 6.2831 + aSeed * 14.0) * 0.28;
    float radialWave = aRadius * (0.82 + 0.35 * sin(cycle * 3.14159)) + cos(uTime * 0.7 + aSeed * 11.0) * 0.22;

    vec3 pos = vec3(
      cos(theta) * radialWave,
      y,
      sin(theta) * radialWave
    );

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float fadeTop = 1.0 - smoothstep(0.84, 1.0, cycle);
    float fadeBot = smoothstep(0.0, 0.16, cycle);
    float glint = 0.68 + 0.32 * sin(uTime * 5.8 + aSeed * 39.0);

    vAlpha = fadeTop * fadeBot * glint * uBrightness;
    vTone = fract(aSeed * 4.31);
    vSpin = uTime * (0.8 + aSeed * 1.4) + aSeed * 6.2831;

    float distScale = 215.0 / max(-mvPos.z, 5.0);
    gl_PointSize = clamp(aSize * distScale * uPixelRatio, 2.2, 24.0);
  }
`;

const FROST_FRAGMENT = /* glsl */ `
  varying float vAlpha;
  varying float vTone;
  varying float vSpin;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float cs = cos(vSpin);
    float sn = sin(vSpin);
    vec2 p = mat2(cs, -sn, sn, cs) * uv;

    float r = length(p);
    if (r > 0.5) discard;

    // Crisp 6-point hexagonal crystalline ice-flake / diamond frost spark shape!
    float a = atan(p.y, p.x);
    float hexRays = pow(max(0.0, cos(a * 3.0)), 6.0);
    float starCore = exp(-r * r * 30.0);
    float crystal = exp(-r * 6.5) * (0.45 + 0.95 * hexRays);
    float shape = (starCore + crystal * 0.72) * smoothstep(0.5, 0.14, r);

    vec3 glacialWhite = vec3(0.95, 0.98, 1.0);
    vec3 cryoCyan = vec3(0.133, 0.925, 1.0);
    vec3 breachCrimson = vec3(1.0, 0.12, 0.24);

    vec3 baseCol = vTone < 0.78
      ? mix(glacialWhite, cryoCyan, vTone / 0.78)
      : mix(cryoCyan, breachCrimson, (vTone - 0.78) / 0.22);

    vec3 col = mix(baseCol, glacialWhite, starCore * 0.65);
    gl_FragColor = vec4(col, clamp(shape * vAlpha * 0.88, 0.0, 1.0));
  }
`;

/**
 * Cryo-Breach Cosmic Atmosphere:
 * - Abyssal Cryo-Obsidian & Breach-Crimson aurora dome
 * - Parallax glacial starfield
 * - Drifting 6-point crystalline snowflakes & cryo frost-dust particles
 */
export class CryoAtmosphere3D {
  public readonly group = new THREE.Group();

  private readonly auroraMesh: THREE.Mesh;
  private readonly auroraMat: THREE.ShaderMaterial;

  private readonly starsPoints: THREE.Points;
  private readonly starsMat: THREE.ShaderMaterial;

  private readonly frostPoints: THREE.Points;
  private readonly frostMat: THREE.ShaderMaterial;

  private simTime = 0;

  constructor(isCompactMobile: boolean, pixelRatio: number) {
    this.group.name = 'CryoAtmosphere3D';

    // 1. Abyssal Cryo-Obsidian Aurora Dome
    const domeGeo = new THREE.SphereGeometry(92, 24, 18);
    this.auroraMat = new THREE.ShaderMaterial({
      vertexShader: AURORA_VERTEX,
      fragmentShader: AURORA_FRAGMENT,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uGlitch: { value: 0.16 },
      },
    });
    this.auroraMesh = new THREE.Mesh(domeGeo, this.auroraMat);
    this.auroraMesh.renderOrder = -10;
    this.group.add(this.auroraMesh);

    // 2. Parallax Glacial Starfield
    const starCount = isCompactMobile ? 640 : 1040;
    const starPositions = new Float32Array(starCount * 3);
    const starSizes = new Float32Array(starCount);
    const starPhases = new Float32Array(starCount);
    const starColorMix = new Float32Array(starCount);

    for (let i = 0; i < starCount; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 26 + Math.pow(Math.random(), 0.75) * 54;

      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      starSizes[i] = 0.25 + Math.pow(Math.random(), 2.2) * 1.15;
      starPhases[i] = Math.random();
      starColorMix[i] = Math.random();
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));
    starGeo.setAttribute(
      'aColorMix',
      new THREE.BufferAttribute(starColorMix, 1)
    );

    this.starsMat = new THREE.ShaderMaterial({
      vertexShader: STAR_VERTEX,
      fragmentShader: STAR_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uWarp: { value: 0 },
      },
    });
    this.starsPoints = new THREE.Points(starGeo, this.starsMat);
    this.starsPoints.frustumCulled = false;
    this.starsPoints.renderOrder = 0;
    this.group.add(this.starsPoints);

    // 3. Crystalline Snowflake / Frost Dust Particles
    const frostCount = isCompactMobile ? 165 : 265;
    const frostPos = new Float32Array(frostCount * 3);
    const frostSeeds = new Float32Array(frostCount);
    const frostRadii = new Float32Array(frostCount);
    const frostAngles = new Float32Array(frostCount);
    const frostSizes = new Float32Array(frostCount);
    const frostHeights = new Float32Array(frostCount);

    for (let i = 0; i < frostCount; i++) {
      frostSeeds[i] = Math.random();
      frostRadii[i] = 1.4 + Math.pow(Math.random(), 1.2) * 7.4;
      frostAngles[i] = Math.random() * Math.PI * 2;
      frostSizes[i] = 0.42 + Math.pow(Math.random(), 1.6) * 1.45;
      frostHeights[i] = 11.0 + Math.random() * 12.0;
    }

    const frostGeo = new THREE.BufferGeometry();
    frostGeo.setAttribute('position', new THREE.BufferAttribute(frostPos, 3));
    frostGeo.setAttribute('aSeed', new THREE.BufferAttribute(frostSeeds, 1));
    frostGeo.setAttribute('aRadius', new THREE.BufferAttribute(frostRadii, 1));
    frostGeo.setAttribute('aAngle', new THREE.BufferAttribute(frostAngles, 1));
    frostGeo.setAttribute('aSize', new THREE.BufferAttribute(frostSizes, 1));
    frostGeo.setAttribute(
      'aHeightSpan',
      new THREE.BufferAttribute(frostHeights, 1)
    );

    this.frostMat = new THREE.ShaderMaterial({
      vertexShader: FROST_VERTEX,
      fragmentShader: FROST_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uDriftSpeed: { value: 1.0 },
        uBrightness: { value: 0.82 },
        uPixelRatio: { value: pixelRatio },
      },
    });
    this.frostPoints = new THREE.Points(frostGeo, this.frostMat);
    this.frostPoints.frustumCulled = false;
    this.frostPoints.renderOrder = 3;
    this.group.add(this.frostPoints);
  }

  public setPixelRatio(ratio: number): void {
    this.starsMat.uniforms.uPixelRatio.value = ratio;
    this.frostMat.uniforms.uPixelRatio.value = ratio;
  }

  public update(
    dt: number,
    stageParams: StageVisualParams,
    reducedMotion: boolean
  ): void {
    const motionScale = reducedMotion ? 0.16 : 1.0;
    this.simTime += dt * motionScale;

    this.auroraMat.uniforms.uTime.value = this.simTime;
    this.auroraMat.uniforms.uGlitch.value = THREE.MathUtils.lerp(
      this.auroraMat.uniforms.uGlitch.value as number,
      stageParams.glitchIntensity,
      1 - Math.exp(-3.0 * dt)
    );

    this.starsMat.uniforms.uTime.value = this.simTime;
    this.starsMat.uniforms.uWarp.value = THREE.MathUtils.lerp(
      this.starsMat.uniforms.uWarp.value as number,
      reducedMotion ? 0 : stageParams.starWarp,
      1 - Math.exp(-3.5 * dt)
    );

    this.frostMat.uniforms.uTime.value = this.simTime;
    this.frostMat.uniforms.uDriftSpeed.value = THREE.MathUtils.lerp(
      this.frostMat.uniforms.uDriftSpeed.value as number,
      reducedMotion ? 0.42 : stageParams.frostDriftSpeed,
      1 - Math.exp(-3.0 * dt)
    );
    this.frostMat.uniforms.uBrightness.value = THREE.MathUtils.lerp(
      this.frostMat.uniforms.uBrightness.value as number,
      stageParams.frostBrightness,
      1 - Math.exp(-3.5 * dt)
    );
  }

  public dispose(): void {
    this.auroraMesh.geometry.dispose();
    this.auroraMat.dispose();
    this.starsPoints.geometry.dispose();
    this.starsMat.dispose();
    this.frostPoints.geometry.dispose();
    this.frostMat.dispose();
  }
}
