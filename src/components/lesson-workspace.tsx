
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  LoaderCircle,
  Pause,
  Play,
  Volume2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { analyzeLessonText } from "@/lib/lesson.functions";
import {
  getLessonProgress,
  getNextPosition,
  type Lesson,
} from "@/lib/lesson";
import { Whiteboard } from "./whiteboard";

type Playback = "idle" | "loading" | "playing" | "paused" | "ended";
type StartAt = (pointIndex: number, cueIndex: number) => Promise<void>;

export function LessonWorkspace() {
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const requestVersionRef = useRef(0);
  const startAtRef = useRef<StartAt>(async () => {});

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [lessonText, setLessonText] = useState("");
  const [pointIndex, setPointIndex] = useState(0);
  const [cueIndex, setCueIndex] = useState(0);
  const [cueProgress, setCueProgress] = useState(0);
  const [playback, setPlayback] = useState<Playback>("idle");
  const [playerError, setPlayerError] = useState("");

  const analyze = useServerFn(analyzeLessonText);

  const analysis = useMutation({
    mutationFn: async (text: string) => {
      const result = await analyze({ data: { text } });
      if ("error" in result) throw new Error(result.error);
      return result;
    },
    onSuccess: (result) => {
      requestVersionRef.current += 1;
      window.speechSynthesis.cancel();

      setLesson(result);
      setPointIndex(0);
      setCueIndex(0);
      setCueProgress(0);
      setPlayback("idle");
      setPlayerError("");
    },
  });

  const startAt = useCallback<StartAt>(
    async (targetPoint, targetCue) => {
      if (!lesson) return;

      const cue = lesson.points[targetPoint]?.cues[targetCue];
      if (!cue) return;

      const version = ++requestVersionRef.current;

      window.speechSynthesis.cancel();
      utteranceRef.current = null;

      setPointIndex(targetPoint);
      setCueIndex(targetCue);
      setCueProgress(0);
      setPlayback("loading");
      setPlayerError("");

      if (!("speechSynthesis" in window)) {
        setPlayback("paused");
        setPlayerError("متصفحك لا يدعم القراءة الصوتية.");
        return;
      }

      const utterance = new SpeechSynthesisUtterance(cue.narration);

      utterance.lang = "ar";
      utterance.rate = 0.92;
      utterance.pitch = 1;

      const voices = window.speechSynthesis.getVoices();
      const arabicVoice = voices.find((voice) =>
        voice.lang.toLowerCase().startsWith("ar")
      );

      if (arabicVoice) {
        utterance.voice = arabicVoice;
      }

      utteranceRef.current = utterance;

      utterance.onstart = () => {
        if (version === requestVersionRef.current) {
          setPlayback("playing");
        }
      };

      utterance.onboundary = (event) => {
        if (
          version === requestVersionRef.current &&
          cue.narration.length > 0
        ) {
          setCueProgress(
            Math.min(0.98, event.charIndex / cue.narration.length)
          );
        }
      };

      utterance.onend = () => {
        if (version !== requestVersionRef.current) return;

        setCueProgress(1);

        const next = getNextPosition(lesson, {
          pointIndex: targetPoint,
          cueIndex: targetCue,
        });

        if (next) {
          void startAtRef.current(next.pointIndex, next.cueIndex);
        } else {
          setPlayback("ended");
        }
      };

      utterance.onerror = (event) => {
        if (
          version !== requestVersionRef.current ||
          event.error === "canceled"
        ) {
          return;
        }

        setPlayback("paused");
        setPlayerError(
          "تعذّر تشغيل الصوت. تأكد من توفر صوت عربي على جهازك."
        );
      };

      window.speechSynthesis.speak(utterance);
    },
    [lesson]
  );

  useEffect(() => {
    startAtRef.current = startAt;
  }, [startAt]);

  useEffect(() => {
    return () => {
      requestVersionRef.current += 1;
      window.speechSynthesis?.cancel();
    };
  }, [lesson]);

  const togglePlayback = () => {
    if (!lesson) return;

    if (playback === "playing") {
      window.speechSynthesis.pause();
      setPlayback("paused");
      return;
    }

    if (playback === "loading") {
      requestVersionRef.current += 1;
      window.speechSynthesis.cancel();
      setPlayback("paused");
      return;
    }

    if (playback === "paused" && utteranceRef.current) {
      window.speechSynthesis.resume();
      setPlayback("playing");
      setPlayerError("");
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

    const shouldContinue =
      playback === "playing" || playback === "loading";

    requestVersionRef.current += 1;
    window.speechSynthesis.cancel();
    utteranceRef.current = null;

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

  const submitLesson = () => {
    const text = lessonText.trim();

    if (text.length < 40) {
      setPlayerError("ألصق نص الدرس أولًا، ويجب ألا يقل عن 40 حرفًا.");
      return;
    }

    if (text.length > 30000) {
      setPlayerError("النص طويل جدًا. قسّم الدرس إلى أجزاء أصغر.");
      return;
    }

    setPlayerError("");
    analysis.mutate(text);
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

  const lessonProgress = lesson
    ? getLessonProgress(lesson, { pointIndex, cueIndex })
    : 0;

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="mx-auto flex w-full max-w-[1500px] items-center justify-between gap-4 px-4 py-4 sm:px-7 sm:py-5">
        <div className="flex items-baseline gap-3">
          <span className="font-sans text-2xl font-bold tracking-tight text-foreground">
            سبورة
          </span>
          <span className="hidden text-xs text-muted-foreground sm:inline">
            درسك، مشروحًا بصوت وصورة
          </span>
        </div>

        {lesson && !analysis.isPending ? (
          <button
            type="button"
            onClick={() => {
              window.speechSynthesis.cancel();
              setLesson(null);
              setPlayerError("");
              setPlayback("idle");
            }}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            درس آخر
          </button>
        ) : null}
      </header>

      <main className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col px-3 pb-4 sm:px-6 sm:pb-6">
        <div
          className={`relative w-full rounded-2xl border border-board-border bg-board shadow-board ${
            lesson && !analysis.isPending
              ? "overflow-visible"
              : "flex min-h-[58svh] flex-1 items-center justify-center overflow-hidden sm:min-h-[64svh]"
          }`}
        >
          <div className="absolute inset-x-0 top-0 z-10 h-1 bg-board-track">
            <div
              className="h-full bg-primary transition-[width] duration-500"
              style={{ width: `${lessonProgress * 100}%` }}
            />
          </div>

          {lesson && !analysis.isPending ? (
            <div className="w-full p-3 sm:p-6">
              <Whiteboard
                lesson={lesson}
                pointIndex={pointIndex}
                cueIndex={cueIndex}
                cueProgress={cueProgress}
              />
            </div>
          ) : analysis.isPending ? (
            <div className="flex max-w-md flex-col items-center px-6 py-16 text-center">
              <div className="mb-6 flex size-16 items-center justify-center rounded-full bg-secondary">
                <LoaderCircle className="size-7 animate-spin text-primary" />
              </div>
              <h1 className="text-xl font-semibold text-foreground">
                نحوّل الدرس إلى شرح سبوري
              </h1>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">
                نرتّب أفكار الدرس ونجهّز الشرح. قد يستغرق ذلك لحظات.
              </p>
            </div>
          ) : (
            <div className="flex w-full max-w-2xl flex-col items-center px-5 py-12 text-center">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                ما الدرس الذي تريد فهمه؟
              </h1>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">
                الصق نص الدرس هنا، وسأحوّله إلى شرح منظم على السبورة.
              </p>

              <textarea
                value={lessonText}
                onChange={(event) => setLessonText(event.target.value)}
                placeholder="الصق نص الدرس هنا..."
                rows={9}
                maxLength={30000}
                className="mt-6 min-h-52 w-full resize-y rounded-xl border border-input bg-card p-4 text-right text-sm leading-7 text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                dir="auto"
                disabled={analysis.isPending}
              />

              <div className="mt-2 flex w-full items-center justify-between text-xs text-muted-foreground">
                <span>الحد الأقصى 30,000 حرف</span>
                <span>{lessonText.length} / 30,000</span>
              </div>

              <button
                type="button"
                onClick={submitLesson}
                disabled={analysis.isPending || lessonText.trim().length < 40}
                className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-button transition-colors hover:bg-primary-strong disabled:cursor-not-allowed disabled:opacity-50"
              >
                تحويل إلى شرح سبوري
              </button>
            </div>
          )}

          {playback === "loading" && lesson ? (
            <div className="absolute bottom-4 right-4 flex items-center gap-2 rounded-full border border-board-border bg-card px-4 py-2 text-xs text-muted-foreground shadow-xs">
              <Volume2 className="size-4 animate-pulse text-primary" />
              نجهّز صوت المعلم…
            </div>
          ) : null}
        </div>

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
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-input bg-card px-3 text-sm font-medium text-foreground disabled:cursor-not-allowed disabled:opacity-35 sm:px-5"
              >
                <ArrowRight className="size-4" />
                السابق
              </button>

              <button
                type="button"
                onClick={togglePlayback}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-button sm:min-w-36 sm:px-7"
              >
                {playback === "playing" || playback === "loading" ? (
                  <Pause className="size-4 fill-current" />
                ) : (
                  <Play className="size-4 fill-current" />
                )}
                {playLabel}
              </button>

              <button
                type="button"
                onClick={() => goToPoint(pointIndex + 1)}
                disabled={pointIndex >= lesson.points.length - 1}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-input bg-card px-3 text-sm font-medium text-foreground disabled:cursor-not-allowed disabled:opacity-35 sm:px-5"
              >
                التالي
                <ArrowLeft className="size-4" />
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
              "تعذّر تحليل الدرس. حاول مجددًا."}
          </p>
        ) : null}
      </main>
    </div>
  );
}
