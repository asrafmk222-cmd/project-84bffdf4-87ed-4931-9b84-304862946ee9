import { useServerFn } from "@tanstack/react-start";
import { ClientOnly } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  FileImage,
  FileText,
  LoaderCircle,
  Pause,
  Play,
  Upload,
  Volume2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";

import { analyzeLessonFile, synthesizeNarration } from "@/lib/lesson.functions";
import { getLessonProgress, getNextPosition, getWritingProgress, type Lesson } from "@/lib/lesson";
import { Whiteboard } from "./whiteboard";

type Playback = "idle" | "loading" | "playing" | "paused" | "ended";
type AudioAsset = { url: string };
type StartAt = (pointIndex: number, cueIndex: number) => Promise<void>;

const acceptedTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

function audioFromBase64(audio: string, contentType: string): AudioAsset {
  const binary = atob(audio);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return { url: URL.createObjectURL(new Blob([bytes], { type: contentType })) };
}

export function LessonWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const requestVersionRef = useRef(0);
  const audioCacheRef = useRef(new Map<string, Promise<AudioAsset>>());
  const startAtRef = useRef<StartAt>(async () => {});

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [fileName, setFileName] = useState("");
  const [pointIndex, setPointIndex] = useState(0);
  const [cueIndex, setCueIndex] = useState(0);
  const [cueProgress, setCueProgress] = useState(0);
  const [playback, setPlayback] = useState<Playback>("idle");
  const [playerError, setPlayerError] = useState("");
  const [dragging, setDragging] = useState(false);

  const analyze = useServerFn(analyzeLessonFile);
  const synthesize = useServerFn(synthesizeNarration);

  const analysis = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      const result = await analyze({ data: form });
      if ("error" in result) throw new Error(result.error);
      return result;
    },
    onSuccess: (result) => {
      requestVersionRef.current += 1;
      audioRef.current?.pause();
      setLesson(result);
      setPointIndex(0);
      setCueIndex(0);
      setCueProgress(0);
      setPlayback("idle");
      setPlayerError("");
    },
  });

  const ensureAudio = useCallback(
    (targetLesson: Lesson, targetPoint: number, targetCue: number) => {
      const cue = targetLesson.points[targetPoint]?.cues[targetCue];
      if (!cue) return Promise.reject(new Error("Missing narration"));
      const key = `${targetLesson.title}:${targetPoint}:${targetCue}`;
      const cached = audioCacheRef.current.get(key);
      if (cached) return cached;

      const request = synthesize({ data: { text: cue.narration } })
        .then((result) => {
          if ("error" in result) throw new Error(result.error);
          return audioFromBase64(result.audio, result.contentType);
        })
        .catch((error: unknown) => {
          audioCacheRef.current.delete(key);
          throw error;
        });
      audioCacheRef.current.set(key, request);
      return request;
    },
    [synthesize],
  );

  const animateAudio = useCallback((audio: HTMLAudioElement) => {
    if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    const tick = () => {
      if (audioRef.current !== audio || audio.paused) return;
      setCueProgress(getWritingProgress(audio.currentTime, audio.duration));
      animationRef.current = requestAnimationFrame(tick);
    };
    animationRef.current = requestAnimationFrame(tick);
  }, []);

  const startAt = useCallback<StartAt>(
    async (targetPoint, targetCue) => {
      if (!lesson) return;
      const version = ++requestVersionRef.current;
      audioRef.current?.pause();
      audioRef.current = null;
      if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
      setPointIndex(targetPoint);
      setCueIndex(targetCue);
      setCueProgress(0);
      setPlayback("loading");
      setPlayerError("");

      try {
        const asset = await ensureAudio(lesson, targetPoint, targetCue);
        if (version !== requestVersionRef.current) return;
        const audio = new Audio(asset.url);
        audio.preload = "auto";
        audioRef.current = audio;

        audio.onended = () => {
          if (version !== requestVersionRef.current) return;
          setCueProgress(1);
          const next = getNextPosition(lesson, { pointIndex: targetPoint, cueIndex: targetCue });
          if (next) {
            void startAtRef.current(next.pointIndex, next.cueIndex);
          } else {
            setPlayback("ended");
          }
        };
        audio.onerror = () => {
          if (version !== requestVersionRef.current) return;
          setPlayback("paused");
          setPlayerError("تعذّر تشغيل الصوت. اضغط استكمال للمحاولة مرة أخرى.");
        };

        await audio.play();
        if (version !== requestVersionRef.current) {
          audio.pause();
          return;
        }
        setPlayback("playing");
        animateAudio(audio);

        const next = getNextPosition(lesson, { pointIndex: targetPoint, cueIndex: targetCue });
        if (next) void ensureAudio(lesson, next.pointIndex, next.cueIndex).catch(() => {});
      } catch (error) {
        if (version !== requestVersionRef.current) return;
        setPlayback("paused");
        setPlayerError(
          error instanceof Error && error.message.startsWith("توقف الذكاء الاصطناعي")
            ? error.message
            : "تعذّر تجهيز الصوت الآن. اضغط استكمال لإعادة المحاولة.",
        );
      }
    },
    [animateAudio, ensureAudio, lesson],
  );

  useEffect(() => {
    startAtRef.current = startAt;
  }, [startAt]);

  useEffect(() => {
    const cache = audioCacheRef.current;
    return () => {
      requestVersionRef.current += 1;
      audioRef.current?.pause();
      if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
      for (const request of cache.values()) {
        void request.then((asset) => URL.revokeObjectURL(asset.url)).catch(() => {});
      }
      cache.clear();
    };
  }, [lesson]);

  const togglePlayback = () => {
    if (!lesson) return;
    if (playback === "playing") {
      audioRef.current?.pause();
      if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
      setPlayback("paused");
      return;
    }
    if (playback === "loading") {
      requestVersionRef.current += 1;
      setPlayback("paused");
      return;
    }
    if (playback === "paused" && audioRef.current && !audioRef.current.ended) {
      const audio = audioRef.current;
      void audio
        .play()
        .then(() => {
          setPlayback("playing");
          setPlayerError("");
          animateAudio(audio);
        })
        .catch(() => setPlayerError("اضغط استكمال مرة أخرى لتشغيل الصوت."));
      return;
    }
    if (playback === "ended") {
      void startAt(0, 0);
      return;
    }
    void startAt(pointIndex, cueIndex);
  };

  const goToPoint = (nextPoint: number) => {
    if (!lesson || !lesson.points[nextPoint]) return;
    const shouldContinue = playback === "playing" || playback === "loading";
    requestVersionRef.current += 1;
    audioRef.current?.pause();
    audioRef.current = null;
    if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    setPointIndex(nextPoint);
    setCueIndex(0);
    setCueProgress(0);
    setPlayerError("");
    if (shouldContinue) {
      void startAt(nextPoint, 0);
    } else {
      setPlayback("idle");
    }
  };

  const processFile = (file: File | undefined) => {
    if (!file) return;
    if (!acceptedTypes.includes(file.type)) {
      setPlayerError("اختر ملف PDF أو صورة بصيغة JPG أو PNG أو WebP.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setPlayerError("حجم الملف يجب أن يكون أقل من 15 ميجابايت.");
      return;
    }
    setPlayerError("");
    setFileName(file.name);
    analysis.mutate(file);
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    processFile(event.target.files?.[0]);
    event.target.value = "";
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (!analysis.isPending) processFile(event.dataTransfer.files[0]);
  };

  const playLabel =
    playback === "playing" || playback === "loading"
      ? "إيقاف"
      : playback === "paused"
        ? "استكمال"
        : playback === "ended"
          ? "تشغيل من البداية"
          : "تشغيل";
  const currentPoint = lesson?.points[pointIndex];
  const lessonProgress = lesson ? getLessonProgress(lesson, { pointIndex, cueIndex }) : 0;

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="mx-auto flex w-full max-w-[1500px] items-center justify-between gap-4 px-4 py-4 sm:px-7 sm:py-5">
        <div className="flex items-baseline gap-3">
          <span className="font-sans text-2xl font-bold tracking-tight text-foreground">سبورة</span>
          <span className="hidden text-xs text-muted-foreground sm:inline">
            درسك، مشروحًا بصوت وصورة
          </span>
        </div>
        {lesson && !analysis.isPending ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Upload className="size-4" aria-hidden="true" />
            درس آخر
          </button>
        ) : null}
      </header>

      <main className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col px-3 pb-4 sm:px-6 sm:pb-6">
        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!lesson) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`relative flex min-h-[58svh] flex-1 items-center justify-center overflow-hidden rounded-2xl border bg-board shadow-board transition-colors sm:min-h-[64svh] ${dragging ? "border-primary" : "border-board-border"}`}
        >
          <div className="absolute inset-x-0 top-0 z-10 h-1 bg-board-track" aria-hidden="true">
            <div
              className="h-full bg-primary transition-[width] duration-500"
              style={{ width: `${lessonProgress * 100}%` }}
            />
          </div>

          {lesson && !analysis.isPending ? (
            <div className="h-full min-h-[58svh] w-full p-2 sm:min-h-[64svh] sm:p-5">
              <Whiteboard
                lesson={lesson}
                pointIndex={pointIndex}
                cueIndex={cueIndex}
                cueProgress={cueProgress}
              />
            </div>
          ) : (
            <div className="flex max-w-md flex-col items-center px-6 py-16 text-center">
              {analysis.isPending ? (
                <>
                  <div className="mb-6 flex size-16 items-center justify-center rounded-full bg-secondary">
                    <LoaderCircle className="size-7 animate-spin text-primary" aria-hidden="true" />
                  </div>
                  <h1 className="text-xl font-semibold text-foreground">
                    نحوّل الدرس إلى شرح سبوري
                  </h1>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">
                    نقرأ المحتوى ونرتّب أفكاره ونكتب الشرح الصوتي. قد يستغرق ذلك لحظات.
                  </p>
                  <p className="mt-5 max-w-full truncate text-xs text-muted-foreground">
                    {fileName}
                  </p>
                </>
              ) : (
                <>
                  <div className="mb-6 flex -space-x-3 space-x-reverse">
                    <span className="flex size-14 rotate-3 items-center justify-center rounded-xl border border-board-border bg-card text-primary shadow-xs">
                      <FileText className="size-6" aria-hidden="true" />
                    </span>
                    <span className="flex size-14 -rotate-3 items-center justify-center rounded-xl border border-board-border bg-card text-marker shadow-xs">
                      <FileImage className="size-6" aria-hidden="true" />
                    </span>
                  </div>
                  <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    ما الدرس الذي تريد فهمه؟
                  </h1>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">
                    ارفع PDF أو صورة، وسأشرحه لك على السبورة كتابةً وصوتًا.
                  </p>
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-button transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
                  >
                    <Upload className="size-4" aria-hidden="true" />
                    رفع الدرس
                  </button>
                  <p className="mt-4 text-xs text-muted-foreground">
                    PDF، JPG، PNG أو WebP · حتى 15 ميجابايت
                  </p>
                </>
              )}
            </div>
          )}

          {playback === "loading" && lesson ? (
            <div
              className="absolute bottom-4 right-4 flex items-center gap-2 rounded-full border border-board-border bg-card px-4 py-2 text-xs text-muted-foreground shadow-xs"
              role="status"
            >
              <Volume2 className="size-4 animate-pulse text-primary" aria-hidden="true" />
              نجهّز صوت المعلم…
            </div>
          ) : null}
        </div>

        <ClientOnly>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={onFileChange}
            aria-label="ملف الدرس"
          />
        </ClientOnly>

        {lesson && !analysis.isPending ? (
          <div className="pt-4">
            <div
              className="mb-3 flex items-center justify-between gap-3 text-xs text-muted-foreground"
              aria-live="polite"
            >
              <span className="min-w-0 truncate">{currentPoint?.title}</span>
              <span className="shrink-0">
                النقطة {pointIndex + 1} من {lesson.points.length}
              </span>
            </div>
            <div className="grid grid-cols-[1fr_1.35fr_1fr] items-center gap-2 sm:mx-auto sm:flex sm:justify-center sm:gap-3">
              <button
                type="button"
                onClick={() => goToPoint(pointIndex - 1)}
                disabled={pointIndex === 0}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-35 sm:px-5"
              >
                <ArrowRight className="size-4" aria-hidden="true" />
                السابق
              </button>
              <button
                type="button"
                onClick={togglePlayback}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-button transition-colors hover:bg-primary-strong sm:min-w-36 sm:px-7"
              >
                {playback === "playing" || playback === "loading" ? (
                  <Pause className="size-4 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="size-4 fill-current" aria-hidden="true" />
                )}
                {playLabel}
              </button>
              <button
                type="button"
                onClick={() => goToPoint(pointIndex + 1)}
                disabled={pointIndex >= lesson.points.length - 1}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-35 sm:px-5"
              >
                التالي
                <ArrowLeft className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}

        {(playerError || analysis.isError) && !analysis.isPending ? (
          <p
            className="mx-auto mt-3 max-w-xl text-center text-sm leading-6 text-destructive"
            role="alert"
          >
            {playerError ||
              analysis.error?.message ||
              "تعذّر تحليل الدرس. جرّب ملفًا أوضح أو أعد المحاولة."}
          </p>
        ) : null}
      </main>
    </div>
  );
}
