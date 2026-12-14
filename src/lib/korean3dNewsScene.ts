import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import koreanHanbokAnchorUrl from '../assets/images/korean_hanbok_anchor_3d_1797053512839.jpg';

export type KoreanStudioTheme = 'seoul' | 'hanok' | 'yeouido';
export type BroadcastCameraMode = 'auto' | 'wide' | 'anchor' | 'wall';
export type MotionChoreographyMode = 'dynamic' | 'orbit' | 'calm';

export interface BroadcastSceneSlide {
  sceneIndex: number; // 0 = intro, 1..3 = lines, 4 = outro
  totalScenes: number;
  label: string;
  tag: string;
  headline: string;
  scriptText: string;
  category: string;
  keywords: string[];
  timeLabel: string;
}

export interface Korean3DSceneController {
  setTheme: (theme: KoreanStudioTheme) => void;
  setCameraMode: (mode: BroadcastCameraMode) => void;
  setMotionMode: (mode: MotionChoreographyMode) => void;
  setSceneSlide: (slide: BroadcastSceneSlide) => void;
  setPlaying: (playing: boolean) => void;
  setVoiceLevel: (level: number) => void;
  getCanvas: () => HTMLCanvasElement;
  resize: (width?: number, height?: number) => void;
  dispose: () => void;
}

// Module-scope scratch helpers for zero-GC render loop
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _camCurrentLook = new THREE.Vector3(0, 1.52, -0.35);
const _dummyObj = new THREE.Object3D();
const _tmpColor = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function wrapKoreanLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  const pushWrappedWord = (word: string) => {
    for (const ch of word) {
      const candidate = current + ch;
      if (ctx.measureText(candidate).width > maxWidth && current) {
        lines.push(current);
        current = ch;
        if (lines.length >= maxLines) return;
      } else {
        current = candidate;
      }
    }
  };

  for (const word of words) {
    if (lines.length >= maxLines) break;
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else if (!current) {
      pushWrappedWord(word);
    } else {
      lines.push(current);
      current = '';
      if (lines.length < maxLines) {
        if (ctx.measureText(word).width <= maxWidth) {
          current = word;
        } else {
          pushWrappedWord(word);
        }
      }
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.slice(0, maxLines);
}

function createDeskFasciaTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
    grad.addColorStop(0, '#071429');
    grad.addColorStop(0.5, '#0F2A56');
    grad.addColorStop(1, '#071429');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Korean Taegeuk crimson & cobalt broadcast accent bar
    ctx.fillStyle = '#C5221F';
    ctx.fillRect(0, 8, canvas.width * 0.5, 4);
    ctx.fillStyle = '#3B82F6';
    ctx.fillRect(canvas.width * 0.5, 8, canvas.width * 0.5, 4);

    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(0, canvas.height - 10, canvas.width, 2);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 48px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('H뉴스차트  ·  3D 모션 브리핑', canvas.width / 2, 84);

    ctx.fillStyle = '#93C5FD';
    ctx.font = '600 22px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('한국형 3D 모션 실시간 뉴스 스튜디오', canvas.width / 2, 138);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createHanokLatticeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bg = ctx.createRadialGradient(256, 256, 40, 256, 256, 360);
    bg.addColorStop(0, '#FFF5E1');
    bg.addColorStop(0.65, '#F0D9B5');
    bg.addColorStop(1, '#C9A574');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#5C3A21';
    ctx.lineWidth = 10;
    const step = 64;
    for (let x = 0; x <= 512; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    ctx.strokeStyle = '#7A4E2D';
    ctx.lineWidth = 6;
    for (let x = 32; x < 512; x += 128) {
      for (let y = 32; y < 512; y += 128) {
        ctx.strokeRect(x - 16, y - 16, 32, 32);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createFloorRingTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 1024, 1024);
    const cx = 512;
    const cy = 512;

    const radii = [168, 248, 336, 442];
    radii.forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle =
        idx === 1
          ? 'rgba(245, 194, 107, 0.5)'
          : idx === 2
            ? 'rgba(59, 130, 246, 0.36)'
            : 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = idx === 1 ? 5 : 2.5;
      ctx.stroke();
    });

    // Korean Taegeuk directional ticks
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.22)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const inner = i % 3 === 0 ? 250 : 284;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * 334, cy + Math.sin(a) * 334);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
    grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.25)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Animated Korean 3D Broadcast LED Wall Texture Painter
 * Draws kinetic grid shimmer, scene-transition reveal wipe, live audio-reactive bars,
 * and crisp Korean typography directly onto the curved 3D studio video wall.
 */
function paintLedWallCanvas(
  canvas: HTMLCanvasElement,
  slide: BroadcastSceneSlide,
  theme: KoreanStudioTheme,
  elapsed: number,
  transitionT: number,
  voiceAmp: number
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  // Smooth ease-out curve for scene entrance wipe (0..1)
  const reveal = 1 - Math.pow(1 - Math.min(1, Math.max(0, transitionT)), 3);

  const grad = ctx.createLinearGradient(0, 0, w, h);
  if (theme === 'hanok') {
    grad.addColorStop(0, '#1A130E');
    grad.addColorStop(0.5, '#2E2016');
    grad.addColorStop(1, '#14100D');
  } else if (theme === 'yeouido') {
    grad.addColorStop(0, '#071426');
    grad.addColorStop(0.5, '#0F2A4D');
    grad.addColorStop(1, '#07172C');
  } else {
    grad.addColorStop(0, '#061124');
    grad.addColorStop(0.52, '#0D254D');
    grad.addColorStop(1, '#071630');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle scrolling broadcast motion grid
  const scrollOffset = (elapsed * 22) % 64;
  ctx.strokeStyle =
    theme === 'hanok' ? 'rgba(245, 208, 138, 0.085)' : 'rgba(96, 165, 250, 0.095)';
  ctx.lineWidth = 1;
  for (let x = -64 + scrollOffset; x < w + 64; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Sweeping diagonal broadcast light sheen across LED wall
  const sheenX = ((elapsed * 165) % (w + 480)) - 240;
  const sheenGrad = ctx.createLinearGradient(sheenX - 180, 0, sheenX + 180, h);
  sheenGrad.addColorStop(0, 'rgba(255,255,255,0)');
  sheenGrad.addColorStop(
    0.5,
    theme === 'hanok' ? 'rgba(253, 224, 152, 0.08)' : 'rgba(147, 197, 253, 0.1)'
  );
  sheenGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheenGrad;
  ctx.fillRect(0, 0, w, h);

  // Korean Taegeuk sweeping top accent bar
  const accentA = theme === 'hanok' ? '#D97706' : '#C5221F';
  const accentB = theme === 'hanok' ? '#10B981' : '#2563EB';
  ctx.fillStyle = accentA;
  ctx.fillRect(0, 0, w * 0.48, 8);
  ctx.fillStyle = accentB;
  ctx.fillRect(w * 0.48, 0, w * 0.52, 8);

  // Kinetic slide entrance transform
  const slideOffsetX = (1 - reveal) * 44;
  const panelX = 110 + slideOffsetX;
  const panelY = 62;
  const panelW = w - 220;
  const panelH = h - 124;

  ctx.save();
  ctx.globalAlpha = 0.25 + 0.75 * reveal;

  ctx.fillStyle =
    theme === 'hanok' ? 'rgba(24, 16, 11, 0.84)' : 'rgba(8, 20, 42, 0.84)';
  ctx.fillRect(panelX, panelY, panelW, panelH);
  ctx.strokeStyle =
    theme === 'hanok' ? 'rgba(245, 194, 107, 0.55)' : 'rgba(96, 165, 250, 0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(panelX, panelY, panelW, panelH);

  // Header strip inside card with wipe progress
  ctx.fillStyle = theme === 'hanok' ? '#B45309' : '#1A73E8';
  ctx.fillRect(panelX, panelY, panelW * reveal, 66);

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '800 30px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
  ctx.fillText(
    `${slide.label}  ·  ${slide.tag || slide.category}`,
    panelX + 34,
    panelY + 34
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '700 22px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
  ctx.fillText(
    `H뉴스차트  ·  ${slide.timeLabel}`,
    panelX + panelW - 34,
    panelY + 34
  );

  // Main slide copy
  ctx.textAlign = 'left';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 38px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
  const bodyLines = wrapKoreanLines(
    ctx,
    slide.sceneIndex === 0
      ? slide.headline || slide.scriptText
      : slide.scriptText,
    panelW - 68,
    4
  );
  bodyLines.forEach((line, idx) => {
    const lineReveal = Math.min(1, Math.max(0, reveal * 1.35 - idx * 0.14));
    ctx.save();
    ctx.globalAlpha = lineReveal;
    ctx.fillText(
      line,
      panelX + 34 + (1 - lineReveal) * 20,
      panelY + 126 + idx * 54
    );
    ctx.restore();
  });

  // Live audio-reactive kinetic equalizer waveform at bottom-center of LED card
  const footerY = panelY + panelH - 40;
  for (let i = 0; i < 3; i++) {
    const active = slide.sceneIndex === i + 1;
    const done = slide.sceneIndex > i + 1;
    ctx.fillStyle = active
      ? theme === 'hanok'
        ? '#F59E0B'
        : '#3B82F6'
      : done
        ? 'rgba(148, 163, 184, 0.65)'
        : 'rgba(148, 163, 184, 0.24)';
    ctx.fillRect(panelX + 34 + i * 74, footerY - 5, 60, 10);
  }

  // Mini live voice spectrum bars inside LED card
  const eqStartX = panelX + 278;
  for (let i = 0; i < 12; i++) {
    const wave =
      0.22 +
      Math.abs(Math.sin(elapsed * 6.5 + i * 0.65)) * (0.28 + voiceAmp * 0.72);
    const barH = Math.round(8 + wave * 24);
    ctx.fillStyle =
      theme === 'hanok'
        ? 'rgba(251, 191, 36, 0.75)'
        : 'rgba(96, 165, 250, 0.8)';
    ctx.fillRect(eqStartX + i * 11, footerY - barH / 2, 6, barH);
  }

  if (slide.keywords.length > 0) {
    ctx.textAlign = 'right';
    ctx.fillStyle = theme === 'hanok' ? '#FCD34D' : '#93C5FD';
    ctx.font = '600 22px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    const kwText = slide.keywords
      .slice(0, 4)
      .map((k) => `#${k}`)
      .join('   ');
    ctx.fillText(kwText, panelX + panelW - 34, footerY);
  }

  // Brief golden/cobalt motion transition flash edge during first 0.35s of a slide change
  if (transitionT < 0.38) {
    const sweepRatio = transitionT / 0.38;
    const sweepX = panelX + panelW * sweepRatio;
    const flashGrad = ctx.createLinearGradient(sweepX - 70, 0, sweepX + 70, 0);
    flashGrad.addColorStop(0, 'rgba(255,255,255,0)');
    flashGrad.addColorStop(
      0.5,
      theme === 'hanok' ? 'rgba(251, 191, 36, 0.42)' : 'rgba(96, 165, 250, 0.45)'
    );
    flashGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = flashGrad;
    ctx.fillRect(panelX, panelY, panelW, panelH);
  }

  ctx.restore();
}

/**
 * Photorealistic Korean 3D CGI Late-30s Female Hanbok Broadcast Anchor Stage.
 * Renders the clean waist-up Hanbok anchor portrait on a subtly curved 3D studio stage
 * with real-time audio-reactive lip-sync, natural eye-blinking, voice-reactive accent halo,
 * and expressive 3D motion posture sway.
 */
function buildPhotorealHanbokAnchorStage(maxAnisotropy: number): {
  group: THREE.Group;
  presenterPivot: THREE.Group;
  frameAccentMat: THREE.MeshStandardMaterial;
  updateFaceAnimation: (
    voiceAmp: number,
    blinkAmount: number,
    theme: KoreanStudioTheme
  ) => void;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const presenterPivot = new THREE.Group();
  group.add(presenterPivot);

  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 960;
  const ctx = canvas.getContext('2d');

  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = 768;
  baseCanvas.height = 960;
  const baseCtx = baseCanvas.getContext('2d');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;

  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bg.addColorStop(0, '#0F1F3A');
    bg.addColorStop(1, '#081122');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#CBD5E1';
    ctx.textAlign = 'center';
    ctx.font = '700 30px "Noto Sans KR", sans-serif';
    ctx.fillText('한국형 3D 한복 아나운서', canvas.width / 2, canvas.height / 2);
  }
  texture.needsUpdate = true;

  let imageReady = false;
  let lastMouthPx = -1;
  let lastBlinkQuant = -1;
  let lastPaintedTheme: KoreanStudioTheme | null = null;

  const portraitImg = new Image();
  portraitImg.decoding = 'async';

  const bakeCleanBase = (theme: KoreanStudioTheme) => {
    if (!baseCtx || !imageReady) return;
    const iw = portraitImg.naturalWidth || 768;
    const ih = portraitImg.naturalHeight || 1024;

    const sx = iw * 0.03;
    const sy = ih * 0.02;
    const sw = iw * 0.94;
    const sh = ih * 0.96;

    baseCtx.clearRect(0, 0, baseCanvas.width, baseCanvas.height);
    baseCtx.drawImage(
      portraitImg,
      sx,
      sy,
      sw,
      sh,
      0,
      0,
      baseCanvas.width,
      baseCanvas.height
    );

    const vig = baseCtx.createRadialGradient(
      baseCanvas.width * 0.5,
      baseCanvas.height * 0.42,
      baseCanvas.width * 0.34,
      baseCanvas.width * 0.5,
      baseCanvas.height * 0.5,
      baseCanvas.width * 0.74
    );
    const edgeTint =
      theme === 'hanok'
        ? 'rgba(28, 19, 12, 0.38)'
        : theme === 'yeouido'
          ? 'rgba(6, 20, 40, 0.38)'
          : 'rgba(6, 16, 33, 0.38)';
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(0.75, 'rgba(0,0,0,0.05)');
    vig.addColorStop(1, edgeTint);
    baseCtx.fillStyle = vig;
    baseCtx.fillRect(0, 0, baseCanvas.width, baseCanvas.height);

    const badgeY = baseCanvas.height - 84;
    const badgeGrad = baseCtx.createLinearGradient(0, badgeY, 0, baseCanvas.height);
    badgeGrad.addColorStop(0, 'rgba(8, 15, 28, 0)');
    badgeGrad.addColorStop(0.45, 'rgba(8, 15, 28, 0.72)');
    badgeGrad.addColorStop(1, 'rgba(8, 15, 28, 0.92)');
    baseCtx.fillStyle = badgeGrad;
    baseCtx.fillRect(0, badgeY, baseCanvas.width, 84);

    baseCtx.textAlign = 'center';
    baseCtx.textBaseline = 'middle';
    baseCtx.fillStyle = theme === 'hanok' ? '#FDE68A' : '#93C5FD';
    baseCtx.font = '700 22px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    baseCtx.fillText(
      'H뉴스차트  ·  한국형 3D 아나운서',
      baseCanvas.width / 2,
      baseCanvas.height - 30
    );
  };

  const updateFaceAnimation = (
    voiceAmp: number,
    blinkAmount: number,
    theme: KoreanStudioTheme
  ) => {
    if (!ctx || !imageReady) return;
    const mouthPx = Math.round(Math.min(1, Math.max(0, voiceAmp)) * 8);
    const blinkQuant = Math.round(Math.min(1, Math.max(0, blinkAmount)) * 5);

    if (
      mouthPx === lastMouthPx &&
      blinkQuant === lastBlinkQuant &&
      lastPaintedTheme === theme
    ) {
      return;
    }

    if (lastPaintedTheme !== theme) {
      bakeCleanBase(theme);
      lastPaintedTheme = theme;
    }

    lastMouthPx = mouthPx;
    lastBlinkQuant = blinkQuant;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(baseCanvas, 0, 0);

    // 1. Natural subtle eye-blink aligned to the late-30s Hanbok anchor's eyes
    if (blinkQuant > 0) {
      const bFrac = blinkQuant / 5;
      const eyeY = canvas.height * 0.294;
      const eyeRx = 34;
      const eyeRy = 14 * bFrac;
      ctx.save();
      ctx.fillStyle = `rgba(222, 185, 160, ${0.9 * bFrac})`;
      [canvas.width * 0.417, canvas.width * 0.581].forEach((ex) => {
        ctx.beginPath();
        ctx.ellipse(
          ex,
          eyeY - 3 + 3 * bFrac,
          eyeRx,
          Math.max(2, eyeRy),
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
        if (bFrac > 0.55) {
          ctx.strokeStyle = `rgba(48, 34, 28, ${0.65 * bFrac})`;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(ex - eyeRx * 0.78, eyeY + 1);
          ctx.quadraticCurveTo(
            ex,
            eyeY + 7 * bFrac,
            ex + eyeRx * 0.78,
            eyeY + 1
          );
          ctx.stroke();
        }
      });
      ctx.restore();
    }

    // 2. Real-time audio-reactive lip-sync micro-motion aligned to her mouth
    if (mouthPx > 0) {
      const mx = canvas.width * 0.499;
      const my = canvas.height * 0.414;
      const openH = mouthPx * 1.65;

      ctx.save();
      const sliceW = 132;
      const sliceH = 68;
      const sx = mx - sliceW / 2;
      const sy = my + 1;
      ctx.drawImage(
        baseCanvas,
        sx,
        sy,
        sliceW,
        sliceH,
        sx,
        sy + openH * 0.65,
        sliceW,
        sliceH
      );

      const cavityGrad = ctx.createRadialGradient(
        mx,
        my + openH * 0.36,
        1,
        mx,
        my + openH * 0.36,
        30
      );
      cavityGrad.addColorStop(0, 'rgba(62, 22, 28, 0.86)');
      cavityGrad.addColorStop(0.65, 'rgba(118, 48, 54, 0.72)');
      cavityGrad.addColorStop(1, 'rgba(155, 76, 80, 0)');
      ctx.fillStyle = cavityGrad;
      ctx.beginPath();
      ctx.ellipse(
        mx,
        my + openH * 0.38,
        22 + mouthPx * 1.1,
        3 + openH * 0.46,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      if (mouthPx >= 4) {
        ctx.fillStyle = 'rgba(248, 244, 238, 0.56)';
        ctx.beginPath();
        ctx.ellipse(mx, my + 2.8, 15, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    texture.needsUpdate = true;
  };

  portraitImg.onload = () => {
    imageReady = true;
    bakeCleanBase('hanok');
    lastPaintedTheme = 'hanok';
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(baseCanvas, 0, 0);
      texture.needsUpdate = true;
    }
  };
  portraitImg.src = koreanHanbokAnchorUrl;

  // Subtly curved 3D presenter relief screen
  const screenGeo = new THREE.PlaneGeometry(1.42, 1.78, 16, 16);
  const posAttr = screenGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const py = posAttr.getY(i);
    const curveZ = -0.09 * (px * px) - 0.025 * (py * py);
    posAttr.setZ(i, curveZ);
  }
  screenGeo.computeVertexNormals();

  const screenMat = new THREE.MeshStandardMaterial({
    map: texture,
    emissiveMap: texture,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.42,
    roughness: 0.34,
    metalness: 0.06,
  });
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.set(0, 0.89, 0);
  screenMesh.castShadow = true;
  presenterPivot.add(screenMesh);

  // Composite 3D Architectural Broadcast Frame (Brushed Gold + Obsidian + Glowing Accent Edge)
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.22,
    metalness: 0.92,
  });
  const frameDarkMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.45,
    metalness: 0.4,
  });
  const frameAccentMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: new THREE.Color(0xd97706),
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.6,
  });

  [-0.73, 0.73].forEach((x) => {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.024, 1.84, 14),
      brassMat
    );
    pillar.position.set(x, 0.9, -0.05);
    presenterPivot.add(pillar);

    const lightStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 1.74, 0.014),
      frameAccentMat
    );
    lightStrip.position.set(x + (x < 0 ? -0.028 : 0.028), 0.9, -0.04);
    presenterPivot.add(lightStrip);
  });

  const topBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.54, 0.048, 0.078),
    brassMat
  );
  topBar.position.set(0, 1.805, -0.045);
  presenterPivot.add(topBar);

  const backShell = new THREE.Mesh(
    new THREE.BoxGeometry(1.44, 1.8, 0.04),
    frameDarkMat
  );
  backShell.position.set(0, 0.89, -0.09);
  presenterPivot.add(backShell);

  return {
    group,
    presenterPivot,
    frameAccentMat,
    updateFaceAnimation,
    dispose() {
      texture.dispose();
    },
  };
}

/**
 * Korean 3D Motion Graphics Layer:
 * - Sweeping dual Taegeuk orbital 3D light ribbons (crimson/gold & cobalt/celadon)
 * - 32-bar curved audio-reactive 3D broadcast equalizer wave behind the desk
 * - 48 drifting golden/celadon traditional Korean lantern light motes (InstancedMesh)
 * - Rotating upper studio kinetic light arcs
 */
function buildKoreanMotionGraphicsRig(): {
  group: THREE.Group;
  ribbonGroup: THREE.Group;
  ribbonAMat: THREE.MeshStandardMaterial;
  ribbonBMat: THREE.MeshStandardMaterial;
  eqInstanced: THREE.InstancedMesh;
  eqMat: THREE.MeshStandardMaterial;
  eqCount: number;
  moteInstanced: THREE.InstancedMesh;
  moteMat: THREE.MeshStandardMaterial;
  moteCount: number;
  moteSeeds: Float32Array;
  upperArcGroup: THREE.Group;
  upperArcMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  // 1. Dual 3D Taegeuk-inspired sweeping orbital motion ribbons (TubeGeometry)
  const ribbonGroup = new THREE.Group();
  ribbonGroup.position.set(0, 1.95, -0.55);

  const curveAPoints: THREE.Vector3[] = [];
  const curveBPoints: THREE.Vector3[] = [];
  const segs = 48;
  for (let i = 0; i <= segs; i++) {
    const t = (i / segs) * Math.PI * 2;
    curveAPoints.push(
      new THREE.Vector3(
        Math.cos(t) * 3.35,
        Math.sin(t * 2) * 0.42 + 0.12,
        Math.sin(t) * 2.45
      )
    );
    curveBPoints.push(
      new THREE.Vector3(
        Math.cos(t + Math.PI) * 3.55,
        Math.sin(t * 2 + Math.PI * 0.5) * 0.48 - 0.14,
        Math.sin(t + Math.PI) * 2.65
      )
    );
  }
  const curveA = new THREE.CatmullRomCurve3(curveAPoints, true);
  const curveB = new THREE.CatmullRomCurve3(curveBPoints, true);

  const ribbonAMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: new THREE.Color(0xd97706),
    emissiveIntensity: 1.35,
    roughness: 0.18,
    metalness: 0.78,
    transparent: true,
    opacity: 0.78,
  });
  const ribbonBMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 1.25,
    roughness: 0.18,
    metalness: 0.78,
    transparent: true,
    opacity: 0.72,
  });

  const ribbonA = new THREE.Mesh(
    new THREE.TubeGeometry(curveA, 96, 0.018, 8, true),
    ribbonAMat
  );
  const ribbonB = new THREE.Mesh(
    new THREE.TubeGeometry(curveB, 96, 0.015, 8, true),
    ribbonBMat
  );
  ribbonGroup.add(ribbonA, ribbonB);
  group.add(ribbonGroup);

  // 2. Curved 32-Bar Audio-Reactive 3D Studio Equalizer Arc
  const eqCount = 32;
  const eqGeo = new THREE.BoxGeometry(0.055, 1, 0.032);
  const eqMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.65,
  });
  const eqInstanced = new THREE.InstancedMesh(eqGeo, eqMat, eqCount);
  eqInstanced.frustumCulled = false;
  group.add(eqInstanced);

  // 3. 48 Floating Faceted Korean Light Motes (InstancedMesh, zero-GC animated)
  const moteCount = 48;
  const moteGeo = new THREE.OctahedronGeometry(0.032, 0);
  const moteMat = new THREE.MeshStandardMaterial({
    color: 0xfff7ed,
    emissive: new THREE.Color(0xfbbf24),
    emissiveIntensity: 1.6,
    roughness: 0.15,
    metalness: 0.5,
  });
  const moteInstanced = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
  moteInstanced.frustumCulled = false;

  // Deterministic seed buffer: [radius, baseAngle, baseY, speed, scale]
  const moteSeeds = new Float32Array(moteCount * 5);
  for (let i = 0; i < moteCount; i++) {
    const phi = (i / moteCount) * Math.PI * 2;
    const radius = 2.15 + ((i * 19) % 10) * 0.28;
    const baseY = 0.5 + ((i * 29) % 10) * 0.34;
    const speed = 0.16 + ((i * 13) % 7) * 0.055;
    const scale = 0.65 + ((i * 11) % 6) * 0.14;
    moteSeeds[i * 5 + 0] = radius;
    moteSeeds[i * 5 + 1] = phi;
    moteSeeds[i * 5 + 2] = baseY;
    moteSeeds[i * 5 + 3] = speed;
    moteSeeds[i * 5 + 4] = scale;
  }
  group.add(moteInstanced);

  // 4. Overhead Segmented 3D Broadcast Kinetic Ring Arcs
  const upperArcGroup = new THREE.Group();
  upperArcGroup.position.set(0, 3.64, -0.4);
  const upperArcMat = new THREE.MeshStandardMaterial({
    color: 0xfcd34d,
    emissive: new THREE.Color(0xd97706),
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.85,
  });
  for (let i = 0; i < 4; i++) {
    const arcMesh = new THREE.Mesh(
      new THREE.TorusGeometry(2.92, 0.022, 10, 28, Math.PI * 0.32),
      upperArcMat
    );
    arcMesh.rotation.x = Math.PI / 2;
    arcMesh.rotation.z = (i * Math.PI) / 2;
    upperArcGroup.add(arcMesh);
  }
  group.add(upperArcGroup);

  return {
    group,
    ribbonGroup,
    ribbonAMat,
    ribbonBMat,
    eqInstanced,
    eqMat,
    eqCount,
    moteInstanced,
    moteMat,
    moteCount,
    moteSeeds,
    upperArcGroup,
    upperArcMat,
  };
}

function buildCeladonDeskOrnament(): THREE.Group {
  const vaseGroup = new THREE.Group();
  const celadonMat = new THREE.MeshPhysicalMaterial({
    color: 0x6ea89c,
    roughness: 0.14,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const brassBaseMat = new THREE.MeshStandardMaterial({
    color: 0xb8892b,
    roughness: 0.26,
    metalness: 0.88,
  });

  const stand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.06, 0.018, 20),
    brassBaseMat
  );
  stand.position.y = 0.009;
  vaseGroup.add(stand);

  const profile = [
    new THREE.Vector2(0.0, 0.018),
    new THREE.Vector2(0.042, 0.018),
    new THREE.Vector2(0.048, 0.06),
    new THREE.Vector2(0.072, 0.14),
    new THREE.Vector2(0.076, 0.185),
    new THREE.Vector2(0.05, 0.225),
    new THREE.Vector2(0.022, 0.242),
    new THREE.Vector2(0.028, 0.258),
    new THREE.Vector2(0.018, 0.258),
  ];
  const vase = new THREE.Mesh(new THREE.LatheGeometry(profile, 24), celadonMat);
  vase.castShadow = true;
  vaseGroup.add(vase);

  return vaseGroup;
}

function buildBroadcastDesk(
  maxAnisotropy: number,
  isSoftwareGl: boolean
): THREE.Group {
  const deskGroup = new THREE.Group();

  const apronGeo = new THREE.CylinderGeometry(
    1.85,
    1.72,
    0.86,
    40,
    1,
    false,
    -Math.PI * 0.36,
    Math.PI * 0.72
  );
  const apronMat = new THREE.MeshStandardMaterial({
    color: 0x0c1628,
    roughness: 0.62,
    metalness: 0.25,
  });
  const apron = new THREE.Mesh(apronGeo, apronMat);
  apron.position.set(0, 0.43, -0.75);
  apron.castShadow = true;
  apron.receiveShadow = true;
  deskGroup.add(apron);

  const fasciaGeo = new THREE.CylinderGeometry(
    1.87,
    1.82,
    0.42,
    40,
    1,
    true,
    -Math.PI * 0.29,
    Math.PI * 0.58
  );
  const fasciaTex = createDeskFasciaTexture(maxAnisotropy);
  const fasciaMat = new THREE.MeshStandardMaterial({
    map: fasciaTex,
    emissiveMap: fasciaTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.62,
    roughness: 0.24,
    metalness: 0.1,
  });
  const fascia = new THREE.Mesh(fasciaGeo, fasciaMat);
  fascia.position.set(0, 0.47, -0.75);
  deskGroup.add(fascia);

  const outerR = 2.02;
  const innerR = 1.24;
  const startA = -Math.PI * 0.38;
  const endA = Math.PI * 0.38;
  const topShape = new THREE.Shape();
  topShape.absarc(0, 0, outerR, startA, endA, false);
  topShape.absarc(0, 0, innerR, endA, startA, true);
  topShape.closePath();

  const topGeo = new THREE.ExtrudeGeometry(topShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 36,
  });
  topGeo.rotateX(Math.PI / 2);
  topGeo.rotateY(-Math.PI / 2);
  const glassTopMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e1d36,
    roughness: 0.08,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: isSoftwareGl ? 0.94 : 0.96,
  });
  const glassTop = new THREE.Mesh(topGeo, glassTopMat);
  glassTop.position.set(0, 0.92, -0.75);
  glassTop.receiveShadow = true;
  deskGroup.add(glassTop);

  const pedestalMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.24,
    metalness: 0.88,
  });
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(
      1.78,
      1.84,
      0.05,
      40,
      1,
      false,
      -Math.PI * 0.34,
      Math.PI * 0.68
    ),
    pedestalMat
  );
  pedestal.position.set(0, 0.025, -0.75);
  deskGroup.add(pedestal);

  const micBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.062, 0.022, 18),
    pedestalMat
  );
  micBase.position.set(0.32, 0.935, 0.78);
  deskGroup.add(micBase);

  const micCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 0.945, 0.78),
    new THREE.Vector3(0.24, 1.12, 0.7),
    new THREE.Vector3(0.14, 1.22, 0.6),
  ]);
  const micStem = new THREE.Mesh(
    new THREE.TubeGeometry(micCurve, 18, 0.007, 8, false),
    new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      roughness: 0.35,
      metalness: 0.8,
    })
  );
  deskGroup.add(micStem);

  const micHead = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.018, 0.038, 6, 12),
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.82,
      metalness: 0.1,
    })
  );
  micHead.position.set(0.14, 1.22, 0.6);
  micHead.rotation.set(0.45, 0, 0.45);
  deskGroup.add(micHead);

  const celadonOrnament = buildCeladonDeskOrnament();
  celadonOrnament.position.set(0.92, 0.92, 0.64);
  deskGroup.add(celadonOrnament);

  const tablet = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.012, 0.22),
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.12,
      metalness: 0.55,
      clearcoat: 1.0,
    })
  );
  tablet.position.set(-0.36, 0.935, 0.78);
  tablet.rotation.y = 0.22;
  deskGroup.add(tablet);

  return deskGroup;
}

function buildNamsanTower(): THREE.Group {
  const tower = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.48,
    metalness: 0.22,
  });
  const podGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x2563eb),
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.4,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xf87171,
    emissive: new THREE.Color(0xef4444),
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 1.1, 0.7, 16),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 })
  );
  base.position.y = 0.35;
  tower.add(base);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.13, 2.7, 16),
    concreteMat
  );
  shaft.position.y = 2.05;
  tower.add(shaft);

  const podLower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.22, 0.26, 20),
    concreteMat
  );
  podLower.position.y = 3.2;
  tower.add(podLower);

  const podGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.22, 20),
    podGlowMat
  );
  podGlass.position.y = 3.44;
  tower.add(podGlass);

  const podCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.34, 0.2, 20),
    concreteMat
  );
  podCap.position.y = 3.65;
  tower.add(podCap);

  const spire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.05, 1.15, 12),
    concreteMat
  );
  spire.position.y = 4.3;
  tower.add(spire);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), beaconMat);
  beacon.position.y = 4.9;
  tower.add(beacon);

  return tower;
}

function buildHanokBackdrop(maxAnisotropy: number): THREE.Group {
  const hanokGroup = new THREE.Group();

  const cedarMat = new THREE.MeshStandardMaterial({
    color: 0x5c3a21,
    roughness: 0.68,
    metalness: 0.05,
  });
  const giwaMat = new THREE.MeshStandardMaterial({
    color: 0x262930,
    roughness: 0.52,
    metalness: 0.24,
  });
  const latticeTex = createHanokLatticeTexture(maxAnisotropy);
  const latticeMat = new THREE.MeshStandardMaterial({
    map: latticeTex,
    emissiveMap: latticeTex,
    emissive: new THREE.Color(0xffdfa8),
    emissiveIntensity: 0.38,
    roughness: 0.6,
  });

  [-3.25, 3.55].forEach((x) => {
    const screen = new THREE.Mesh(new THREE.BoxGeometry(2.05, 3.1, 0.08), latticeMat);
    screen.position.set(x, 1.55, -2.55);
    screen.rotation.y = x < 0 ? 0.38 : -0.38;
    hanokGroup.add(screen);

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.135, 3.7, 16),
      cedarMat
    );
    pillar.position.set(x + (x < 0 ? 0.98 : -0.98), 1.85, -2.18);
    hanokGroup.add(pillar);
  });

  const eaveShape = new THREE.Shape();
  eaveShape.moveTo(-4.8, 0.22);
  eaveShape.quadraticCurveTo(0, -0.35, 4.8, 0.22);
  eaveShape.lineTo(4.5, 0.56);
  eaveShape.quadraticCurveTo(0, 0.05, -4.5, 0.56);
  eaveShape.closePath();

  const eaveGeo = new THREE.ExtrudeGeometry(eaveShape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  const eaveMesh = new THREE.Mesh(eaveGeo, giwaMat);
  eaveMesh.position.set(0, 3.36, -2.85);
  hanokGroup.add(eaveMesh);

  return hanokGroup;
}

export function createKorean3DNewsScene(
  container: HTMLElement
): Korean3DSceneController {
  const isSoftwareGl = detectSoftwareWebGL();
  let width = Math.max(container.clientWidth || 960, 320);
  let height = Math.max(container.clientHeight || 540, 200);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x140f0c);
  scene.fog = new THREE.FogExp2(0x140f0c, 0.05);

  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
  camera.position.set(0.25, 1.88, 4.4);
  camera.lookAt(_camCurrentLook);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
  );
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const canvas = renderer.domElement;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  container.innerHTML = '';
  container.appendChild(canvas);

  const maxAnisotropy = Math.min(
    renderer.capabilities.getMaxAnisotropy() || 1,
    8
  );

  // Mandatory Studio Environment Reflection
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  pmremGenerator.dispose();

  // Balanced 3-Point Warm/Cool Studio Lighting Rig
  const hemiLight = new THREE.HemisphereLight(0xbcd7ff, 0x261d17, 0.95);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.25);
  keyLight.position.set(2.8, 4.6, 4.2);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 16;
  keyLight.shadow.camera.left = -4;
  keyLight.shadow.camera.right = 4;
  keyLight.shadow.camera.top = 4;
  keyLight.shadow.camera.bottom = -4;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xf59e0b, 1.45);
  rimLight.position.set(-3.2, 3.2, -3.4);
  scene.add(rimLight);

  // Studio Floor + Rotating Radial Broadcast Ring + Contact Shadow
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x1e1611,
    roughness: 0.24,
    metalness: 0.36,
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 48), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const floorRingMat = new THREE.MeshBasicMaterial({
    map: createFloorRingTexture(maxAnisotropy),
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const floorRings = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 7.2),
    floorRingMat
  );
  floorRings.rotation.x = -Math.PI / 2;
  floorRings.position.y = 0.022;
  scene.add(floorRings);

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 2.8),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.015, 0.2);
  scene.add(contactShadow);

  // Overhead Studio Broadcast Halo Ring
  const haloMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: new THREE.Color(0xb45309),
    emissiveIntensity: 1.25,
    roughness: 0.25,
    metalness: 0.7,
  });
  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.55, 0.032, 12, 56),
    haloMat
  );
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.set(0, 3.68, -0.4);
  scene.add(haloRing);

  // Curved Giant 3D LED Video Wall
  const ledCanvas = document.createElement('canvas');
  ledCanvas.width = 1280;
  ledCanvas.height = 512;
  const ledTexture = new THREE.CanvasTexture(ledCanvas);
  ledTexture.colorSpace = THREE.SRGBColorSpace;
  ledTexture.anisotropy = maxAnisotropy;

  const ledWallGeo = new THREE.CylinderGeometry(
    4.6,
    4.6,
    2.25,
    48,
    1,
    true,
    Math.PI - Math.PI * 0.22,
    Math.PI * 0.34
  );
  const uvAttr = ledWallGeo.attributes.uv;
  for (let i = 0; i < uvAttr.count; i++) {
    uvAttr.setX(i, 1 - uvAttr.getX(i));
  }
  uvAttr.needsUpdate = true;

  const ledWallMat = new THREE.MeshStandardMaterial({
    map: ledTexture,
    emissiveMap: ledTexture,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.82,
    roughness: 0.28,
    metalness: 0.08,
    side: THREE.BackSide,
  });
  const ledWall = new THREE.Mesh(ledWallGeo, ledWallMat);
  ledWall.position.set(0.68, 1.94, 1.55);
  scene.add(ledWall);

  // Curved Broadcast Desk & Photorealistic Korean 3D Hanbok Anchor Stage
  const deskGroup = buildBroadcastDesk(maxAnisotropy, isSoftwareGl);
  scene.add(deskGroup);

  const anchorStage = buildPhotorealHanbokAnchorStage(maxAnisotropy);
  anchorStage.group.position.set(-0.76, 0.88, -0.04);
  anchorStage.group.rotation.y = 0.12;
  scene.add(anchorStage.group);

  // Korean 3D Motion Graphics Rig (Taegeuk Ribbons + Audio Wave Arc + Light Motes + Overhead Kinetic Arcs)
  const motionRig = buildKoreanMotionGraphicsRig();
  scene.add(motionRig.group);

  // --- Theme 1: Seoul Night Skyline & Namsan Seoul Tower ---
  const seoulGroup = new THREE.Group();
  const namsan = buildNamsanTower();
  namsan.position.set(-2.95, 0, -4.45);
  namsan.scale.setScalar(0.82);
  seoulGroup.add(namsan);

  const cityCount = 36;
  const cityGeo = new THREE.BoxGeometry(0.45, 1, 0.45);
  const cityMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a5f,
    emissive: new THREE.Color(0x1d4ed8),
    emissiveIntensity: 0.38,
    roughness: 0.4,
    metalness: 0.45,
  });
  const cityInstanced = new THREE.InstancedMesh(cityGeo, cityMat, cityCount);
  for (let i = 0; i < cityCount; i++) {
    const angle = -Math.PI * 0.78 + (i / (cityCount - 1)) * Math.PI * 0.56;
    const dist = 6.8 + (i % 3) * 1.1;
    const bHeight = 1.1 + ((i * 37) % 10) * 0.32;
    _dummyObj.position.set(
      Math.cos(angle) * dist,
      bHeight * 0.5,
      Math.sin(angle) * dist - 0.5
    );
    _dummyObj.scale.set(0.8 + (i % 4) * 0.25, bHeight, 0.8 + (i % 3) * 0.22);
    _dummyObj.rotation.set(0, (i % 5) * 0.12, 0);
    _dummyObj.updateMatrix();
    cityInstanced.setMatrixAt(i, _dummyObj.matrix);
    _tmpColor.setHSL(0.58 + (i % 4) * 0.02, 0.55, 0.25 + (i % 3) * 0.08);
    cityInstanced.setColorAt(i, _tmpColor);
  }
  cityInstanced.instanceMatrix.needsUpdate = true;
  if (cityInstanced.instanceColor) cityInstanced.instanceColor.needsUpdate = true;
  cityInstanced.computeBoundingSphere();
  seoulGroup.add(cityInstanced);
  seoulGroup.visible = false;
  scene.add(seoulGroup);

  // --- Theme 2: Modern Hanok Heritage ---
  const hanokGroup = buildHanokBackdrop(maxAnisotropy);
  hanokGroup.visible = true;
  scene.add(hanokGroup);

  // --- Theme 3: Yeouido Financial 3D Chart Columns ---
  const yeouidoGroup = new THREE.Group();
  const barCount = 24;
  const barGeo = new THREE.BoxGeometry(0.18, 1, 0.18);
  const barMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.72,
  });
  const barInstanced = new THREE.InstancedMesh(barGeo, barMat, barCount);
  barInstanced.frustumCulled = false;
  yeouidoGroup.add(barInstanced);
  yeouidoGroup.visible = false;
  scene.add(yeouidoGroup);

  // State
  let currentTheme: KoreanStudioTheme = 'hanok';
  let currentCameraMode: BroadcastCameraMode = 'auto';
  let currentMotionMode: MotionChoreographyMode = 'dynamic';
  let isPlaying = false;
  let voiceLevel = 0;
  let smoothedVoice = 0;
  let sceneTransitionElapsed = 1.0; // 0 -> 1 over ~0.85s when slide changes
  let lastLedPaintElapsed = -1;
  let currentSlide: BroadcastSceneSlide = {
    sceneIndex: 0,
    totalScenes: 5,
    label: '오프닝',
    tag: '실시간',
    headline: 'H뉴스차트 AI 핵심 3줄 3D 모션 브리핑',
    scriptText: '실시간 주요 뉴스 흐름을 한국형 3D 모션 영상으로 전해드립니다.',
    category: '전체',
    keywords: ['한국형3D모션', 'H뉴스차트', 'AI요약'],
    timeLabel: 'LIVE',
  };

  paintLedWallCanvas(ledCanvas, currentSlide, currentTheme, 0, 1, 0);
  ledTexture.needsUpdate = true;

  const applyThemeVisuals = (theme: KoreanStudioTheme) => {
    currentTheme = theme;
    seoulGroup.visible = theme === 'seoul';
    hanokGroup.visible = theme === 'hanok';
    yeouidoGroup.visible = theme === 'yeouido';

    if (theme === 'hanok') {
      scene.background = new THREE.Color(0x140f0c);
      (scene.fog as THREE.FogExp2).color.setHex(0x140f0c);
      floorMat.color.setHex(0x1e1611);
      rimLight.color.setHex(0xf59e0b);
      haloMat.color.setHex(0xfbbf24);
      haloMat.emissive.setHex(0xb45309);
      motionRig.ribbonAMat.color.setHex(0xf59e0b);
      motionRig.ribbonAMat.emissive.setHex(0xd97706);
      motionRig.ribbonBMat.color.setHex(0x6ee7b7);
      motionRig.ribbonBMat.emissive.setHex(0x0d9488);
      motionRig.eqMat.color.setHex(0xfde68a);
      motionRig.eqMat.emissive.setHex(0xf59e0b);
      motionRig.moteMat.emissive.setHex(0xfbbf24);
      motionRig.upperArcMat.color.setHex(0xfcd34d);
      motionRig.upperArcMat.emissive.setHex(0xd97706);
      anchorStage.frameAccentMat.color.setHex(0xfbbf24);
      anchorStage.frameAccentMat.emissive.setHex(0xd97706);
    } else if (theme === 'yeouido') {
      scene.background = new THREE.Color(0x05101f);
      (scene.fog as THREE.FogExp2).color.setHex(0x05101f);
      floorMat.color.setHex(0x09192e);
      rimLight.color.setHex(0x38bdf8);
      haloMat.color.setHex(0x38bdf8);
      haloMat.emissive.setHex(0x0284c7);
      motionRig.ribbonAMat.color.setHex(0x38bdf8);
      motionRig.ribbonAMat.emissive.setHex(0x0284c7);
      motionRig.ribbonBMat.color.setHex(0xf43f5e);
      motionRig.ribbonBMat.emissive.setHex(0xe11d48);
      motionRig.eqMat.color.setHex(0x7dd3fc);
      motionRig.eqMat.emissive.setHex(0x0284c7);
      motionRig.moteMat.emissive.setHex(0x38bdf8);
      motionRig.upperArcMat.color.setHex(0x38bdf8);
      motionRig.upperArcMat.emissive.setHex(0x0369a1);
      anchorStage.frameAccentMat.color.setHex(0x38bdf8);
      anchorStage.frameAccentMat.emissive.setHex(0x0284c7);
    } else {
      scene.background = new THREE.Color(0x061021);
      (scene.fog as THREE.FogExp2).color.setHex(0x061021);
      floorMat.color.setHex(0x0b1526);
      rimLight.color.setHex(0x60a5fa);
      haloMat.color.setHex(0x60a5fa);
      haloMat.emissive.setHex(0x2563eb);
      motionRig.ribbonAMat.color.setHex(0xef4444);
      motionRig.ribbonAMat.emissive.setHex(0xc5221f);
      motionRig.ribbonBMat.color.setHex(0x3b82f6);
      motionRig.ribbonBMat.emissive.setHex(0x1d4ed8);
      motionRig.eqMat.color.setHex(0x93c5fd);
      motionRig.eqMat.emissive.setHex(0x2563eb);
      motionRig.moteMat.emissive.setHex(0x60a5fa);
      motionRig.upperArcMat.color.setHex(0x60a5fa);
      motionRig.upperArcMat.emissive.setHex(0x1d4ed8);
      anchorStage.frameAccentMat.color.setHex(0x60a5fa);
      anchorStage.frameAccentMat.emissive.setHex(0x2563eb);
    }

    paintLedWallCanvas(
      ledCanvas,
      currentSlide,
      currentTheme,
      clock.getElapsedTime(),
      1,
      smoothedVoice
    );
    ledTexture.needsUpdate = true;
    anchorStage.updateFaceAnimation(smoothedVoice, 0, currentTheme);
  };

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  const handleContextLost = (e: Event) => {
    e.preventDefault();
  };
  canvas.addEventListener('webglcontextlost', handleContextLost, false);

  const clock = new THREE.Clock();
  let frameId = 0;
  let disposed = false;
  let blinkTimer = 2.6;

  function afterDraw(cb: () => void) {
    if (disposed) return;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function updateCameraTargets(elapsed: number, stingerBoost: number) {
    const mode = currentCameraMode;
    const sceneIdx = currentSlide.sceneIndex;
    const motionScale =
      currentMotionMode === 'dynamic'
        ? 1.0
        : currentMotionMode === 'orbit'
          ? 1.25
          : 0.35;

    // Continuous 3D Cinematic Orbit preset overrides auto framing with smooth studio orbit
    if (mode === 'auto' && currentMotionMode === 'orbit') {
      const orbitAngle = Math.sin(elapsed * 0.28) * 0.44;
      const radius = 3.92 + Math.cos(elapsed * 0.42) * 0.28;
      _camTargetPos.set(
        Math.sin(orbitAngle) * radius,
        1.82 + Math.sin(elapsed * 0.52) * 0.16,
        Math.cos(orbitAngle) * radius
      );
      _camTargetLook.set(-0.08, 1.56, -0.35);
      return;
    }

    if (mode === 'wide' || (mode === 'auto' && (sceneIdx === 0 || sceneIdx === 4))) {
      // Sweeping broadcast crane wide shot
      const craneX = Math.sin(elapsed * 0.44) * 0.52 * motionScale;
      const craneY = 1.92 + Math.sin(elapsed * 0.36) * 0.16 * motionScale + stingerBoost * 0.24;
      const craneZ = 4.42 - Math.cos(elapsed * 0.28) * 0.22 * motionScale + stingerBoost * 0.38;
      _camTargetPos.set(0.18 + craneX, craneY, craneZ);
      _camTargetLook.set(0.02, 1.54, -0.35);
    } else if (mode === 'anchor' || (mode === 'auto' && sceneIdx === 3)) {
      // Expressive Hanbok Anchor close-up with gentle jib arc
      const jibX = Math.sin(elapsed * 0.5) * 0.18 * motionScale;
      const jibY = 1.78 + Math.cos(elapsed * 0.45) * 0.06 * motionScale;
      _camTargetPos.set(-0.54 + jibX, jibY, 2.72 + stingerBoost * 0.32);
      _camTargetLook.set(-0.72, 1.66, -0.05);
    } else if (mode === 'wall' || (mode === 'auto' && sceneIdx === 2)) {
      // Dynamic diagonal dolly highlighting the 3D LED briefing wall + anchor silhouette
      const dollyX = Math.sin(elapsed * 0.46) * 0.28 * motionScale;
      const dollyY = 1.76 + Math.sin(elapsed * 0.52) * 0.1 * motionScale;
      _camTargetPos.set(-0.84 + dollyX, dollyY, 3.68 + stingerBoost * 0.28);
      _camTargetLook.set(0.54, 1.72, -1.55);
    } else {
      // Scene 1: Sweeping Korean 9-o'clock 2-shot crane glide (Hanbok Anchor + LED Wall)
      const glideX = Math.sin(elapsed * 0.42) * 0.32 * motionScale;
      const glideY = 1.8 + Math.cos(elapsed * 0.38) * 0.1 * motionScale;
      _camTargetPos.set(0.46 + glideX, glideY, 3.82 + stingerBoost * 0.32);
      _camTargetLook.set(0.02, 1.6, -0.45);
    }
  }

  function tick() {
    if (disposed) return;

    const delta = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.getElapsedTime();

    // Scene transition envelope (0 -> 1 over 0.85s)
    if (sceneTransitionElapsed < 1) {
      sceneTransitionElapsed = Math.min(1, sceneTransitionElapsed + delta / 0.85);
    }
    const stingerPulse =
      sceneTransitionElapsed < 1
        ? Math.sin(sceneTransitionElapsed * Math.PI)
        : 0;

    // 1. Dynamic 3D Camera Crane Choreography + Subtle FOV Motion Cue
    updateCameraTargets(elapsed, stingerPulse);
    const camLambda = currentMotionMode === 'calm' ? 2.2 : 3.2;
    camera.position.x = THREE.MathUtils.damp(
      camera.position.x,
      _camTargetPos.x,
      camLambda,
      delta
    );
    camera.position.y = THREE.MathUtils.damp(
      camera.position.y,
      _camTargetPos.y,
      camLambda,
      delta
    );
    camera.position.z = THREE.MathUtils.damp(
      camera.position.z,
      _camTargetPos.z,
      camLambda,
      delta
    );
    _camCurrentLook.x = THREE.MathUtils.damp(
      _camCurrentLook.x,
      _camTargetLook.x,
      3.5,
      delta
    );
    _camCurrentLook.y = THREE.MathUtils.damp(
      _camCurrentLook.y,
      _camTargetLook.y,
      3.5,
      delta
    );
    _camCurrentLook.z = THREE.MathUtils.damp(
      _camCurrentLook.z,
      _camTargetLook.z,
      3.5,
      delta
    );
    camera.lookAt(_camCurrentLook);

    const targetFov =
      currentMotionMode === 'calm'
        ? 40
        : 40 + stingerPulse * 3.2 + smoothedVoice * 0.65;
    if (Math.abs(camera.fov - targetFov) > 0.02) {
      camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 4.5, delta);
      camera.updateProjectionMatrix();
    }

    // 2. Real-Time Speech Amplitude & Expressive Hanbok Anchor 3D Motion
    const targetSpeech = isPlaying
      ? Math.max(
          voiceLevel,
          0.18 +
            Math.abs(Math.sin(elapsed * 10.5)) *
              0.28 *
              (0.5 + 0.5 * Math.sin(elapsed * 2.8))
        )
      : 0;
    smoothedVoice = THREE.MathUtils.damp(smoothedVoice, targetSpeech, 16, delta);

    blinkTimer -= delta;
    if (blinkTimer <= 0) {
      blinkTimer = 3.2 + (Math.sin(elapsed) + 1) * 1.1;
    }
    const blinkAmount =
      blinkTimer < 0.16 ? Math.sin((blinkTimer / 0.16) * Math.PI) : 0;

    anchorStage.updateFaceAnimation(smoothedVoice, blinkAmount, currentTheme);

    // Expressive broadcast anchor breathing + speech-cadence head/shoulder motion
    const gestureAmp = isPlaying ? 1.0 : 0.42;
    anchorStage.presenterPivot.position.y =
      Math.sin(elapsed * 1.65) * 0.011 + smoothedVoice * 0.012;
    anchorStage.presenterPivot.rotation.y =
      Math.sin(elapsed * 0.85) * 0.045 * gestureAmp +
      Math.sin(elapsed * 2.1) * smoothedVoice * 0.025;
    anchorStage.presenterPivot.rotation.x =
      Math.sin(elapsed * 1.25) * 0.02 * gestureAmp - smoothedVoice * 0.014;
    anchorStage.presenterPivot.rotation.z =
      Math.sin(elapsed * 0.65) * 0.012 * gestureAmp;

    // Voice-reactive anchor frame accent glow
    anchorStage.frameAccentMat.emissiveIntensity =
      0.85 + smoothedVoice * 1.1 + stingerPulse * 0.9;

    // 3. Korean 3D Motion Graphics Choreography (Ribbons + Floor Rings + Overhead Arcs + Light Motes + 3D Equalizer Arc)
    const speedFactor =
      currentMotionMode === 'calm'
        ? 0.45
        : isPlaying
          ? 1.25
          : 0.8;

    motionRig.ribbonGroup.rotation.y += delta * 0.24 * speedFactor + stingerPulse * delta * 0.85;
    motionRig.ribbonGroup.rotation.z = Math.sin(elapsed * 0.55) * 0.09;
    motionRig.ribbonGroup.position.y = 1.95 + Math.sin(elapsed * 0.8) * 0.08;

    motionRig.upperArcGroup.rotation.y -= delta * 0.36 * speedFactor;
    floorRings.rotation.z += delta * 0.075 * speedFactor;

    // Dynamic Studio Key/Rim Light Motion Sweep
    rimLight.intensity = 1.35 + smoothedVoice * 0.55 + stingerPulse * 0.65;
    rimLight.position.x = -3.2 + Math.sin(elapsed * 0.6) * 0.95;

    // Curved 32-Bar Audio-Reactive 3D Equalizer Wave
    for (let i = 0; i < motionRig.eqCount; i++) {
      const frac = i / (motionRig.eqCount - 1);
      const angle = Math.PI * 1.18 - frac * Math.PI * 0.36;
      const r = 2.75;
      const x = 0.2 + Math.cos(angle) * r;
      const z = 0.72 + Math.sin(angle) * r;
      const wave =
        0.16 +
        Math.abs(Math.sin(elapsed * 4.2 + i * 0.48)) * (0.2 + smoothedVoice * 0.82) +
        stingerPulse * 0.35;
      const barH = 0.14 + wave * 0.58;
      _dummyObj.position.set(x, 0.94 + barH * 0.5, z);
      _dummyObj.scale.set(1, barH, 1);
      _dummyObj.rotation.set(0, -angle + Math.PI * 0.5, 0);
      _dummyObj.updateMatrix();
      motionRig.eqInstanced.setMatrixAt(i, _dummyObj.matrix);
    }
    motionRig.eqInstanced.instanceMatrix.needsUpdate = true;

    // 48 Floating Korean Light Motes drifting gracefully upward in orbital paths
    for (let i = 0; i < motionRig.moteCount; i++) {
      const radius = motionRig.moteSeeds[i * 5 + 0];
      const baseAngle = motionRig.moteSeeds[i * 5 + 1];
      const baseY = motionRig.moteSeeds[i * 5 + 2];
      const speed = motionRig.moteSeeds[i * 5 + 3] * speedFactor;
      const scale = motionRig.moteSeeds[i * 5 + 4];

      const a = baseAngle + elapsed * speed;
      const y = ((baseY + elapsed * (0.14 + speed * 0.35)) % 3.6) + 0.35;
      const pulse = scale * (0.75 + 0.35 * Math.sin(elapsed * 2.6 + i));
      _dummyObj.position.set(
        Math.cos(a) * radius,
        y,
        Math.sin(a) * radius - 0.65
      );
      _dummyObj.rotation.set(elapsed * 0.9 + i, elapsed * 1.1, 0);
      _dummyObj.scale.setScalar(pulse);
      _dummyObj.updateMatrix();
      motionRig.moteInstanced.setMatrixAt(i, _dummyObj.matrix);
    }
    motionRig.moteInstanced.instanceMatrix.needsUpdate = true;

    // 4. Live Kinetic LED Wall Repaint (~10fps during playback or during scene transition)
    const ledInterval = sceneTransitionElapsed < 1 ? 0.045 : isPlaying ? 0.1 : 0.22;
    if (elapsed - lastLedPaintElapsed >= ledInterval) {
      lastLedPaintElapsed = elapsed;
      paintLedWallCanvas(
        ledCanvas,
        currentSlide,
        currentTheme,
        elapsed,
        sceneTransitionElapsed,
        smoothedVoice
      );
      ledTexture.needsUpdate = true;
    }

    // 5. Theme-Specific 3D Motion (Yeouido Live 3D Bars / Seoul Namsan Beacon Pulse)
    if (yeouidoGroup.visible) {
      for (let i = 0; i < barCount; i++) {
        const side = i < barCount / 2 ? -1 : 1;
        const idx = i % (barCount / 2);
        const x = side * (2.35 + idx * 0.24);
        const z = -2.35 - idx * 0.24;
        const barH =
          0.65 +
          Math.abs(Math.sin(elapsed * 1.45 + i * 0.6)) * 1.7 +
          smoothedVoice * 0.65 +
          stingerPulse * 0.45;
        _dummyObj.position.set(x, barH * 0.5, z);
        _dummyObj.scale.set(1, barH, 1);
        _dummyObj.rotation.set(0, 0, 0);
        _dummyObj.updateMatrix();
        barInstanced.setMatrixAt(i, _dummyObj.matrix);
      }
      barInstanced.instanceMatrix.needsUpdate = true;
    }

    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  tick();

  return {
    setTheme(theme) {
      applyThemeVisuals(theme);
    },
    setCameraMode(mode) {
      currentCameraMode = mode;
    },
    setMotionMode(mode) {
      currentMotionMode = mode;
    },
    setSceneSlide(slide) {
      const changed =
        slide.sceneIndex !== currentSlide.sceneIndex ||
        slide.scriptText !== currentSlide.scriptText;
      currentSlide = slide;
      if (changed) {
        sceneTransitionElapsed = 0;
      }
      paintLedWallCanvas(
        ledCanvas,
        currentSlide,
        currentTheme,
        clock.getElapsedTime(),
        sceneTransitionElapsed,
        smoothedVoice
      );
      ledTexture.needsUpdate = true;
    },
    setPlaying(playing) {
      isPlaying = playing;
    },
    setVoiceLevel(level) {
      voiceLevel = Math.max(0, Math.min(1, level));
    },
    getCanvas() {
      return canvas;
    },
    resize(nextW?: number, nextH?: number) {
      width = Math.max(nextW ?? container.clientWidth ?? 960, 320);
      height = Math.max(nextH ?? container.clientHeight ?? 540, 200);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      anchorStage.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material];
          mats.forEach((m) => {
            if (!m) return;
            const std = m as THREE.MeshStandardMaterial;
            std.map?.dispose();
            std.emissiveMap?.dispose();
            m.dispose();
          });
        }
      });
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    },
  };
}
