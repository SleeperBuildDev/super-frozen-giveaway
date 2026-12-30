import * as THREE from 'three';
import { CRYO_PALETTE, damp, type StageVisualParams } from './types';

const CORONA_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CORONA_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uPulse;
  uniform float uGlitch;
  uniform float uFlash;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.04 + vec2(0.17, -0.23);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float angle = atan(p.y, p.x);

    // Glacial aurora swirling frost plasma
    vec2 polarA = vec2(cos(angle + uTime * 0.24), sin(angle + uTime * 0.24)) * (r * 3.0 + 0.5);
    vec2 polarB = vec2(cos(angle - uTime * 0.18), sin(angle - uTime * 0.18)) * (r * 4.5);
    float aurora = fbm(polarA + vec2(uTime * 0.16, -uTime * 0.12));
    float frostDetail = fbm(polarB - vec2(uTime * 0.22, uTime * 0.18));

    // Triangular cryo-warning flare spikes (3-fold + 6-fold glacial star rays)
    float triRays = pow(0.5 + 0.5 * sin(angle * 3.0 + 1.57 + uTime * 0.35 + aurora * 1.4), 3.0);
    float iceSpikes = pow(0.5 + 0.5 * sin(angle * 6.0 - uTime * 0.5 + frostDetail * 2.0), 4.0);
    float flares = (triRays * 0.72 + iceSpikes * 0.48) * smoothstep(0.98, 0.18, r) * smoothstep(0.08, 0.38, r);

    // Horizontal cyber-glitch crimson scanline streaks matching Super FROZEN ERROR aesthetic
    float sliceY = floor(vUv.y * 42.0);
    float glitchTick = floor(uTime * (6.0 + uGlitch * 14.0));
    float rowRand = hash21(vec2(sliceY, glitchTick));
    float glitchBar = step(0.86 - uGlitch * 0.22, rowRand) * exp(-abs(p.x) * 2.2) * smoothstep(0.92, 0.25, r);

    float breath = 1.0 + uPulse + uFlash * 0.58;
    float coreGlow = exp(-r * r * 4.5) * (0.85 + aurora * 0.36);
    float bezelHalo = exp(-pow((r - 0.44) * 8.0, 2.0)) * (0.55 + 0.45 * frostDetail);
    float outerMist = pow(max(0.0, 1.0 - r), 2.2) * (0.48 + 0.65 * aurora);

    float cyanEnergy = (coreGlow * 0.75 + bezelHalo * 0.52 + outerMist * 0.62 + iceSpikes * 0.35) * breath * uIntensity;
    float crimsonEnergy = (bezelHalo * 0.46 + triRays * 0.48 + glitchBar * (0.65 + uGlitch * 0.9) + outerMist * 0.28 * uGlitch) * breath * uIntensity;

    vec3 cryoCyan = vec3(0.133, 0.925, 1.0);
    vec3 iceBlue = vec3(0.0, 0.72, 1.0);
    vec3 breachCrimson = vec3(1.0, 0.102, 0.208);
    vec3 glacialWhite = vec3(0.95, 0.98, 1.0);

    vec3 col = mix(iceBlue, cryoCyan, clamp(cyanEnergy, 0.0, 1.0)) * cyanEnergy * 0.78;
    col += breachCrimson * crimsonEnergy * (0.62 + uGlitch * 0.52);
    col += glacialWhite * smoothstep(0.95, 1.85, cyanEnergy + crimsonEnergy + uFlash * 0.85) * 0.55;

    float edgeFade = smoothstep(1.0, 0.54, r);
    float alpha = clamp((cyanEnergy * 0.68 + crimsonEnergy * 0.62) * edgeFade * 0.78, 0.0, 1.0);

    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

const MEDALLION_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MEDALLION_FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uSheenPhase;
  uniform float uPulse;
  uniform float uFlash;
  uniform float uGlitch;
  varying vec2 vUv;

  float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 0.995) discard;

    // Subtle intermittent cyber chromatic-aberration micro-glitch (faithful to Super FROZEN ERROR vibe!)
    float gStep = floor(uTime * 11.0);
    float burst = step(0.84 - uGlitch * 0.25, hash11(gStep));
    float slice = step(0.62, hash11(floor(vUv.y * 24.0) + gStep * 0.37));
    float shift = burst * slice * (0.004 + uGlitch * 0.012) * (hash11(gStep * 1.7) * 2.0 - 1.0);

    vec2 uvMain = clamp(vUv + vec2(shift, 0.0), 0.005, 0.995);
    vec2 uvR = clamp(uvMain + vec2(0.003 + uGlitch * 0.005, 0.0), 0.005, 0.995);
    vec2 uvB = clamp(uvMain - vec2(0.003 + uGlitch * 0.005, 0.0), 0.005, 0.995);

    vec3 logoCol;
    logoCol.r = texture2D(uMap, uvR).r;
    logoCol.g = texture2D(uMap, uvMain).g;
    logoCol.b = texture2D(uMap, uvB).b;

    // Crisp circular inner glass medallion mask (r < 0.895)
    float innerMask = smoothstep(0.905, 0.87, r);
    // Subtle dark vignette near inner rim for depth
    logoCol *= mix(0.82, 1.08, smoothstep(0.92, 0.38, r));

    // Diagonal glacial frost-sheen sweeping cleanly across the medallion
    float diag = vUv.x * 0.78 + vUv.y * 0.62;
    float sweepCenter = mix(-0.35, 1.75, uSheenPhase);
    float sheenBand = exp(-pow((diag - sweepCenter) * 10.5, 2.0));
    float sheenSharp = exp(-pow((diag - sweepCenter - 0.035) * 26.0, 2.0));
    vec3 frostSheen = vec3(0.45, 0.94, 1.0) * sheenBand * 0.24 + vec3(0.95, 0.99, 1.0) * sheenSharp * 0.36;
    logoCol += frostSheen * innerMask;

    // Prismatic Cryo-Cyan to Breach-Crimson glowing energy bezel (r = 0.88..0.97)
    float angle = atan(p.y, p.x);
    float bezelMix = 0.5 + 0.5 * sin(angle * 2.0 - uTime * 1.15);
    vec3 linearCrimson = vec3(1.0, 0.015, 0.045);
    vec3 linearCyan = vec3(0.018, 0.84, 1.0);
    vec3 bezelCol = mix(linearCyan, linearCrimson, bezelMix);

    float bezelRing = exp(-pow((r - 0.905) / 0.028, 2.0));
    float innerFiligree = exp(-pow((r - 0.845) / 0.009, 2.0)) * 0.55;
    float outerHalo = smoothstep(0.995, 0.90, r) * (1.0 - innerMask) * 0.72;

    vec3 color = logoCol * innerMask * (1.0 + uPulse * 0.25 + uFlash * 0.42);
    color += bezelCol * (bezelRing * 1.45 + innerFiligree + outerHalo) * (1.0 + uFlash * 0.6);
    color += vec3(0.95, 0.98, 1.0) * bezelRing * 0.26;

    float alpha = clamp(max(innerMask, bezelRing + outerHalo), 0.0, 1.0);
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

const CRYSTAL_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const CRYSTAL_FRAGMENT = /* glsl */ `
  uniform vec3 uBaseColor;
  uniform vec3 uRimColor;
  uniform float uBoost;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float ndotv = clamp(abs(dot(normalize(vNormal), normalize(vViewDir))), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 1.8);
    vec3 col = mix(uBaseColor, uRimColor, fresnel);
    col += vec3(0.95, 0.99, 1.0) * pow(ndotv, 3.0) * 0.42;
    col *= uBoost;
    float alpha = clamp(0.45 + fresnel * 0.52, 0.0, 0.96);
    gl_FragColor = vec4(col, alpha);
  }
`;

interface OrbitCrystal {
  mesh: THREE.Mesh;
  radius: number;
  angle: number;
  speed: number;
  yOffset: number;
  bobPhase: number;
  spinSpeed: THREE.Vector3;
}

/**
 * Super FROZEN TEAM — Living Cryo-Breach 3D Core:
 * - Circular HD `super-frozen-logo.png` medallion inside a glowing cyan-to-crimson bezel
 *   with cyber-glitch chromatic micro-pulse & diagonal frost-sheen sweep
 * - Custom ShaderMaterial Glacial Aurora + Crimson Cyber-Glitch Corona
 * - 3D rotating geometric Breach-Crimson & Cryo-Cyan Warning-Triangle Energy Frames
 * - 10 faceted 3D glacial ice-crystal shards orbiting the core in true 3D space
 */
export class CryoCore3D {
  public readonly group = new THREE.Group();

  private readonly billboardGroup = new THREE.Group();
  private readonly emblemPivot = new THREE.Group();
  private readonly framesGroup = new THREE.Group();
  private readonly crystalsGroup = new THREE.Group();

  private readonly coronaMesh: THREE.Mesh;
  private readonly coronaMat: THREE.ShaderMaterial;

  private readonly medallionMesh: THREE.Mesh;
  private readonly medallionMat: THREE.ShaderMaterial;
  private logoTexture: THREE.Texture | null = null;
  private readonly fallbackTexture: THREE.CanvasTexture;

  private readonly crimsonTriOuter: THREE.LineLoop;
  private readonly crimsonTriInner: THREE.LineLoop;
  private readonly cyanTri: THREE.LineLoop;
  private readonly triMats: THREE.LineBasicMaterial[] = [];

  private readonly crystalGeo: THREE.OctahedronGeometry;
  private readonly crystalMatCyan: THREE.ShaderMaterial;
  private readonly crystalMatCrimson: THREE.ShaderMaterial;
  private readonly orbitCrystals: OrbitCrystal[] = [];

  private simTime = 0;
  private sheenTimer = 1.2;
  private flashValue = 0;
  private currentIntensity = 0.94;
  private currentGlitch = 0.16;
  private currentSpinSpeed = 0.42;
  private baseScale = 1.0;
  private isDisposed = false;

  private readonly tempQuat = new THREE.Quaternion();
  private readonly gyroEuler = new THREE.Euler();
  private readonly gyroQuat = new THREE.Quaternion();

  constructor(maxAnisotropy: number) {
    this.group.name = 'CryoCore3D';
    this.group.add(this.framesGroup);
    this.group.add(this.crystalsGroup);
    this.group.add(this.billboardGroup);
    this.billboardGroup.add(this.emblemPivot);

    // 1. Glacial Aurora + Crimson Cyber-Glitch Corona
    const coronaGeo = new THREE.PlaneGeometry(7.9, 7.9, 1, 1);
    this.coronaMat = new THREE.ShaderMaterial({
      vertexShader: CORONA_VERTEX,
      fragmentShader: CORONA_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.94 },
        uPulse: { value: 0 },
        uGlitch: { value: 0.16 },
        uFlash: { value: 0 },
      },
    });
    this.coronaMesh = new THREE.Mesh(coronaGeo, this.coronaMat);
    this.coronaMesh.position.z = -0.25;
    this.coronaMesh.renderOrder = 2;
    this.billboardGroup.add(this.coronaMesh);

    // 2. Circular `super-frozen-logo.png` Prismatic Medallion
    this.fallbackTexture = this.createFallbackLogoTexture();
    const medallionGeo = new THREE.PlaneGeometry(3.85, 3.85, 1, 1);
    this.medallionMat = new THREE.ShaderMaterial({
      vertexShader: MEDALLION_VERTEX,
      fragmentShader: MEDALLION_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uMap: { value: this.fallbackTexture },
        uTime: { value: 0 },
        uSheenPhase: { value: 0 },
        uPulse: { value: 0 },
        uFlash: { value: 0 },
        uGlitch: { value: 0.16 },
      },
    });
    this.medallionMesh = new THREE.Mesh(medallionGeo, this.medallionMat);
    this.medallionMesh.position.z = 0.08;
    this.medallionMesh.renderOrder = 10;
    this.emblemPivot.add(this.medallionMesh);

    this.loadLogoTexture(maxAnisotropy);

    // 3. 3D Rotating Geometric Warning-Triangle Energy Frames (Signature Super FROZEN motif!)
    this.crimsonTriOuter = this.createTriangleFrame(
      3.05,
      CRYO_PALETTE.breachCrimson,
      0.88
    );
    this.crimsonTriOuter.rotation.set(0.16, 0.14, 0.0);

    this.crimsonTriInner = this.createTriangleFrame(
      2.62,
      CRYO_PALETTE.alertRed,
      0.56
    );
    this.crimsonTriInner.rotation.set(-0.24, -0.22, Math.PI);

    this.cyanTri = this.createTriangleFrame(
      3.32,
      CRYO_PALETTE.cryoCyan,
      0.66
    );
    this.cyanTri.rotation.set(0.42, -0.35, Math.PI / 3);

    this.framesGroup.add(
      this.crimsonTriOuter,
      this.crimsonTriInner,
      this.cyanTri
    );

    // 4. Orbiting 3D Faceted Glacial Ice-Crystal Shards
    this.crystalGeo = new THREE.OctahedronGeometry(0.16, 0);
    this.crystalGeo.scale(0.55, 1.55, 0.55);

    this.crystalMatCyan = new THREE.ShaderMaterial({
      vertexShader: CRYSTAL_VERTEX,
      fragmentShader: CRYSTAL_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uBaseColor: { value: new THREE.Color(CRYO_PALETTE.iceBlue) },
        uRimColor: { value: new THREE.Color(CRYO_PALETTE.glacialWhite) },
        uBoost: { value: 1.15 },
      },
    });
    this.crystalMatCrimson = new THREE.ShaderMaterial({
      vertexShader: CRYSTAL_VERTEX,
      fragmentShader: CRYSTAL_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uBaseColor: { value: new THREE.Color(CRYO_PALETTE.breachCrimson) },
        uRimColor: { value: new THREE.Color(CRYO_PALETTE.cryoCyan) },
        uBoost: { value: 1.2 },
      },
    });

    for (let i = 0; i < 10; i++) {
      const isCrimsonAccent = i % 3 === 0;
      const mesh = new THREE.Mesh(
        this.crystalGeo,
        isCrimsonAccent ? this.crystalMatCrimson : this.crystalMatCyan
      );
      const s = 0.72 + (i % 4) * 0.24;
      mesh.scale.setScalar(s);
      mesh.renderOrder = 3;
      this.crystalsGroup.add(mesh);

      this.orbitCrystals.push({
        mesh,
        radius: 2.35 + (i % 3) * 0.36,
        angle: (i / 10) * Math.PI * 2,
        speed: (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 3) * 0.11),
        yOffset: ((i % 5) - 2) * 0.38,
        bobPhase: i * 1.13,
        spinSpeed: new THREE.Vector3(
          0.6 + (i % 3) * 0.35,
          0.85 + (i % 2) * 0.4,
          0.45
        ),
      });
    }
  }

  private createTriangleFrame(
    radius: number,
    colorHex: number,
    opacity: number
  ): THREE.LineLoop {
    // Subdivided equilateral triangle with chamfered cyber vertices for razor-crisp neon look
    const pts: number[] = [];
    for (let i = 0; i < 3; i++) {
      const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
      pts.push(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));

    const mat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.triMats.push(mat);

    const loop = new THREE.LineLoop(geo, mat);
    loop.renderOrder = 3;
    return loop;
  }

  private loadLogoTexture(maxAnisotropy: number): void {
    const loader = new THREE.TextureLoader();
    const baseUrl = import.meta.env.BASE_URL ?? '/';
    const logoUrl = `${baseUrl}assets/super-frozen-logo.png`;

    loader.load(logoUrl, (tex) => {
      if (this.isDisposed) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(maxAnisotropy, 8);
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.needsUpdate = true;

      if (this.logoTexture) this.logoTexture.dispose();
      this.logoTexture = tex;
      this.medallionMat.uniforms.uMap.value = tex;
    });
  }

  private createFallbackLogoTexture(): THREE.CanvasTexture {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
      grad.addColorStop(0, '#140610');
      grad.addColorStop(1, '#04060D');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = '#FF1A35';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(128, 42);
      ctx.lineTo(206, 186);
      ctx.lineTo(50, 186);
      ctx.closePath();
      ctx.stroke();

      ctx.font = '700 32px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#F2F8FF';
      ctx.fillText('SuPer', 128, 118);
      ctx.fillStyle = '#22ECFF';
      ctx.fillText('FROZEN', 128, 154);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  public setResponsiveScale(isPortrait: boolean): void {
    this.baseScale = isPortrait ? 1.04 : 1.0;
  }

  public triggerFlash(strength = 0.85): void {
    this.flashValue = Math.min(1.6, Math.max(this.flashValue, strength));
    if (this.sheenTimer > 1.1) {
      this.sheenTimer = 0.0;
    }
  }

  public update(
    dt: number,
    camera: THREE.Camera,
    stageParams: StageVisualParams,
    reducedMotion: boolean
  ): void {
    const motionScale = reducedMotion ? 0.16 : 1.0;
    this.simTime += dt * motionScale;

    this.currentIntensity = damp(
      this.currentIntensity,
      stageParams.coronaIntensity,
      3.5,
      dt
    );
    this.currentGlitch = damp(
      this.currentGlitch,
      reducedMotion ? 0.04 : stageParams.glitchIntensity,
      3.2,
      dt
    );
    this.currentSpinSpeed = damp(
      this.currentSpinSpeed,
      stageParams.frameSpinSpeed,
      3.5,
      dt
    );
    this.flashValue = damp(this.flashValue, 0, 4.8, dt);

    const heartbeat = reducedMotion
      ? 0.02
      : Math.sin(this.simTime * stageParams.corePulseRate) *
        stageParams.corePulseStrength;

    // Periodic diagonal frost-sheen sweep
    this.sheenTimer += dt * (reducedMotion ? 0.35 : 1.0);
    const interval = Math.max(1.1, stageParams.sheenInterval);
    if (this.sheenTimer >= interval) {
      this.sheenTimer -= interval;
    }
    const sheenDuration = 0.88;
    const sheenPhase =
      this.sheenTimer < sheenDuration ? this.sheenTimer / sheenDuration : 1.2;

    // Softly face camera with crisp 3D gyroscopic hover
    this.tempQuat.copy(camera.quaternion);
    this.billboardGroup.quaternion.slerp(
      this.tempQuat,
      1 - Math.exp(-10 * dt)
    );

    const floatY = reducedMotion
      ? 0
      : Math.sin(this.simTime * 1.15) * 0.1 +
        Math.sin(this.simTime * 2.15) * 0.028;
    this.billboardGroup.position.y = floatY;

    if (!reducedMotion) {
      this.gyroEuler.set(
        Math.sin(this.simTime * 0.82) * 0.075,
        Math.cos(this.simTime * 0.64) * 0.095,
        Math.sin(this.simTime * 0.46) * 0.032
      );
      this.gyroQuat.setFromEuler(this.gyroEuler);
      this.emblemPivot.quaternion.copy(this.gyroQuat);
    } else {
      this.emblemPivot.quaternion.identity();
    }

    const scalePulse =
      this.baseScale * (1.0 + heartbeat * 0.22 + this.flashValue * 0.06);
    this.emblemPivot.scale.setScalar(scalePulse);
    this.coronaMesh.scale.setScalar(
      this.baseScale * (1.0 + heartbeat * 0.4 + this.flashValue * 0.18)
    );

    this.coronaMat.uniforms.uTime.value = this.simTime;
    this.coronaMat.uniforms.uIntensity.value = this.currentIntensity;
    this.coronaMat.uniforms.uPulse.value = heartbeat;
    this.coronaMat.uniforms.uGlitch.value = this.currentGlitch;
    this.coronaMat.uniforms.uFlash.value = this.flashValue;

    this.medallionMat.uniforms.uTime.value = this.simTime;
    this.medallionMat.uniforms.uSheenPhase.value = sheenPhase;
    this.medallionMat.uniforms.uPulse.value = heartbeat;
    this.medallionMat.uniforms.uFlash.value = this.flashValue;
    this.medallionMat.uniforms.uGlitch.value = this.currentGlitch;

    // Rotate 3D Cryo Warning-Triangle Frames
    const sp = dt * this.currentSpinSpeed * motionScale;
    this.crimsonTriOuter.rotation.z += sp * 0.42;
    this.crimsonTriOuter.rotation.y += sp * 0.26;

    this.crimsonTriInner.rotation.z -= sp * 0.56;
    this.crimsonTriInner.rotation.x += sp * 0.22;

    this.cyanTri.rotation.z += sp * 0.34;
    this.cyanTri.rotation.y -= sp * 0.38;

    const frameScale = this.baseScale * (1.0 + this.flashValue * 0.09);
    this.framesGroup.scale.setScalar(frameScale);
    for (const mat of this.triMats) {
      mat.opacity = Math.min(1.0, 0.58 + this.currentIntensity * 0.22 + this.flashValue * 0.35);
    }

    // Orbit 3D Glacial Ice-Crystal Shards around the warning triangle
    this.crystalMatCyan.uniforms.uBoost.value =
      1.08 + this.currentIntensity * 0.22 + this.flashValue * 0.5;
    this.crystalMatCrimson.uniforms.uBoost.value =
      1.1 + this.currentGlitch * 0.45 + this.flashValue * 0.65;

    for (const c of this.orbitCrystals) {
      c.angle += dt * c.speed * (0.85 + this.currentSpinSpeed * 0.6) * motionScale;
      const r = c.radius * this.baseScale;
      c.mesh.position.set(
        Math.cos(c.angle) * r,
        c.yOffset + Math.sin(this.simTime * 1.6 + c.bobPhase) * 0.22,
        Math.sin(c.angle) * r
      );
      c.mesh.rotation.x += dt * c.spinSpeed.x * motionScale;
      c.mesh.rotation.y += dt * c.spinSpeed.y * motionScale;
      c.mesh.rotation.z += dt * c.spinSpeed.z * motionScale;
    }
  }

  public dispose(): void {
    this.isDisposed = true;
    this.coronaMesh.geometry.dispose();
    this.coronaMat.dispose();
    this.medallionMesh.geometry.dispose();
    this.medallionMat.dispose();
    this.fallbackTexture.dispose();
    if (this.logoTexture) {
      this.logoTexture.dispose();
      this.logoTexture = null;
    }
    this.crimsonTriOuter.geometry.dispose();
    this.crimsonTriInner.geometry.dispose();
    this.cyanTri.geometry.dispose();
    for (const m of this.triMats) m.dispose();
    this.crystalGeo.dispose();
    this.crystalMatCyan.dispose();
    this.crystalMatCrimson.dispose();
  }
}
