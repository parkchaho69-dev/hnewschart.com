import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Download,
  FileEdit,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  BroadcastCameraMode,
  BroadcastSceneSlide,
  Korean3DSceneController,
  KoreanStudioTheme,
  MotionChoreographyMode,
  createKorean3DNewsScene,
} from '../lib/korean3dNewsScene';
import { NewsCategory } from '../types/news';

interface LiveBriefLine {
  tag: string;
  text: string;
}

interface LiveBriefData {
  category: string;
  lang: string;
  articleCount: number;
  headline?: string;
  lines?: LiveBriefLine[];
  keywords: string[];
  generatedAt: string;
}

interface ScriptSceneItem {
  id: string;
  label: string;
  tag: string;
  text: string;
  fallbackSeconds: number;
}

type AnchorVoiceId = 'Kore' | 'Charon' | 'Fenrir';

interface Korean3DNewsVideoStudioProps {
  brief: LiveBriefData | null;
  activeCategory: NewsCategory;
  sectionRef?: React.RefObject<HTMLElement | null>;
}

function buildDefaultScriptScenes(
  brief: LiveBriefData | null,
  activeCategory: NewsCategory,
  lang: string
): ScriptSceneItem[] {
  const isKo = lang === 'ko';
  const catLabel = brief?.category || activeCategory;
  const lines = brief?.lines ?? [];
  const headline =
    brief?.headline ||
    (isKo
      ? `${catLabel} 실시간 주요 이슈 핵심 브리핑`
      : `Real-time ${catLabel} news briefing`);

  const l1 = lines[0] ?? {
    tag: catLabel,
    text: isKo
      ? '실시간 AI 핵심 3줄 요약을 불러오면 첫 번째 핵심 브리핑 대본이 자동 반영됩니다.'
      : 'First real-time AI summary point loads automatically here.',
  };
  const l2 = lines[1] ?? {
    tag: catLabel,
    text: isKo
      ? '카테고리를 변경하거나 실시간 갱신을 누르면 최신 이슈 흐름에 맞춰 대본이 갱신됩니다.'
      : 'Switch categories or refresh to update the broadcast script.',
  };
  const l3 = lines[2] ?? {
    tag: catLabel,
    text: isKo
      ? '한국형 3D 스튜디오와 AI 아나운서 음성으로 뉴스 영상을 바로 제작하고 다운로드할 수 있습니다.'
      : 'Produce and download a Korean-style 3D broadcast video with AI anchor audio.',
  };

  return [
    {
      id: 'intro',
      label: isKo ? '오프닝' : 'Intro',
      tag: isKo ? '한복 AI 아나운서' : 'Korean Hanbok Anchor',
      text: isKo
        ? `안녕하세요, H뉴스차트 3D 브리핑입니다. ${headline}`
        : `Welcome to HNewsChart 3D Briefing. ${headline}`,
      fallbackSeconds: 4.8,
    },
    {
      id: 'line-1',
      label: isKo ? '핵심 01' : 'Point 01',
      tag: l1.tag,
      text: l1.text,
      fallbackSeconds: 5.5,
    },
    {
      id: 'line-2',
      label: isKo ? '핵심 02' : 'Point 02',
      tag: l2.tag,
      text: l2.text,
      fallbackSeconds: 5.5,
    },
    {
      id: 'line-3',
      label: isKo ? '핵심 03' : 'Point 03',
      tag: l3.tag,
      text: l3.text,
      fallbackSeconds: 5.5,
    },
    {
      id: 'outro',
      label: isKo ? '클로징' : 'Outro',
      tag: 'H뉴스차트',
      text: isKo
        ? '지금까지 H뉴스차트 AI 핵심 3줄 요약이었습니다. 자세한 원문은 언론사 공식 도메인에서 확인해 주세요.'
        : 'That wraps up the HNewsChart AI 3-line briefing. Visit official publisher domains for full coverage.',
      fallbackSeconds: 4.8,
    },
  ];
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function playBroadcastOpeningChime(
  audioCtx: AudioContext,
  destination: AudioNode
) {
  const now = audioCtx.currentTime;
  const freqs = [523.25, 659.25, 783.99, 1046.5];
  freqs.forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + idx * 0.08);
    gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.08 + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.65);
    osc.connect(gain);
    gain.connect(destination);
    osc.start(now + idx * 0.08);
    osc.stop(now + idx * 0.08 + 0.7);
  });
}

function playSceneTransitionStinger(
  audioCtx: AudioContext,
  destination: AudioNode
) {
  const now = audioCtx.currentTime;
  const notes = [659.25, 987.77];
  notes.forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.055);
    gain.gain.setValueAtTime(0.0001, now + idx * 0.055);
    gain.gain.exponentialRampToValueAtTime(0.055, now + idx * 0.055 + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.32);
    osc.connect(gain);
    gain.connect(destination);
    osc.start(now + idx * 0.055);
    osc.stop(now + idx * 0.055 + 0.36);
  });
}

function drawBroadcastOverlayOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scene: ScriptSceneItem,
  sceneIdx: number,
  totalScenes: number,
  category: string,
  timeLabel: string,
  sceneElapsedSec: number,
  voiceAmp: number
) {
  const reveal = 1 - Math.pow(1 - Math.min(1, Math.max(0, sceneElapsedSec / 0.55)), 3);

  // Top-left Korean TV Live Broadcast Bug
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fillRect(36, 28, 396, 46);
  ctx.fillStyle = '#C5221F';
  ctx.fillRect(36, 28, 108, 46);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 17px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('3D MOTION', 90, 51);

  ctx.textAlign = 'left';
  ctx.font = '700 18px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
  ctx.fillText(`H뉴스차트 · ${category}`, 158, 51);

  // Top-right Scene Counter + Time
  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  ctx.fillRect(width - 230, 28, 194, 46);
  ctx.fillStyle = '#93C5FD';
  ctx.textAlign = 'center';
  ctx.font = '700 17px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
  ctx.fillText(`${scene.label}  (${sceneIdx + 1}/${totalScenes})`, width - 133, 51);

  // Bottom Korean TV News Lower-Third Chyron Bar with kinetic slide-in
  const slideShiftY = (1 - reveal) * 26;
  const barX = 36;
  const barY = height - 146 + slideShiftY;
  const barW = width - 72;
  const barH = 112;

  ctx.save();
  ctx.globalAlpha = 0.2 + 0.8 * reveal;

  ctx.fillStyle = 'rgba(8, 15, 30, 0.92)';
  ctx.fillRect(barX, barY, barW, barH);

  // Top Taegeuk-inspired cobalt/crimson broadcast rule with reveal sweep
  ctx.fillStyle = '#1A73E8';
  ctx.fillRect(barX, barY, barW * 0.72 * reveal, 4);
  ctx.fillStyle = '#C5221F';
  ctx.fillRect(barX + barW * 0.72, barY, barW * 0.28 * reveal, 4);

  // Tag header strip inside lower-third
  ctx.fillStyle = '#93C5FD';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '800 18px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
  ctx.fillText(
    `${scene.label}  |  ${scene.tag}  ·  ${timeLabel}`,
    barX + 24,
    barY + 30
  );

  // Live audio-reactive mini equalizer bars on the right side of chyron header
  const eqBaseX = barX + barW - 118;
  for (let i = 0; i < 10; i++) {
    const amp =
      0.18 +
      Math.abs(Math.sin(sceneElapsedSec * 9.5 + i * 0.8)) * (0.25 + voiceAmp * 0.75);
    const bh = Math.round(6 + amp * 16);
    ctx.fillStyle = i % 2 === 0 ? '#60A5FA' : '#FBBF24';
    ctx.fillRect(eqBaseX + i * 9, barY + 30 - bh / 2, 5, bh);
  }

  // Subtitle text (auto-wrapped up to 2 lines)
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 24px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
  const words = scene.text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  const maxW = barW - 48;
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxW) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);

  lines.slice(0, 2).forEach((ln, i) => {
    ctx.fillText(ln, barX + 24 + (1 - reveal) * 18, barY + 64 + i * 32);
  });

  // Smooth continuous bottom progress track
  const sceneIntraFrac = Math.min(1, sceneElapsedSec / Math.max(scene.fallbackSeconds, 3));
  const progress = Math.min(1, (sceneIdx + sceneIntraFrac) / totalScenes);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(barX, barY + barH - 4, barW, 4);
  ctx.fillStyle = '#3B82F6';
  ctx.fillRect(barX, barY + barH - 4, barW * progress, 4);

  ctx.restore();
}

export function Korean3DNewsVideoStudio({
  brief,
  activeCategory,
  sectionRef,
}: Korean3DNewsVideoStudioProps) {
  const { lang } = useLanguage();
  const isKo = lang === 'ko';

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<Korean3DSceneController | null>(null);

  const [studioTheme, setStudioTheme] = useState<KoreanStudioTheme>('hanok');
  const [cameraMode, setCameraMode] = useState<BroadcastCameraMode>('auto');
  const [motionMode, setMotionMode] = useState<MotionChoreographyMode>('dynamic');
  const [voiceName, setVoiceName] = useState<AnchorVoiceId>('Kore');
  const [muteAudio, setMuteAudio] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showScriptEditor, setShowScriptEditor] = useState(false);

  const [scenes, setScenes] = useState<ScriptSceneItem[]>(() =>
    buildDefaultScriptScenes(brief, activeCategory, lang)
  );
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGeneratingVoice, setIsGeneratingVoice] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordProgress, setRecordProgress] = useState(0);
  const [studioError, setStudioError] = useState<string | null>(null);
  const [voiceReadyKey, setVoiceReadyKey] = useState<string>('');
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);

  // Mutable audio & playback refs (never cause WebGL unmount)
  const audioBuffersRef = useRef<Map<string, AudioBuffer>>(new Map());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const playbackTimerRef = useRef<number | null>(null);
  const levelRafRef = useRef<number>(0);
  const runTokenRef = useRef(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const compositeRafRef = useRef<number>(0);

  const timeLabel = useMemo(() => {
    const dt = brief?.generatedAt ? new Date(brief.generatedAt) : new Date();
    if (Number.isNaN(dt.getTime())) return 'LIVE';
    const hh = String(dt.getHours()).padStart(2, '0');
    const mm = String(dt.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }, [brief?.generatedAt]);

  // Sync script whenever a new live 3-line brief arrives
  useEffect(() => {
    setScenes(buildDefaultScriptScenes(brief, activeCategory, lang));
    setActiveSceneIndex(0);
  }, [brief, activeCategory, lang]);

  const scriptFingerprint = useMemo(
    () => `${voiceName}:${lang}:${scenes.map((s) => s.text).join('|')}`,
    [voiceName, lang, scenes]
  );
  const hasVoiceForCurrentScript = voiceReadyKey === scriptFingerprint;

  // Mount Three.js scene ONCE in dedicated ref container
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const controller = createKorean3DNewsScene(mountEl);
    controllerRef.current = controller;

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) {
        controller.resize(width, height);
      }
    });
    resizeObserver.observe(mountEl);

    return () => {
      resizeObserver.disconnect();
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  // Push studio theme, camera mode, playback flag & active slide to 3D controller
  useEffect(() => {
    controllerRef.current?.setTheme(studioTheme);
  }, [studioTheme]);

  useEffect(() => {
    controllerRef.current?.setCameraMode(cameraMode);
  }, [cameraMode]);

  useEffect(() => {
    controllerRef.current?.setMotionMode(motionMode);
  }, [motionMode]);

  useEffect(() => {
    controllerRef.current?.setPlaying(isPlaying || isRecording);
  }, [isPlaying, isRecording]);

  useEffect(() => {
    const current = scenes[activeSceneIndex] ?? scenes[0];
    if (!current) return;
    const slide: BroadcastSceneSlide = {
      sceneIndex: activeSceneIndex,
      totalScenes: scenes.length,
      label: current.label,
      tag: current.tag,
      headline: brief?.headline || current.text,
      scriptText: current.text,
      category: brief?.category || activeCategory,
      keywords: brief?.keywords ?? [],
      timeLabel,
    };
    controllerRef.current?.setSceneSlide(slide);
  }, [activeSceneIndex, scenes, brief, activeCategory, timeLabel]);

  // Cleanup recorded Blob URL & AudioContext on unmount
  useEffect(() => {
    return () => {
      runTokenRef.current += 1;
      if (playbackTimerRef.current) window.clearTimeout(playbackTimerRef.current);
      cancelAnimationFrame(levelRafRef.current);
      cancelAnimationFrame(compositeRafRef.current);
      try {
        activeSourceRef.current?.stop();
      } catch {
        // Ignore already stopped source
      }
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore stop errors
        }
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (recordedVideoUrl) {
        URL.revokeObjectURL(recordedVideoUrl);
      }
    };
  }, [recordedVideoUrl]);

  const ensureAudioContext = useCallback(async (): Promise<AudioContext> => {
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      audioCtxRef.current = new Ctx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      await audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const stopPlaybackAndRecording = useCallback(() => {
    runTokenRef.current += 1;
    if (playbackTimerRef.current) {
      window.clearTimeout(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
    cancelAnimationFrame(levelRafRef.current);
    cancelAnimationFrame(compositeRafRef.current);
    try {
      activeSourceRef.current?.stop();
    } catch {
      // Ignore
    }
    activeSourceRef.current = null;
    controllerRef.current?.setVoiceLevel(0);
    setIsPlaying(false);
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    setIsRecording(false);
  }, []);

  const generateAnchorVoice = useCallback(async (): Promise<boolean> => {
    if (hasVoiceForCurrentScript && audioBuffersRef.current.size >= scenes.length) {
      return true;
    }

    setIsGeneratingVoice(true);
    setStudioError(null);

    try {
      const res = await fetch('/api/ai/news-video-tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          voiceName,
          lang,
          segments: scenes.map((s) => ({ id: s.id, text: s.text })),
        }),
      });

      const payload = (await res.json()) as {
        ok?: boolean;
        error?: string;
        segments?: Array<{ id: string; audioBase64: string; mimeType: string }>;
      };

      if (!res.ok || !payload.ok || !Array.isArray(payload.segments)) {
        throw new Error(
          payload.error ||
            (isKo
              ? 'AI 아나운서 음성을 생성하지 못했습니다.'
              : 'Failed to generate AI anchor voice.')
        );
      }

      const audioCtx = await ensureAudioContext();
      const nextMap = new Map<string, AudioBuffer>();

      for (const seg of payload.segments) {
        const arrayBuf = base64ToArrayBuffer(seg.audioBase64);
        const decoded = await audioCtx.decodeAudioData(arrayBuf.slice(0));
        nextMap.set(seg.id, decoded);
      }

      audioBuffersRef.current = nextMap;
      setVoiceReadyKey(scriptFingerprint);
      return true;
    } catch (err) {
      setStudioError(
        err instanceof Error
          ? err.message
          : isKo
            ? 'AI 아나운서 음성 생성 중 오류가 발생했습니다.'
            : 'Error generating AI anchor audio.'
      );
      return false;
    } finally {
      setIsGeneratingVoice(false);
    }
  }, [
    hasVoiceForCurrentScript,
    scenes,
    voiceName,
    lang,
    isKo,
    ensureAudioContext,
    scriptFingerprint,
  ]);

  const runBroadcastSequence = useCallback(
    async (options: {
      startIndex: number;
      recordToFile: boolean;
      useAudio: boolean;
    }) => {
      stopPlaybackAndRecording();
      const token = runTokenRef.current;
      setStudioError(null);

      let audioCtx: AudioContext | null = null;
      let mixDestination: MediaStreamAudioDestinationNode | null = null;
      let analyser: AnalyserNode | null = null;

      if (options.useAudio) {
        audioCtx = await ensureAudioContext();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        if (!muteAudio) {
          analyser.connect(audioCtx.destination);
        }
        if (options.recordToFile) {
          mixDestination = audioCtx.createMediaStreamDestination();
          analyser.connect(mixDestination);
        }
      }

      let mediaRecorder: MediaRecorder | null = null;
      const recordedChunks: Blob[] = [];
      let compositeCanvas: HTMLCanvasElement | null = null;
      let compositeCtx: CanvasRenderingContext2D | null = null;

      if (options.recordToFile) {
        if (typeof MediaRecorder === 'undefined') {
          setStudioError(
            isKo
              ? '현재 브라우저에서 영상 녹화(MediaRecorder)를 지원하지 않습니다.'
              : 'Video recording (MediaRecorder) is not supported in this browser.'
          );
          return;
        }

        compositeCanvas = document.createElement('canvas');
        compositeCanvas.width = 1280;
        compositeCanvas.height = 720;
        compositeCtx = compositeCanvas.getContext('2d');

        const videoStream = compositeCanvas.captureStream(30);
        const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
        if (mixDestination) {
          tracks.push(...mixDestination.stream.getAudioTracks());
        }
        const combinedStream = new MediaStream(tracks);

        const preferredTypes = [
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm',
        ];
        const mimeType =
          preferredTypes.find((mt) => MediaRecorder.isTypeSupported(mt)) || '';

        mediaRecorder = new MediaRecorder(
          combinedStream,
          mimeType
            ? { mimeType, videoBitsPerSecond: 3_500_000 }
            : { videoBitsPerSecond: 3_500_000 }
        );
        recorderRef.current = mediaRecorder;

        mediaRecorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            recordedChunks.push(ev.data);
          }
        };

        mediaRecorder.onstop = () => {
          cancelAnimationFrame(compositeRafRef.current);
          if (recordedChunks.length > 0 && runTokenRef.current === token) {
            const blob = new Blob(recordedChunks, {
              type: mimeType || 'video/webm',
            });
            const url = URL.createObjectURL(blob);
            setRecordedVideoUrl((prev) => {
              if (prev) URL.revokeObjectURL(prev);
              return url;
            });
          }
          setIsRecording(false);
          setRecordProgress(100);
        };

        setIsRecording(true);
        setRecordProgress(4);
        mediaRecorder.start(250);
      }

      setIsPlaying(true);

      // Start composite draw loop if recording
      let currentIdxRef = options.startIndex;
      let sceneStartedAtMs = performance.now();
      let latestVoiceLevel = 0;

      const drawCompositeFrame = () => {
        if (runTokenRef.current !== token || !compositeCtx || !compositeCanvas) {
          return;
        }
        const glCanvas = controllerRef.current?.getCanvas();
        if (glCanvas) {
          compositeCtx.drawImage(
            glCanvas,
            0,
            0,
            compositeCanvas.width,
            compositeCanvas.height
          );
        }
        const sc = scenes[currentIdxRef] ?? scenes[0];
        if (sc) {
          const sceneElapsedSec = Math.max(
            0,
            (performance.now() - sceneStartedAtMs) / 1000
          );
          drawBroadcastOverlayOnCanvas(
            compositeCtx,
            compositeCanvas.width,
            compositeCanvas.height,
            sc,
            currentIdxRef,
            scenes.length,
            brief?.category || activeCategory,
            timeLabel,
            sceneElapsedSec,
            latestVoiceLevel
          );
        }
        compositeRafRef.current = requestAnimationFrame(drawCompositeFrame);
      };

      if (options.recordToFile) {
        drawCompositeFrame();
      }

      // Real-time lip-sync analyser pump
      const timeDomain = analyser ? new Uint8Array(analyser.fftSize) : null;
      const pumpLipSync = () => {
        if (runTokenRef.current !== token) return;
        if (analyser && timeDomain) {
          analyser.getByteTimeDomainData(timeDomain);
          let sumSq = 0;
          for (let i = 0; i < timeDomain.length; i++) {
            const norm = (timeDomain[i] - 128) / 128;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / timeDomain.length);
          latestVoiceLevel = Math.min(1, rms * 5.2);
          controllerRef.current?.setVoiceLevel(latestVoiceLevel);
        }
        levelRafRef.current = requestAnimationFrame(pumpLipSync);
      };
      if (analyser) {
        pumpLipSync();
      }

      // Play subtle broadcast opening chime on Scene 0
      if (options.startIndex === 0 && audioCtx && analyser) {
        playBroadcastOpeningChime(audioCtx, analyser);
      }

      for (let i = options.startIndex; i < scenes.length; i++) {
        if (runTokenRef.current !== token) break;
        currentIdxRef = i;
        sceneStartedAtMs = performance.now();
        setActiveSceneIndex(i);
        if (i > options.startIndex && audioCtx && analyser) {
          playSceneTransitionStinger(audioCtx, analyser);
        }
        if (options.recordToFile) {
          setRecordProgress(Math.round(((i + 0.5) / scenes.length) * 94));
        }

        const sceneItem = scenes[i];
        const buffer = options.useAudio
          ? audioBuffersRef.current.get(sceneItem.id)
          : undefined;

        if (buffer && audioCtx && analyser) {
          await new Promise<void>((resolve) => {
            if (runTokenRef.current !== token) {
              resolve();
              return;
            }
            const src = audioCtx!.createBufferSource();
            src.buffer = buffer;
            src.connect(analyser!);
            activeSourceRef.current = src;
            src.onended = () => {
              if (activeSourceRef.current === src) {
                activeSourceRef.current = null;
              }
              playbackTimerRef.current = window.setTimeout(resolve, 350);
            };
            src.start();
          });
        } else {
          await new Promise<void>((resolve) => {
            playbackTimerRef.current = window.setTimeout(
              resolve,
              sceneItem.fallbackSeconds * 1000
            );
          });
        }
      }

      if (runTokenRef.current === token) {
        cancelAnimationFrame(levelRafRef.current);
        controllerRef.current?.setVoiceLevel(0);
        setIsPlaying(false);
        if (mediaRecorder && mediaRecorder.state !== 'inactive') {
          mediaRecorder.stop();
        }
      }
    },
    [
      stopPlaybackAndRecording,
      ensureAudioContext,
      muteAudio,
      isKo,
      scenes,
      brief?.category,
      activeCategory,
      timeLabel,
    ]
  );

  const handlePlayToggle = async () => {
    if (isPlaying) {
      stopPlaybackAndRecording();
      return;
    }
    const useAudio = hasVoiceForCurrentScript && !muteAudio;
    await runBroadcastSequence({
      startIndex: activeSceneIndex >= scenes.length - 1 ? 0 : activeSceneIndex,
      recordToFile: false,
      useAudio,
    });
  };

  const handleProduceKorean3DVideo = async () => {
    if (isRecording) {
      stopPlaybackAndRecording();
      return;
    }

    let voiceOk = false;
    if (!muteAudio) {
      voiceOk = await generateAnchorVoice();
    }

    await runBroadcastSequence({
      startIndex: 0,
      recordToFile: true,
      useAudio: voiceOk && !muteAudio,
    });
  };

  const currentScene = scenes[activeSceneIndex] ?? scenes[0];

  return (
    <section
      ref={sectionRef}
      aria-label={
        isKo
          ? '한국형 3D AI 뉴스 영상 제작 스튜디오'
          : 'Korean-Style 3D AI News Video Studio'
      }
      className="mb-8 overflow-hidden rounded-2xl border border-neutral-200 bg-white"
    >
      {/* Top Studio Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 px-5 py-4 sm:px-6">
        <div>
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 className="text-base font-bold text-neutral-900 sm:text-lg">
              {isKo
                ? '한국형 3D 모션 영상 뉴스 스튜디오'
                : 'Korean 3D Motion Video News Studio'}
            </h2>
            <span className="text-xs text-neutral-500">
              {isKo
                ? '한복 3D 아나운서 · 태극 모션 그래픽 · 실시간 음파 3D 연출 · 1280×720 HD WebM 제작'
                : '3D Hanbok Anchor · Taegeuk 3D Motion Graphics · Live Audio Wave · HD WebM'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowScriptEditor((prev) => !prev)}
            className="flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50"
          >
            <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isKo ? '대본 편집' : 'Edit Script'}</span>
          </button>

          <button
            type="button"
            onClick={() => void generateAnchorVoice()}
            disabled={isGeneratingVoice || isRecording}
            className="flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 transition-colors hover:bg-neutral-50 disabled:opacity-50"
          >
            <Volume2 className="h-3.5 w-3.5 text-[#1A73E8]" aria-hidden="true" />
            <span>
              {isGeneratingVoice
                ? isKo
                  ? 'AI 음성 생성 중...'
                  : 'Generating Voice...'
                : hasVoiceForCurrentScript
                  ? isKo
                    ? 'AI 아나운서 음성 준비 완료'
                    : 'AI Voice Ready'
                  : isKo
                    ? 'AI 아나운서 음성 생성'
                    : 'Generate AI Voice'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void handleProduceKorean3DVideo()}
            disabled={isGeneratingVoice}
            className={`flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white transition-colors disabled:opacity-50 ${
              isRecording
                ? 'bg-[#C5221F] hover:bg-[#A51B18]'
                : 'bg-[#1A73E8] hover:bg-[#1557B0]'
            }`}
          >
            {isRecording ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span className="tabular-nums">
                  {isKo
                    ? `3D 녹화 중 (${recordProgress}%)`
                    : `Recording (${recordProgress}%)`}
                </span>
              </>
            ) : (
              <>
                <Clapperboard className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {isKo
                    ? '한국형 3D 모션 영상 제작 (.webm)'
                    : 'Produce 3D Motion Video (.webm)'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Real Error Feedback Banner (Never Mask Errors) */}
      {studioError && (
        <div
          role="alert"
          className="mx-5 mt-4 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/60 px-4 py-2.5 text-xs text-red-800 sm:mx-6"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <span>{studioError}</span>
          </div>
          <button
            type="button"
            onClick={() => setStudioError(null)}
            className="shrink-0 font-semibold hover:underline"
          >
            {isKo ? '닫기' : 'Close'}
          </button>
        </div>
      )}

      {/* 3D Broadcast Viewport (100% Unobstructed Center + Collapsible Bottom Dock) */}
      <div className="relative mx-5 my-4 overflow-hidden rounded-xl bg-[#061021] sm:mx-6">
        <div className="relative aspect-video w-full">
          {/* Dedicated isolated WebGL canvas container */}
          <div
            ref={canvasMountRef}
            className="h-full w-full"
            aria-label="한국형 3D 뉴스 스튜디오 화면"
          />

          {/* Top-Left Minimal Broadcast Title Overlay (Solid Surface, Zero Backdrop-Blur, Zero Pulsing Dots) */}
          <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center overflow-hidden rounded-md border border-white/15 bg-slate-950/90 text-[11px] font-semibold text-white">
            <span className="bg-[#C5221F] px-2 py-1 font-bold tracking-tight">
              3D MOTION
            </span>
            <span className="px-2.5 py-1 text-slate-100">
              H뉴스차트 · {brief?.category || activeCategory} · {currentScene?.label}
            </span>
          </div>

          {/* Semantic Korean Broadcast Lower-Third Subtitle Bar */}
          {currentScene && (
            <div
              className={`pointer-events-none absolute inset-x-3 z-10 transition-all duration-200 sm:inset-x-5 ${
                dockCollapsed ? 'bottom-11' : 'bottom-[86px] sm:bottom-[74px]'
              }`}
            >
              <div className="overflow-hidden rounded-lg border border-white/15 bg-slate-950/90 px-4 py-2.5 text-white">
                <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-semibold text-blue-300">
                  <span>
                    {currentScene.label} · {currentScene.tag}
                  </span>
                  <span className="font-mono tabular-nums text-slate-400">
                    {activeSceneIndex + 1} / {scenes.length}
                  </span>
                </div>
                <p className="line-clamp-2 text-xs font-medium leading-relaxed text-slate-50 sm:text-sm">
                  {currentScene.text}
                </p>
              </div>
            </div>
          )}

          {/* Unified Collapsible Bottom Control Dock (Zero Side-Panel Clutter, No Backdrop-Filter) */}
          <div className="absolute inset-x-0 bottom-2 z-20 flex flex-col items-center px-3">
            <button
              type="button"
              onClick={() => setDockCollapsed((prev) => !prev)}
              aria-expanded={!dockCollapsed}
              className="mb-1 flex items-center gap-1 rounded-t-md border border-b-0 border-white/15 bg-slate-950/92 px-3 py-0.5 text-[11px] font-medium text-slate-300 transition-colors hover:text-white"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="h-3 w-3" aria-hidden="true" />
                  <span>{isKo ? '스튜디오 컨트롤 열기' : 'Show Controls'}</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
                  <span>{isKo ? '컨트롤 숨기기' : 'Hide Controls'}</span>
                </>
              )}
            </button>

            {!dockCollapsed && (
              <div className="flex w-full max-w-[920px] flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-slate-950/94 px-3 py-2 text-xs text-slate-200">
                {/* Transport Controls */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handlePlayToggle()}
                    disabled={isRecording}
                    className="flex h-8 items-center gap-1.5 rounded-lg bg-[#1A73E8] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0] disabled:opacity-50"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isKo ? '정지' : 'Pause'}</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isKo ? '3D 모션 재생' : 'Play 3D Motion'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      stopPlaybackAndRecording();
                      setActiveSceneIndex(0);
                    }}
                    aria-label={isKo ? '처음으로' : 'Restart'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setMuteAudio((m) => !m)}
                    aria-label={muteAudio ? '음소거 해제' : '음소거'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
                  >
                    {muteAudio ? (
                      <VolumeX className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Scene Switcher */}
                <div className="flex items-center gap-1">
                  {scenes.map((sc, idx) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setActiveSceneIndex(idx)}
                      className={`h-7 whitespace-nowrap rounded-md px-2 text-[11px] font-medium transition-colors ${
                        activeSceneIndex === idx
                          ? 'bg-white text-slate-950 font-bold'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>

                {/* Korean 3D Studio Theme + Camera + Voice */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    aria-label={isKo ? '한국형 3D 스튜디오 테마' : 'Korean 3D Studio Theme'}
                    value={studioTheme}
                    onChange={(e) =>
                      setStudioTheme(e.target.value as KoreanStudioTheme)
                    }
                    className="h-8 rounded-lg border border-white/15 bg-slate-900 px-2 text-[11px] font-medium text-slate-100 focus:outline-none"
                  >
                    <option value="hanok">
                      {isKo ? '모던 한옥 처마 3D' : 'Modern Hanok Studio'}
                    </option>
                    <option value="seoul">
                      {isKo ? '서울 남산 야경 3D' : 'Seoul Namsan Night'}
                    </option>
                    <option value="yeouido">
                      {isKo ? '여의도 금융 라이브 3D' : 'Yeouido Financial 3D'}
                    </option>
                  </select>

                  <select
                    aria-label={isKo ? '3D 모션 연출 스타일' : '3D Motion Style'}
                    value={motionMode}
                    onChange={(e) =>
                      setMotionMode(e.target.value as MotionChoreographyMode)
                    }
                    className="h-8 rounded-lg border border-white/15 bg-slate-900 px-2 text-[11px] font-medium text-slate-100 focus:outline-none"
                  >
                    <option value="dynamic">
                      {isKo ? '모션: 다이나믹 크레인' : 'Motion: Dynamic Crane'}
                    </option>
                    <option value="orbit">
                      {isKo ? '모션: 시네마틱 궤도' : 'Motion: Cinematic Orbit'}
                    </option>
                    <option value="calm">
                      {isKo ? '모션: 차분한 9시 뉴스' : 'Motion: Calm Broadcast'}
                    </option>
                  </select>

                  <select
                    aria-label={isKo ? '방송 카메라 구도' : 'Camera Angle'}
                    value={cameraMode}
                    onChange={(e) =>
                      setCameraMode(e.target.value as BroadcastCameraMode)
                    }
                    className="h-8 rounded-lg border border-white/15 bg-slate-900 px-2 text-[11px] font-medium text-slate-100 focus:outline-none"
                  >
                    <option value="auto">
                      {isKo ? '카메라: 자동 연출' : 'Cam: Auto Cut'}
                    </option>
                    <option value="wide">
                      {isKo ? '카메라: 와이드' : 'Cam: Wide'}
                    </option>
                    <option value="anchor">
                      {isKo ? '카메라: 아나운서 클로즈업' : 'Cam: Anchor Close-up'}
                    </option>
                    <option value="wall">
                      {isKo ? '카메라: LED 월 포커스' : 'Cam: LED Wall'}
                    </option>
                  </select>

                  <select
                    aria-label={isKo ? 'AI 아나운서 목소리' : 'AI Anchor Voice'}
                    value={voiceName}
                    onChange={(e) => setVoiceName(e.target.value as AnchorVoiceId)}
                    className="h-8 rounded-lg border border-white/15 bg-slate-900 px-2 text-[11px] font-medium text-slate-100 focus:outline-none"
                  >
                    <option value="Kore">
                      {isKo ? '여성 아나운서 (Kore · 차분함)' : 'Female Anchor (Kore)'}
                    </option>
                    <option value="Charon">
                      {isKo ? '남성 앵커 (Charon)' : 'Voice: Charon'}
                    </option>
                    <option value="Fenrir">
                      {isKo ? '중저음 앵커 (Fenrir)' : 'Voice: Fenrir'}
                    </option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible Script Editor */}
      {showScriptEditor && (
        <div className="mx-5 mb-5 rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 sm:mx-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-bold text-neutral-800">
              {isKo
                ? 'AI 핵심 3줄 요약 영상 대본 편집 (5개 씬)'
                : 'Edit 5-Scene Broadcast Video Script'}
            </h3>
            <button
              type="button"
              onClick={() =>
                setScenes(buildDefaultScriptScenes(brief, activeCategory, lang))
              }
              className="text-xs font-medium text-[#1A73E8] hover:underline"
            >
              {isKo ? '실시간 AI 대본으로 초기화' : 'Reset to Live AI Brief'}
            </button>
          </div>
          <div className="space-y-2.5">
            {scenes.map((scene, idx) => (
              <div
                key={scene.id}
                className="flex flex-col gap-1.5 sm:flex-row sm:items-center"
              >
                <label
                  htmlFor={`script-scene-${scene.id}`}
                  className="w-20 shrink-0 text-xs font-bold text-neutral-600"
                >
                  {scene.label}
                </label>
                <input
                  id={`script-scene-${scene.id}`}
                  type="text"
                  value={scene.text}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setScenes((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, text: nextVal } : item
                      )
                    );
                  }}
                  maxLength={280}
                  className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 focus:border-[#1A73E8] focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recorded HD 3D Video Preview & Download Output */}
      {recordedVideoUrl && (
        <div className="mx-5 mb-5 rounded-xl border border-[#4285F4]/35 bg-[#E8F0FE]/35 p-4 sm:mx-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-neutral-900">
                {isKo
                  ? '한국형 3D AI 뉴스 영상 제작 완료'
                  : 'Korean 3D AI News Video Ready'}
              </h3>
              <p className="text-xs text-neutral-600">
                {isKo
                  ? '완성된 1280×720 HD 영상을 미리 재생하거나 바로 파일로 다운로드할 수 있습니다.'
                  : 'Preview or download your rendered 1280×720 HD video file.'}
              </p>
            </div>
            <a
              href={recordedVideoUrl}
              download={`hnewschart-korean-3d-brief-${new Date()
                .toISOString()
                .slice(0, 10)}.webm`}
              className="flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A73E8] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isKo ? '3D 영상 다운로드 (.webm)' : 'Download 3D Video (.webm)'}
              </span>
            </a>
          </div>
          <video
            src={recordedVideoUrl}
            controls
            playsInline
            className="aspect-video w-full max-w-2xl rounded-lg border border-neutral-200 bg-black"
          />
        </div>
      )}
    </section>
  );
}
