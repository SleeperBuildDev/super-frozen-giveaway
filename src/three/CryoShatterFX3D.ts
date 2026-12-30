import * as THREE from 'three';
import type { CryoSpriteAssets3D } from './CryoSpriteAssets3D';
import { CRYO_PALETTE } from './types';

const SHOCKWAVE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SHOCKWAVE_FRAGMENT = /* glsl */ `
  uniform float uProgress;
  uniform float uStrength;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float angle = atan(p.y, p.x);
    float ringRadius = mix(0.14, 0.94, uProgress);
    float ringWidth = mix(0.095, 0.032, uProgress);

    // Subtle crystalline hex modulation along the shockwave rim
    float crystalEdge = 1.0 + 0.025 * sin(angle * 6.0);
    float dist = abs(r * crystalEdge - ringRadius);
    float leadEdge = exp(-pow(dist / ringWidth, 2.0));
    float innerTrail = smoothstep(ringRadius - ringWidth * 3.8, ringRadius, r) *
      (1.0 - smoothstep(ringRadius, ringRadius + ringWidth * 0.8, r)) * 0.45;

    float fade = pow(1.0 - uProgress, 1.45) * smoothstep(0.0, 0.08, uProgress);
    float alpha = (leadEdge + innerTrail) * fade * uStrength;
    if (alpha < 0.005) discard;

    float colorWave = 0.5 + 0.5 * sin(angle * 3.0 + uProgress * 6.0);
    vec3 col = mix(uColorA, uColorB, colorWave);
    col = mix(col, vec3(0.96, 0.99, 1.0), leadEdge * 0.65);

    gl_FragColor = vec4(col * alpha, clamp(alpha, 0.0, 1.0));
  }
`;

const SUPERNOVA_VERTEX = /* glsl */ `
  attribute vec3 aVelocity;
  attribute float aDelay;
  attribute float aSize;
  attribute float aColorMix;
  attribute float aSpin;

  uniform float uBurstTime;
  uniform float uPixelRatio;

  varying float vAlpha;
  varying float vColorMix;
  varying float vHot;
  varying float vSpin;

  void main() {
    float t = max(0.0, uBurstTime - aDelay);

    if (uBurstTime < 0.0 || t <= 0.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      vAlpha = 0.0;
      vColorMix = aColorMix;
      vHot = 0.0;
      vSpin = 0.0;
      return;
    }

    float drag = 1.0 - exp(-t * 1.42);
    vec3 pos = aVelocity * (drag * 2.95 + t * 0.24);

    float swirl = aSpin * t * 0.68;
    float cs = cos(swirl);
    float sn = sin(swirl);
    pos.xz = mat2(cs, -sn, sn, cs) * pos.xz;
    pos.y += t * t * 0.06;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float life = clamp(t / 4.8, 0.0, 1.0);
    float flashIn = smoothstep(0.0, 0.07, t);
    float fadeOut = pow(1.0 - life, 1.8);
    float sparkle = 0.72 + 0.28 * sin(t * 18.0 + aSpin * 25.0);

    vAlpha = flashIn * fadeOut * sparkle;
    vColorMix = aColorMix;
    vHot = exp(-t * 2.5);
    vSpin = t * 2.4 + aSpin * 4.0;

    float distScale = 235.0 / max(-mvPos.z, 4.0);
    gl_PointSize = clamp(aSize * distScale * uPixelRatio * (1.28 - life * 0.55), 1.8, 30.0);
  }
`;

const SUPERNOVA_FRAGMENT = /* glsl */ `
  varying float vAlpha;
  varying float vColorMix;
  varying float vHot;
  varying float vSpin;

  void main() {
    if (vAlpha <= 0.005) discard;
    vec2 uv = gl_PointCoord - 0.5;
    float cs = cos(vSpin);
    float sn = sin(vSpin);
    vec2 p = mat2(cs, -sn, sn, cs) * uv;
    float d = length(p);
    if (d > 0.5) discard;

    // Shimmering 4-point glacial crystal spark silhouette!
    float a = atan(p.y, p.x);
    float crystalRays = pow(max(0.0, cos(a * 2.0)), 4.0);
    float core = exp(-d * d * 26.0);
    float halo = smoothstep(0.5, 0.0, d) * (0.42 + 0.45 * crystalRays);

    vec3 glacialWhite = vec3(0.95, 0.98, 1.0);
    vec3 cryoCyan = vec3(0.133, 0.925, 1.0);
    vec3 iceBlue = vec3(0.0, 0.74, 1.0);
    vec3 breachCrimson = vec3(1.0, 0.102, 0.208);

    vec3 baseCol = vColorMix < 0.34
      ? mix(glacialWhite, cryoCyan, vColorMix / 0.34)
      : (vColorMix < 0.68
        ? mix(cryoCyan, iceBlue, (vColorMix - 0.34) / 0.34)
        : mix(cryoCyan, breachCrimson, (vColorMix - 0.68) / 0.32));

    vec3 col = mix(baseCol, glacialWhite, clamp(vHot * 0.72 + core * 0.52, 0.0, 1.0));
    float alpha = (core + halo) * vAlpha;
    gl_FragColor = vec4(col * alpha, clamp(alpha, 0.0, 1.0));
  }
`;

const CLASH_SPARK_VERTEX = /* glsl */ `
  attribute vec3 aVelocity;
  attribute float aSize;
  attribute float aSeed;

  uniform float uElapsed;
  uniform float uPixelRatio;

  varying float vAlpha;
  varying float vSeed;

  void main() {
    if (uElapsed < 0.0 || uElapsed > 0.95) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      vAlpha = 0.0;
      vSeed = aSeed;
      return;
    }

    float t = uElapsed;
    float drag = 1.0 - exp(-t * 4.1);
    vec3 pos = aVelocity * (drag * 1.5 + t * 0.24);
    pos.y -= t * t * 1.3;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float life = clamp(t / 0.88, 0.0, 1.0);
    vAlpha = pow(1.0 - life, 1.55) * (0.75 + 0.25 * sin(t * 36.0 + aSeed * 19.0));
    vSeed = aSeed;

    float distScale = 215.0 / max(-mvPos.z, 3.0);
    gl_PointSize = clamp(aSize * distScale * uPixelRatio * (1.18 - life * 0.65), 1.6, 22.0);
  }
`;

const CLASH_SPARK_FRAGMENT = /* glsl */ `
  uniform vec3 uAccentColor;
  varying float vAlpha;
  varying float vSeed;

  void main() {
    if (vAlpha <= 0.01) discard;
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    float core = exp(-d * d * 28.0);
    float halo = smoothstep(0.5, 0.0, d) * 0.52;

    vec3 cryoCyan = vec3(0.133, 0.925, 1.0);
    vec3 breachCrimson = vec3(1.0, 0.102, 0.208);
    vec3 col = vSeed < 0.5 ? cryoCyan : mix(breachCrimson, uAccentColor, 0.45);
    col = mix(col, vec3(0.95, 0.99, 1.0), core * 0.72);

    float a = (core + halo) * vAlpha;
    gl_FragColor = vec4(col * a, clamp(a, 0.0, 1.0));
  }
`;

interface ShockwaveSlot {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  active: boolean;
  elapsed: number;
  duration: number;
  maxScale: number;
}

interface ShardParticle {
  active: boolean;
  age: number;
  maxAge: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  rotVel: THREE.Vector3;
  baseScale: THREE.Vector3;
  startColor: THREE.Color;
  endColor: THREE.Color;
}

interface ImpactFlashSlot {
  active: boolean;
  elapsed: number;
  duration: number;
  maxScale: number;
  sprite: THREE.Sprite;
}

interface SparkBurstSlot {
  active: boolean;
  elapsed: number;
  points: THREE.Points;
  mat: THREE.ShaderMaterial;
}

const MAX_SHARD_INSTANCES = 300;

/**
 * Super FROZEN TEAM — Cryo-Breach Event VFX Engine:
 * - Translucent 3D Cryo-Cyan Ice Shards & Breach-Crimson Splinters (1 InstancedMesh draw call!)
 * - Expanding Frost-Crimson Shockwave Ring Pool (final10 beats, 1v1 crashes, supernova)
 * - Blazing 4-Point Glacial Star-Flash + GPU Cyber Impact Sparks
 * - 900+ GPU-particle Glacial Cyan & Breach-Crimson Supernova Crystal Explosion
 */
export class CryoShatterFX3D {
  public readonly group = new THREE.Group();

  private readonly shockwaves: ShockwaveSlot[] = [];

  private readonly shardMesh: THREE.InstancedMesh;
  private readonly shards: ShardParticle[] = [];
  private shardCursor = 0;
  private readonly shardDummy = new THREE.Object3D();
  private readonly shardColorTmp = new THREE.Color();

  private readonly impactFlashes: ImpactFlashSlot[] = [];
  private readonly sparkBursts: SparkBurstSlot[] = [];
  private sparkCursor = 0;

  private readonly supernovaPoints: THREE.Points;
  private readonly supernovaMat: THREE.ShaderMaterial;
  private supernovaActive = false;
  private supernovaElapsed = -1;

  constructor(
    assets: CryoSpriteAssets3D,
    isCompactMobile: boolean,
    pixelRatio: number
  ) {
    this.group.name = 'CryoShatterFX3D';

    // 1. Expanding Frost-Crimson Shockwave Ring Pool (10 slots)
    const shockGeo = new THREE.PlaneGeometry(2.0, 2.0, 1, 1);
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: SHOCKWAVE_VERTEX,
        fragmentShader: SHOCKWAVE_FRAGMENT,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uProgress: { value: 0 },
          uStrength: { value: 1.0 },
          uColorA: { value: new THREE.Color(CRYO_PALETTE.cryoCyan) },
          uColorB: { value: new THREE.Color(CRYO_PALETTE.breachCrimson) },
        },
      });
      const mesh = new THREE.Mesh(shockGeo, mat);
      mesh.visible = false;
      mesh.renderOrder = 16;
      this.group.add(mesh);

      this.shockwaves.push({
        mesh,
        mat,
        active: false,
        elapsed: 0,
        duration: 1.0,
        maxScale: 10,
      });
    }

    // 2. 3D Translucent Cryo-Cyan Ice & Crimson Crystal Shards (1 InstancedMesh draw call!)
    const shardGeo = new THREE.OctahedronGeometry(0.115, 0);
    const shardMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.shardMesh = new THREE.InstancedMesh(
      shardGeo,
      shardMat,
      MAX_SHARD_INSTANCES
    );
    this.shardMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.shardMesh.frustumCulled = false;
    this.shardMesh.renderOrder = 17;

    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    const initCol = new THREE.Color(CRYO_PALETTE.cryoCyan);
    for (let i = 0; i < MAX_SHARD_INSTANCES; i++) {
      this.shardMesh.setMatrixAt(i, zeroMat);
      this.shardMesh.setColorAt(i, initCol);
      this.shards.push({
        active: false,
        age: 0,
        maxAge: 1,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(),
        rotVel: new THREE.Vector3(),
        baseScale: new THREE.Vector3(1, 1, 1),
        startColor: new THREE.Color(0xf2f8ff),
        endColor: new THREE.Color(CRYO_PALETTE.cryoCyan),
      });
    }
    this.shardMesh.instanceMatrix.needsUpdate = true;
    if (this.shardMesh.instanceColor) {
      this.shardMesh.instanceColor.needsUpdate = true;
    }
    this.group.add(this.shardMesh);

    // 3. 4-Point Glacial Star-Flash Sprite Pool (3 slots)
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.SpriteMaterial({
        map: assets.flareTexture,
        color: 0xf2f8ff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.renderOrder = 19;
      this.group.add(sprite);
      this.impactFlashes.push({
        active: false,
        elapsed: 0,
        duration: 0.3,
        maxScale: 4.4,
        sprite,
      });
    }

    // 4. GPU Crimson-Cyan Cyber Impact Spark Bursts (4 slots x 56-72 sparks)
    const sparksPerBurst = isCompactMobile ? 56 : 72;
    for (let b = 0; b < 4; b++) {
      const sPos = new Float32Array(sparksPerBurst * 3);
      const sVel = new Float32Array(sparksPerBurst * 3);
      const sSize = new Float32Array(sparksPerBurst);
      const sSeed = new Float32Array(sparksPerBurst);

      for (let i = 0; i < sparksPerBurst; i++) {
        const theta = Math.random() * Math.PI * 2;
        const u = Math.random();
        const phi = Math.acos(2 * u - 1);
        const speed = 2.6 + Math.pow(Math.random(), 0.7) * 5.8;
        sVel[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
        sVel[i * 3 + 1] = Math.cos(phi) * speed;
        sVel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
        sSize[i] = 0.38 + Math.random() * 0.95;
        sSeed[i] = Math.random();
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
      geo.setAttribute('aVelocity', new THREE.BufferAttribute(sVel, 3));
      geo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
      geo.setAttribute('aSeed', new THREE.BufferAttribute(sSeed, 1));

      const mat = new THREE.ShaderMaterial({
        vertexShader: CLASH_SPARK_VERTEX,
        fragmentShader: CLASH_SPARK_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uElapsed: { value: -1 },
          uPixelRatio: { value: pixelRatio },
          uAccentColor: { value: new THREE.Color(CRYO_PALETTE.breachCrimson) },
        },
      });
      const points = new THREE.Points(geo, mat);
      points.frustumCulled = false;
      points.renderOrder = 18;
      this.group.add(points);

      this.sparkBursts.push({
        active: false,
        elapsed: -1,
        points,
        mat,
      });
    }

    // 5. 900+ GPU-Particle Glacial Cyan & Breach-Crimson Supernova Crystal Explosion
    const count = isCompactMobile ? 900 : 1080;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const delays = new Float32Array(count);
    const sizes = new Float32Array(count);
    const colorMix = new Float32Array(count);
    const spins = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const isEquatorial = i % 3 === 0;
      const theta = Math.random() * Math.PI * 2;
      let vx: number;
      let vy: number;
      let vz: number;

      if (isEquatorial) {
        const speed = 2.7 + Math.random() * 4.6;
        vx = Math.cos(theta) * speed;
        vy = (Math.random() - 0.5) * 1.4;
        vz = Math.sin(theta) * speed;
      } else {
        const u = Math.random();
        const phi = Math.acos(2 * u - 1);
        const speed = 1.6 + Math.pow(Math.random(), 0.72) * 5.4;
        vx = Math.sin(phi) * Math.cos(theta) * speed;
        vy = Math.cos(phi) * speed;
        vz = Math.sin(phi) * Math.sin(theta) * speed;
      }

      velocities[i * 3] = vx;
      velocities[i * 3 + 1] = vy;
      velocities[i * 3 + 2] = vz;
      delays[i] = Math.random() * 0.14;
      sizes[i] = 0.48 + Math.pow(Math.random(), 1.6) * 1.7;
      colorMix[i] = Math.random();
      spins[i] = (Math.random() - 0.5) * 2.4;
    }

    const supernovaGeo = new THREE.BufferGeometry();
    supernovaGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3)
    );
    supernovaGeo.setAttribute(
      'aVelocity',
      new THREE.BufferAttribute(velocities, 3)
    );
    supernovaGeo.setAttribute('aDelay', new THREE.BufferAttribute(delays, 1));
    supernovaGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    supernovaGeo.setAttribute(
      'aColorMix',
      new THREE.BufferAttribute(colorMix, 1)
    );
    supernovaGeo.setAttribute('aSpin', new THREE.BufferAttribute(spins, 1));

    this.supernovaMat = new THREE.ShaderMaterial({
      vertexShader: SUPERNOVA_VERTEX,
      fragmentShader: SUPERNOVA_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uBurstTime: { value: -1 },
        uPixelRatio: { value: pixelRatio },
      },
    });
    this.supernovaPoints = new THREE.Points(supernovaGeo, this.supernovaMat);
    this.supernovaPoints.frustumCulled = false;
    this.supernovaPoints.renderOrder = 18;
    this.group.add(this.supernovaPoints);
  }

  public setPixelRatio(ratio: number): void {
    this.supernovaMat.uniforms.uPixelRatio.value = ratio;
    for (const burst of this.sparkBursts) {
      burst.mat.uniforms.uPixelRatio.value = ratio;
    }
  }

  public emitShockwave(options?: {
    position?: THREE.Vector3;
    quaternion?: THREE.Quaternion;
    maxScale?: number;
    duration?: number;
    strength?: number;
    tiltX?: number;
    tiltZ?: number;
    colorA?: number;
    colorB?: number;
  }): void {
    const slot =
      this.shockwaves.find((s) => !s.active) ?? this.shockwaves[0];
    slot.active = true;
    slot.elapsed = 0;
    slot.duration = options?.duration ?? 1.0;
    slot.maxScale = options?.maxScale ?? 9.5;
    slot.mat.uniforms.uProgress.value = 0;
    slot.mat.uniforms.uStrength.value = options?.strength ?? 1.0;
    slot.mat.uniforms.uColorA.value.setHex(
      options?.colorA ?? CRYO_PALETTE.cryoCyan
    );
    slot.mat.uniforms.uColorB.value.setHex(
      options?.colorB ?? CRYO_PALETTE.breachCrimson
    );

    if (options?.position) {
      slot.mesh.position.copy(options.position);
    } else {
      slot.mesh.position.set(0, 0, 0);
    }

    if (options?.quaternion) {
      slot.mesh.quaternion.copy(options.quaternion);
    } else {
      slot.mesh.rotation.set(
        options?.tiltX ?? 0.32 + (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 0.4,
        options?.tiltZ ?? (Math.random() - 0.5) * 0.5
      );
    }
    slot.mesh.scale.setScalar(0.5);
    slot.mesh.visible = true;
  }

  /**
   * Shatter an eliminated teammate ball into 56–92 translucent Cryo-Cyan ice crystal
   * shards + Breach-Crimson cyber sparks + 4-point glacial flash + frost shockwave!
   */
  public triggerCryoShatter(
    impactPos: THREE.Vector3,
    tierColorHex: number,
    cameraQuat: THREE.Quaternion,
    isFinal: boolean
  ): void {
    const shardCount = isFinal ? 92 : 56;
    const baseSpeed = isFinal ? 7.6 : 5.6;

    for (let i = 0; i < shardCount; i++) {
      const shard = this.shards[this.shardCursor];
      this.shardCursor = (this.shardCursor + 1) % MAX_SHARD_INSTANCES;

      const theta = Math.random() * Math.PI * 2;
      const u = Math.random();
      const phi = Math.acos(2 * u - 1);
      const speed = baseSpeed * (0.45 + Math.pow(Math.random(), 0.75) * 0.98);

      shard.active = true;
      shard.age = 0;
      shard.maxAge = (isFinal ? 1.3 : 0.88) + Math.random() * 0.38;
      shard.pos.copy(impactPos);
      shard.vel.set(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed + 0.75,
        Math.sin(phi) * Math.sin(theta) * speed
      );
      shard.rot.set(
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2
      );
      shard.rotVel.set(
        (Math.random() - 0.5) * 15,
        (Math.random() - 0.5) * 15,
        (Math.random() - 0.5) * 15
      );
      // Sharp faceted icicle/diamond crystal splinters
      const s = (isFinal ? 1.38 : 1.04) * (0.52 + Math.random() * 1.1);
      shard.baseScale.set(s * 0.52, s * 1.65, s * 0.42);

      // 65% Cryo-Cyan glacial ice shards + 35% Breach-Crimson cyber shards
      const isCrimsonShard = i % 3 === 0;
      shard.startColor.setHex(CRYO_PALETTE.glacialWhite);
      shard.endColor.setHex(
        isCrimsonShard ? CRYO_PALETTE.breachCrimson : CRYO_PALETTE.cryoCyan
      );
    }

    // 4-point glacial collision star-flash
    const flash =
      this.impactFlashes.find((f) => !f.active) ?? this.impactFlashes[0];
    flash.active = true;
    flash.elapsed = 0;
    flash.duration = isFinal ? 0.5 : 0.3;
    flash.maxScale = isFinal ? 7.0 : 4.4;
    flash.sprite.position.copy(impactPos);
    flash.sprite.scale.setScalar(0.8);
    (flash.sprite.material as THREE.SpriteMaterial).opacity = 1.0;
    flash.sprite.visible = true;

    // GPU Crimson-Cyan Cyber Sparks
    const spark = this.sparkBursts[this.sparkCursor];
    this.sparkCursor = (this.sparkCursor + 1) % this.sparkBursts.length;
    spark.active = true;
    spark.elapsed = 0;
    spark.points.position.copy(impactPos);
    spark.mat.uniforms.uElapsed.value = 0;
    spark.mat.uniforms.uAccentColor.value.setHex(tierColorHex);

    // Expanding frost-crimson impact shockwave ring directly at collision!
    this.emitShockwave({
      position: impactPos,
      quaternion: cameraQuat,
      maxScale: isFinal ? 10.2 : 5.6,
      duration: isFinal ? 0.98 : 0.64,
      strength: isFinal ? 1.4 : 1.08,
      colorA: CRYO_PALETTE.cryoCyan,
      colorB: CRYO_PALETTE.breachCrimson,
    });
    if (isFinal) {
      this.emitShockwave({
        position: impactPos,
        quaternion: cameraQuat,
        maxScale: 14.2,
        duration: 1.3,
        strength: 1.2,
        colorA: CRYO_PALETTE.breachCrimson,
        colorB: CRYO_PALETTE.glacialWhite,
      });
    }
  }

  /**
   * Detonate the 900+ GPU-particle Glacial Cyan & Breach-Crimson Supernova Crystal Explosion!
   */
  public triggerSupernova(): void {
    this.supernovaActive = true;
    this.supernovaElapsed = 0;
    this.supernovaMat.uniforms.uBurstTime.value = 0;

    this.emitShockwave({
      maxScale: 14.8,
      duration: 1.35,
      strength: 1.38,
      tiltX: 0.25,
      tiltZ: -0.22,
      colorA: CRYO_PALETTE.cryoCyan,
      colorB: CRYO_PALETTE.breachCrimson,
    });
    this.emitShockwave({
      maxScale: 12.6,
      duration: 1.15,
      strength: 1.12,
      tiltX: 1.15,
      tiltZ: 0.35,
      colorA: CRYO_PALETTE.glacialWhite,
      colorB: CRYO_PALETTE.cryoCyan,
    });
    this.emitShockwave({
      maxScale: 16.8,
      duration: 1.65,
      strength: 0.95,
      tiltX: -0.42,
      tiltZ: 0.48,
      colorA: CRYO_PALETTE.breachCrimson,
      colorB: CRYO_PALETTE.iceBlue,
    });
  }

  public resetSupernova(): void {
    this.supernovaActive = false;
    this.supernovaElapsed = -1;
    this.supernovaMat.uniforms.uBurstTime.value = -1;
  }

  public update(dt: number, reducedMotion: boolean): void {
    // 1. Update shockwaves
    for (const sw of this.shockwaves) {
      if (!sw.active) continue;
      sw.elapsed += dt;
      const p = Math.min(1, sw.elapsed / sw.duration);
      const eased = 1 - Math.pow(1 - p, 2.3);
      sw.mat.uniforms.uProgress.value = eased;
      sw.mesh.scale.setScalar(0.6 + eased * sw.maxScale);
      if (p >= 1) {
        sw.active = false;
        sw.mesh.visible = false;
      }
    }

    // 2. Update 3D Instanced Ice-Crystal Shards
    let anyShardDirty = false;
    const dragFactor = Math.exp(-2.1 * dt);
    for (let i = 0; i < MAX_SHARD_INSTANCES; i++) {
      const s = this.shards[i];
      if (!s.active) continue;
      anyShardDirty = true;

      s.age += dt;
      const life = Math.min(1, s.age / s.maxAge);
      if (life >= 1) {
        s.active = false;
        this.shardDummy.position.set(0, 0, 0);
        this.shardDummy.scale.set(0, 0, 0);
        this.shardDummy.updateMatrix();
        this.shardMesh.setMatrixAt(i, this.shardDummy.matrix);
        continue;
      }

      s.vel.multiplyScalar(dragFactor);
      s.vel.y -= 2.3 * dt;
      s.pos.addScaledVector(s.vel, dt);
      s.rot.x += s.rotVel.x * dt;
      s.rot.y += s.rotVel.y * dt;
      s.rot.z += s.rotVel.z * dt;

      const shrink = Math.pow(1 - life, 1.35);
      this.shardDummy.position.copy(s.pos);
      this.shardDummy.rotation.copy(s.rot);
      this.shardDummy.scale.set(
        s.baseScale.x * shrink,
        s.baseScale.y * shrink,
        s.baseScale.z * shrink
      );
      this.shardDummy.updateMatrix();
      this.shardMesh.setMatrixAt(i, this.shardDummy.matrix);

      this.shardColorTmp
        .copy(s.startColor)
        .lerp(s.endColor, Math.min(1, life * 2.2));
      this.shardMesh.setColorAt(i, this.shardColorTmp);
    }
    if (anyShardDirty) {
      this.shardMesh.instanceMatrix.needsUpdate = true;
      if (this.shardMesh.instanceColor) {
        this.shardMesh.instanceColor.needsUpdate = true;
      }
    }

    // 3. Update Impact Star-Flashes
    for (const f of this.impactFlashes) {
      if (!f.active) continue;
      f.elapsed += dt;
      const p = Math.min(1, f.elapsed / f.duration);
      const scale = 0.8 + Math.sin(p * Math.PI * 0.65) * f.maxScale;
      f.sprite.scale.setScalar(scale);
      (f.sprite.material as THREE.SpriteMaterial).opacity = Math.pow(
        1 - p,
        1.7
      );
      if (p >= 1) {
        f.active = false;
        f.sprite.visible = false;
      }
    }

    // 4. Update GPU Cyber Spark Bursts
    for (const b of this.sparkBursts) {
      if (!b.active) continue;
      b.elapsed += dt;
      b.mat.uniforms.uElapsed.value = b.elapsed;
      if (b.elapsed > 0.96) {
        b.active = false;
        b.elapsed = -1;
        b.mat.uniforms.uElapsed.value = -1;
      }
    }

    // 5. Update GPU Glacial-Crimson Supernova Burst
    if (this.supernovaActive) {
      this.supernovaElapsed += dt * (reducedMotion ? 0.65 : 1.0);
      this.supernovaMat.uniforms.uBurstTime.value = this.supernovaElapsed;
      if (this.supernovaElapsed > 5.2) {
        this.supernovaActive = false;
      }
    }
  }

  public dispose(): void {
    if (this.shockwaves.length > 0) {
      this.shockwaves[0].mesh.geometry.dispose();
    }
    for (const sw of this.shockwaves) sw.mat.dispose();
    this.shardMesh.geometry.dispose();
    (this.shardMesh.material as THREE.Material).dispose();
    for (const f of this.impactFlashes) {
      (f.sprite.material as THREE.SpriteMaterial).dispose();
    }
    for (const b of this.sparkBursts) {
      b.points.geometry.dispose();
      b.mat.dispose();
    }
    this.supernovaPoints.geometry.dispose();
    this.supernovaMat.dispose();
  }
}
