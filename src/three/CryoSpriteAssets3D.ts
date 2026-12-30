import * as THREE from 'three';
import type { SquadMember, SquadTier } from '../types/giveaway';
import { TIER_VISUALS, extractMemberMonogram } from './types';

export type LabelVariant = 'normal' | 'founder' | 'duelist' | 'winner';
export type AvatarVariant = 'normal' | 'winner';

export interface LabelSpriteEntry {
  texture: THREE.CanvasTexture;
  aspect: number;
  variant: LabelVariant;
}

interface MemberAvatarRecord {
  member: SquadMember;
  variant: AvatarVariant;
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  loadedImage: HTMLImageElement | null;
}

/**
 * Shared Cryo-Breach procedural textures (cyan/crimson halos & 4-point glacial star flare),
 * high-DPI bilingual (EN + Burmese + Cyrillic) name pills, and REAL Telegram Profile Photo
 * 3D circular glass-bezel fighter ball textures!
 */
export class CryoSpriteAssets3D {
  public readonly cyanHaloTexture: THREE.CanvasTexture;
  public readonly crimsonHaloTexture: THREE.CanvasTexture;
  public readonly flareTexture: THREE.CanvasTexture;

  private readonly labelCache = new Map<string, LabelSpriteEntry>();
  private readonly avatarCache = new Map<string, MemberAvatarRecord>();
  private readonly rawImageCache = new Map<string, HTMLImageElement>();
  private readonly loadingImages = new Map<string, Array<(img: HTMLImageElement) => void>>();
  private isDisposed = false;

  constructor() {
    this.cyanHaloTexture = this.createRadialGlowTexture([
      [0.0, 'rgba(242, 248, 255, 1.0)'],
      [0.2, 'rgba(34, 236, 255, 0.92)'],
      [0.48, 'rgba(0, 200, 255, 0.42)'],
      [0.76, 'rgba(0, 120, 255, 0.12)'],
      [1.0, 'rgba(0, 120, 255, 0.0)'],
    ]);

    this.crimsonHaloTexture = this.createRadialGlowTexture([
      [0.0, 'rgba(255, 240, 244, 1.0)'],
      [0.2, 'rgba(255, 26, 53, 0.94)'],
      [0.48, 'rgba(224, 10, 36, 0.46)'],
      [0.76, 'rgba(34, 236, 255, 0.14)'],
      [1.0, 'rgba(224, 10, 36, 0.0)'],
    ]);

    this.flareTexture = this.createGlacialStarFlareTexture();

    // Refresh pill canvases once custom Pyidaungsu / Chakra Petch fonts settle
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (this.isDisposed) return;
        this.rerenderAllLabels();
      });
    }
  }

  private createRadialGlowTexture(
    stops: Array<[number, string]>
  ): THREE.CanvasTexture {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const half = size / 2;
      const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
      for (const [offset, color] of stops) {
        grad.addColorStop(offset, color);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  /**
   * 4-point crisp glacial-white & cyan/crimson star flare matching the star under SuPer Frozen!
   */
  private createGlacialStarFlareTexture(): THREE.CanvasTexture {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const c = size / 2;
      ctx.clearRect(0, 0, size, size);

      const baseGrad = ctx.createRadialGradient(c, c, 0, c, c, c * 0.62);
      baseGrad.addColorStop(0, 'rgba(242, 248, 255, 0.98)');
      baseGrad.addColorStop(0.24, 'rgba(34, 236, 255, 0.68)');
      baseGrad.addColorStop(0.55, 'rgba(255, 26, 53, 0.24)');
      baseGrad.addColorStop(1, 'rgba(255, 26, 53, 0)');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, size, size);

      ctx.save();
      ctx.translate(c, c);
      for (const angle of [0, Math.PI / 2]) {
        ctx.save();
        ctx.rotate(angle);
        const rayGrad = ctx.createLinearGradient(-c, 0, c, 0);
        rayGrad.addColorStop(0, 'rgba(255, 26, 53, 0)');
        rayGrad.addColorStop(0.26, 'rgba(34, 236, 255, 0.55)');
        rayGrad.addColorStop(0.5, 'rgba(255, 255, 255, 1)');
        rayGrad.addColorStop(0.74, 'rgba(34, 236, 255, 0.55)');
        rayGrad.addColorStop(1, 'rgba(255, 26, 53, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(-c * 0.96, 0);
        ctx.quadraticCurveTo(0, -4.4, c * 0.96, 0);
        ctx.quadraticCurveTo(0, 4.4, -c * 0.96, 0);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  /**
   * Returns a crisp 256x256 circular 3D Glass-Bezel Fighter Ball texture displaying the
   * teammate's REAL Telegram Profile Picture (with instant styled monogram placeholder until WebP finishes loading!).
   */
  public getMemberPhotoBallTexture(
    member: SquadMember,
    variant: AvatarVariant
  ): THREE.CanvasTexture {
    const key = `${variant}::${member.id}`;
    const existing = this.avatarCache.get(key);
    if (existing) return existing.texture;

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;

    const cachedImg = this.rawImageCache.get(member.avatarPath) ?? null;
    const record: MemberAvatarRecord = {
      member,
      variant,
      canvas,
      texture,
      loadedImage: cachedImg,
    };
    this.avatarCache.set(key, record);

    // Draw immediately (real photo if already cached, else crisp cryo monogram placeholder — NEVER black/blank!)
    this.paintPhotoBallCanvas(record);

    if (!cachedImg) {
      this.loadMemberImage(member.avatarPath, (img) => {
        if (this.isDisposed) return;
        record.loadedImage = img;
        this.paintPhotoBallCanvas(record);
      });
    }

    return texture;
  }

  private loadMemberImage(
    avatarPath: string,
    onLoaded: (img: HTMLImageElement) => void
  ): void {
    const existing = this.rawImageCache.get(avatarPath);
    if (existing) {
      onLoaded(existing);
      return;
    }

    const waiters = this.loadingImages.get(avatarPath);
    if (waiters) {
      waiters.push(onLoaded);
      return;
    }

    this.loadingImages.set(avatarPath, [onLoaded]);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    const baseUrl = import.meta.env.BASE_URL ?? '/';
    const normalizedPath = avatarPath.replace(/^\/+/, '');

    img.onload = () => {
      if (this.isDisposed) return;
      this.rawImageCache.set(avatarPath, img);
      const list = this.loadingImages.get(avatarPath) ?? [];
      this.loadingImages.delete(avatarPath);
      for (const cb of list) cb(img);
    };
    img.onerror = () => {
      this.loadingImages.delete(avatarPath);
    };
    img.src = `${baseUrl}${normalizedPath}`;
  }

  private paintPhotoBallCanvas(record: MemberAvatarRecord): void {
    const { canvas, member, variant, loadedImage, texture } = record;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const c = size / 2;
    const r = size * 0.415;
    const tierDef = TIER_VISUALS[member.tier];

    ctx.clearRect(0, 0, size, size);

    // 1. Soft outer Cryo/Crimson rim bloom
    const outerBloom = ctx.createRadialGradient(c, c, r * 0.78, c, c, c);
    if (variant === 'winner') {
      outerBloom.addColorStop(0, 'rgba(34, 236, 255, 0.78)');
      outerBloom.addColorStop(0.55, 'rgba(255, 26, 53, 0.45)');
      outerBloom.addColorStop(1, 'rgba(255, 26, 53, 0)');
    } else if (tierDef.hasDualHalo) {
      outerBloom.addColorStop(0, 'rgba(255, 26, 53, 0.62)');
      outerBloom.addColorStop(0.62, 'rgba(34, 236, 255, 0.25)');
      outerBloom.addColorStop(1, 'rgba(34, 236, 255, 0)');
    } else {
      outerBloom.addColorStop(0, 'rgba(34, 236, 255, 0.44)');
      outerBloom.addColorStop(1, 'rgba(0, 200, 255, 0)');
    }
    ctx.fillStyle = outerBloom;
    ctx.fillRect(0, 0, size, size);

    // 2. Clipped Circular Medallion Interior (REAL Telegram Avatar Photo or styled monogram fallback)
    ctx.save();
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.clip();

    if (loadedImage && loadedImage.naturalWidth > 0) {
      // Draw actual circular Telegram profile picture edge-to-edge cleanly
      const drawSize = r * 2.02;
      ctx.drawImage(
        loadedImage,
        c - drawSize / 2,
        c - drawSize / 2,
        drawSize,
        drawSize
      );

      // Subtle inner spherical rim shading so real photo looks genuinely 3D glass-encased!
      const shadeGrad = ctx.createRadialGradient(
        c - r * 0.22,
        c - r * 0.24,
        r * 0.56,
        c,
        c,
        r * 1.04
      );
      shadeGrad.addColorStop(0, 'rgba(242, 248, 255, 0.0)');
      shadeGrad.addColorStop(0.76, 'rgba(4, 6, 13, 0.08)');
      shadeGrad.addColorStop(1, 'rgba(4, 6, 13, 0.52)');
      ctx.fillStyle = shadeGrad;
      ctx.fillRect(c - r, c - r, r * 2, r * 2);
    } else {
      // Instant stylized Cryo-Breach monogram placeholder while WebP loads (<150ms)
      const bgGrad = ctx.createRadialGradient(
        c - r * 0.3,
        c - r * 0.3,
        r * 0.1,
        c,
        c,
        r * 1.1
      );
      bgGrad.addColorStop(0, tierDef.cssBgA);
      bgGrad.addColorStop(1, tierDef.cssBgB);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(c - r, c - r, r * 2, r * 2);

      const monogram = extractMemberMonogram(member.shortLabel, member.slug);
      ctx.font =
        '700 66px "Chakra Petch", "Pyidaungsu", "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#F2F8FF';
      ctx.fillText(monogram, c, c + 4);
    }

    // Crisp upper-left glacial crystal specular glass sheen
    ctx.beginPath();
    ctx.ellipse(
      c - r * 0.24,
      c - r * 0.46,
      r * 0.44,
      r * 0.18,
      -0.4,
      0,
      Math.PI * 2
    );
    const specGrad = ctx.createLinearGradient(c - r, c - r, c, c);
    specGrad.addColorStop(0, 'rgba(242, 248, 255, 0.42)');
    specGrad.addColorStop(1, 'rgba(242, 248, 255, 0.0)');
    ctx.fillStyle = specGrad;
    ctx.fill();

    ctx.restore();

    // 3. Tier-Colored Prismatic Metallic Outer Bezel
    const rimGrad = ctx.createLinearGradient(c - r, c - r, c + r, c + r);
    if (variant === 'winner') {
      rimGrad.addColorStop(0, '#F2F8FF');
      rimGrad.addColorStop(0.32, '#22ECFF');
      rimGrad.addColorStop(0.68, '#FF1A35');
      rimGrad.addColorStop(1, '#F2F8FF');
    } else {
      rimGrad.addColorStop(0, '#F2F8FF');
      rimGrad.addColorStop(0.3, tierDef.cssRingA);
      rimGrad.addColorStop(0.75, tierDef.cssRingB);
      rimGrad.addColorStop(1, '#F2F8FF');
    }

    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth =
      variant === 'winner'
        ? 11
        : tierDef.hasDualHalo
          ? 9.5
          : member.tier === 'admin'
            ? 7.8
            : 6.5;
    ctx.stroke();

    // Secondary outer cyber-ring for Owner / Founders / Winner
    if (variant === 'winner' || tierDef.hasDualHalo) {
      ctx.beginPath();
      ctx.arc(c, c, r + 9, 0, Math.PI * 2);
      ctx.strokeStyle =
        variant === 'winner'
          ? 'rgba(34, 236, 255, 0.85)'
          : 'rgba(34, 236, 255, 0.58)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }

    // Crisp silver-cyan jeweled crown crest perched atop Owner / Founders / Winner
    if (variant === 'winner' || tierDef.hasCrownBadge) {
      this.drawCryoCrown(
        ctx,
        c,
        c - r - 4,
        variant === 'winner' ? 20 : 16,
        variant === 'winner' ? '#22ECFF' : '#FF1A35'
      );
    }

    texture.needsUpdate = true;
  }

  public getLabelTexture(
    rawText: string,
    variant: LabelVariant,
    tier: SquadTier
  ): LabelSpriteEntry {
    const key = `${variant}::${tier}::${rawText}`;
    const existing = this.labelCache.get(key);
    if (existing) return existing;

    const entry = this.renderPillTexture(rawText, variant, tier);
    this.labelCache.set(key, entry);
    return entry;
  }

  private rerenderAllLabels(): void {
    for (const [key, existing] of this.labelCache.entries()) {
      const parts = key.split('::');
      if (parts.length < 3) continue;
      const variant = parts[0] as LabelVariant;
      const tier = parts[1] as SquadTier;
      const rawText = parts.slice(2).join('::');
      const canvas = existing.texture.image as HTMLCanvasElement | undefined;
      if (!canvas) continue;
      const aspect = this.paintPillCanvas(canvas, rawText, variant, tier);
      existing.aspect = aspect;
      existing.texture.needsUpdate = true;
    }
  }

  private renderPillTexture(
    rawText: string,
    variant: LabelVariant,
    tier: SquadTier
  ): LabelSpriteEntry {
    const canvas = document.createElement('canvas');
    const aspect = this.paintPillCanvas(canvas, rawText, variant, tier);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;

    return {
      texture,
      aspect,
      variant,
    };
  }

  private paintPillCanvas(
    canvas: HTMLCanvasElement,
    rawText: string,
    variant: LabelVariant,
    tier: SquadTier
  ): number {
    const scale = 2;
    const chars = Array.from(rawText.trim());
    const maxLen = 15;
    const text =
      chars.length > maxLen ? `${chars.slice(0, maxLen - 1).join('')}…` : rawText.trim();

    const hasMyanmar = /[\u1000-\u109F]/.test(text);
    const fontWeight = variant === 'winner' || variant === 'duelist' ? 700 : 600;
    const fontSize =
      variant === 'winner'
        ? 28
        : variant === 'duelist'
          ? 26
          : variant === 'founder'
            ? 23
            : 22;
    const fontFamily = hasMyanmar
      ? '"Pyidaungsu", "MyanmarSquare", "Space Grotesk", sans-serif'
      : '"Space Grotesk", "Chakra Petch", "Pyidaungsu", ui-sans-serif, system-ui, sans-serif';
    const font = `${fontWeight} ${fontSize}px ${fontFamily}`;

    const measureCanvas = document.createElement('canvas');
    const measureCtx = measureCanvas.getContext('2d');
    let textWidth = chars.length * fontSize * 0.64;
    if (measureCtx) {
      measureCtx.font = font;
      textWidth = measureCtx.measureText(text).width;
    }

    const isFounderTier = tier === 'owner' || tier === 'founder';
    const iconSlot = variant === 'winner' || isFounderTier ? 24 : 16;
    const padX = variant === 'winner' || variant === 'duelist' ? 20 : 16;
    // Extra generous vertical padding for stacked Burmese glyphs (zero clipping!)
    const padY = hasMyanmar ? 16 : variant === 'winner' || variant === 'duelist' ? 13 : 11;
    const glowMargin =
      variant === 'winner' || variant === 'duelist' ? 14 : 9;

    const pillW = Math.ceil(textWidth + iconSlot + padX * 2);
    const pillH = Math.ceil(fontSize + padY * 2);
    const logicalW = pillW + glowMargin * 2;
    const logicalH = pillH + glowMargin * 2;

    canvas.width = logicalW * scale;
    canvas.height = logicalH * scale;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.scale(scale, scale);
      ctx.clearRect(0, 0, logicalW, logicalH);

      const x = glowMargin;
      const y = glowMargin;
      const radius = pillH * 0.42; // Sleek cyber-chamfered pill feel

      // Glow aura for winner / duelist / founders
      if (variant === 'winner' || variant === 'duelist' || isFounderTier) {
        ctx.save();
        ctx.shadowColor =
          variant === 'winner'
            ? 'rgba(34, 236, 255, 0.85)'
            : isFounderTier
              ? 'rgba(255, 26, 53, 0.62)'
              : 'rgba(34, 236, 255, 0.62)';
        ctx.shadowBlur = variant === 'winner' ? 16 : 10;
        this.drawRoundedRect(ctx, x, y, pillW, pillH, radius);
        ctx.fillStyle = 'rgba(6, 10, 20, 0.94)';
        ctx.fill();
        ctx.restore();
      }

      // Frosted Cryo-Obsidian surface
      this.drawRoundedRect(ctx, x, y, pillW, pillH, radius);
      const bgGrad = ctx.createLinearGradient(x, y, x, y + pillH);
      if (variant === 'winner') {
        bgGrad.addColorStop(0, 'rgba(18, 10, 28, 0.96)');
        bgGrad.addColorStop(1, 'rgba(4, 16, 28, 0.96)');
      } else if (variant === 'duelist') {
        bgGrad.addColorStop(0, 'rgba(16, 8, 20, 0.95)');
        bgGrad.addColorStop(1, 'rgba(6, 12, 24, 0.95)');
      } else if (isFounderTier) {
        bgGrad.addColorStop(0, 'rgba(24, 7, 16, 0.92)');
        bgGrad.addColorStop(1, 'rgba(6, 10, 20, 0.92)');
      } else {
        bgGrad.addColorStop(0, 'rgba(8, 14, 26, 0.90)');
        bgGrad.addColorStop(1, 'rgba(4, 7, 15, 0.90)');
      }
      ctx.fillStyle = bgGrad;
      ctx.fill();

      // Razor-sharp Cryo-Cyan / Breach-Crimson border
      this.drawRoundedRect(ctx, x, y, pillW, pillH, radius);
      const borderGrad = ctx.createLinearGradient(x, y, x + pillW, y + pillH);
      if (variant === 'winner') {
        borderGrad.addColorStop(0, '#F2F8FF');
        borderGrad.addColorStop(0.35, '#22ECFF');
        borderGrad.addColorStop(0.7, '#FF1A35');
        borderGrad.addColorStop(1, '#F2F8FF');
        ctx.lineWidth = 2.6;
      } else if (variant === 'duelist') {
        borderGrad.addColorStop(0, '#FF1A35');
        borderGrad.addColorStop(0.5, '#F2F8FF');
        borderGrad.addColorStop(1, '#22ECFF');
        ctx.lineWidth = 2.2;
      } else if (isFounderTier) {
        borderGrad.addColorStop(0, '#FF1A35');
        borderGrad.addColorStop(0.6, '#22ECFF');
        borderGrad.addColorStop(1, '#FF1A35');
        ctx.lineWidth = 1.85;
      } else if (tier === 'admin') {
        borderGrad.addColorStop(0, 'rgba(34, 236, 255, 0.72)');
        borderGrad.addColorStop(1, 'rgba(0, 200, 255, 0.44)');
        ctx.lineWidth = 1.5;
      } else {
        borderGrad.addColorStop(0, 'rgba(138, 230, 255, 0.52)');
        borderGrad.addColorStop(1, 'rgba(242, 248, 255, 0.28)');
        ctx.lineWidth = 1.3;
      }
      ctx.strokeStyle = borderGrad;
      ctx.stroke();

      // Left tactical indicator (4-point Cryo Diamond for owner/founder/winner, cyan dot for admin/member)
      const centerY = y + pillH * 0.5;
      if (variant === 'winner' || isFounderTier) {
        this.drawCryoDiamond(
          ctx,
          x + padX + 7,
          centerY,
          variant === 'winner' ? 7.5 : 6.2,
          variant === 'winner' ? '#22ECFF' : '#FF1A35'
        );
      } else {
        ctx.beginPath();
        ctx.arc(x + padX + 4, centerY, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = tier === 'admin' ? '#22ECFF' : '#8AE6FF';
        ctx.fill();
      }

      ctx.font = font;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      if (variant === 'winner') {
        ctx.fillStyle = '#22ECFF';
      } else if (variant === 'duelist') {
        ctx.fillStyle = '#F2F8FF';
      } else if (isFounderTier) {
        ctx.fillStyle = '#FFE4E8';
      } else {
        ctx.fillStyle = '#F2F8FF';
      }
      ctx.fillText(text, x + padX + iconSlot, centerY + 0.5);
    }

    return logicalW / logicalH;
  }

  private drawRoundedRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  private drawCryoDiamond(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    color: string
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.72, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.72, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawCryoCrown(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    accent: string
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#F2F8FF';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.88, r * 0.44);
    ctx.lineTo(-r * 1.0, -r * 0.38);
    ctx.lineTo(-r * 0.4, r * 0.08);
    ctx.lineTo(0, -r * 0.72);
    ctx.lineTo(r * 0.4, r * 0.08);
    ctx.lineTo(r * 1.0, -r * 0.38);
    ctx.lineTo(r * 0.88, r * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cyan jewel gem in center
    ctx.beginPath();
    ctx.arc(0, r * 0.1, r * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = '#22ECFF';
    ctx.fill();
    ctx.restore();
  }

  public dispose(): void {
    this.isDisposed = true;
    this.cyanHaloTexture.dispose();
    this.crimsonHaloTexture.dispose();
    this.flareTexture.dispose();
    for (const item of this.labelCache.values()) {
      item.texture.dispose();
    }
    this.labelCache.clear();
    for (const rec of this.avatarCache.values()) {
      rec.texture.dispose();
    }
    this.avatarCache.clear();
    this.rawImageCache.clear();
    this.loadingImages.clear();
  }
}
