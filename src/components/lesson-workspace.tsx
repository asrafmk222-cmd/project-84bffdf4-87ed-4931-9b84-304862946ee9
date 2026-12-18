import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import {
  LoaderCircle,
  Pause,
  Play,
  Volume2,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  analyzeLessonText,
  reexplainPoint,
} from "@/lib/lesson.functions";
import {
  getLessonProgress,
  lessonSchema,
  type Lesson,
} from "@/lib/lesson";
import { Whiteboard } from "./whiteboard";

type Playback = "idle" | "loading" | "playing" | "paused" | "ended";
type StartAt = (pointIndex: number, cueIndex: number) => Promise<void>;

const STORAGE_KEY = "smart-whiteboard-saved-lesson-v1";

interface SavedLesson {
  lesson: Lesson;
  pointIndex: number;
  cueIndex: number;
}

export function LessonWorkspace() {
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const requestVersionRef = useRef(0);
  const startAtRef = useRef<StartAt>(async () => {});
  const restoredRef = useRef(false);

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [lessonText, setLessonText] = useState("");
  const [pointIndex, setPointIndex] = useState(0);
  const [cueIndex, setCueIndex] = useState(0);
  const [cueProgress, setCueProgress] = useState(0);
  const [playback, setPlayback] = useState<Playback>("idle");
  const [playerError, setPlayerError] = useState("");
  const [pointComplete, setPointComplete] = useState(false);
  const [pendingStart, setPendingStart] = useState(false);
  const [wasRestored, setWasRestored] = useState(false);

  const analyze = useServerFn(analyzeLessonText);
  const reexplain = useServerFn(reexplainPoint);

  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return;

      const parsed = JSON.parse(saved) as SavedLesson;
      const validation = lessonSchema.safeParse(parsed.lesson);

      if (!validation.success) {
        localStorage.removeItem(STORAGE_KEY);
        return;
      }

      const restoredLesson = validation.data;
      const safePointIndex = Math.min(
        Math.max(0, parsed.pointIndex || 0),
        restoredLesson.points.length - 1,
      );

      const safeCueIndex = Math.min(
        Math.max(0, parsed.cueIndex || 0),
        restoredLesson.points[safePointIndex].cues.length - 1,
      );

      setLesson(restoredLesson);
      setPointIndex(safePointIndex);
      setCueIndex(safeCueIndex);
      setCueProgress(0);
      setPlayback("paused");
      setPointComplete(false);
      setWasRestored(true);
      setPlayerError("استعدنا درسك وموضع توقفك. اضغط استئناف القراءة لمتابعة الشرح.");
    } catch (error) {
      console.error("Could not restore saved lesson:", error);
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    if (!restoredRef.current || !lesson) return;

    try {
      const saved: SavedLesson = {
        lesson,
        pointIndex,
        cueIndex,
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch (error) {
      console.error("Could not save lesson:", error);
    }
  }, [lesson, pointIndex, cueIndex]);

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
      setPointComplete(false);
      setPendingStart(false);
      setWasRestored(false);
      setPlayerError("");

      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            lesson: result,
            pointIndex: 0,
            cueIndex: 0,
          }),
        );
      } catch (error) {
        console.error("Could not save new lesson:", error);
      }
    },
  });

  const reexplanation = useMutation({
    mutationFn: async (point: Lesson["points"][number]) => {
      const result = await reexplain({
        data: { point: JSON.stringify(point) },
      });

      if ("error" in result) {
        throw new Error(result.error);
      }

      return result;
    },
    onSuccess: (newPoint) => {
      requestVersionRef.current += 1;
      window.speechSynthesis.cancel();
      utteranceRef.current = null;

      setLesson((current) => {
        if (!current) return current;

        return {
          ...current,
          points: current.points.map((point, index) =>
            index === pointIndex ? newPoint : point
          ),
        };
      });

      setCueIndex(0);
      setCueProgress(0);
      setPlayback("idle");
      setPointComplete(false);
      setPlayerError("");
      setPendingStart(true);
    },
    onError: (error) => {
      setPlayerError(
        error instanceof Error
          ? error.message
          : "تعذّرت إعادة شرح النقطة. حاول مرة أخرى."
      );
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
      setPointComplete(false);
      setPlayerError("");
      setWasRestored(false);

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

        if (targetCue + 1 < lesson.points[targetPoint].cues.length) {
          void startAtRef.current(targetPoint, targetCue + 1);
        } else {
          setPlayback("ended");
          setPointComplete(true);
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
    if (!pendingStart || !lesson) return;

    setPendingStart(false);
    void startAtRef.current(pointIndex, 0);
  }, [pendingStart, lesson, pointIndex]);

  useEffect(() => {
    return () => {
      requestVersionRef.current += 1;
      window.speechSynthesis?.cancel();
    };
  }, []);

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

    if (playback === "paused" && utteranceRef.current && !wasRestored) {
      window.speechSynthesis.resume();
      setPlayback("playing");
      setPlayerError("");
      return;
    }

    void startAt(pointIndex, cueIndex);
  };

  const goToPreviousPoint = () => {
    if (!lesson || pointIndex <= 0) return;
    void startAt(pointIndex - 1, 0);
  };

  const goToNextPoint = () => {
    if (!lesson || pointIndex >= lesson.points.length - 1) return;
    void startAt(pointIndex + 1, 0);
  };

  const understandPoint = () => {
    if (!lesson) return;

    if (pointIndex + 1 >= lesson.points.length) {
      setPointComplete(false);
      setPlayerError("أحسنت! انتهى شرح الدرس كاملًا.");
      return;
    }

    void startAt(pointIndex + 1, 0);
  };

  const askForReexplanation = () => {
    if (!lesson || reexplanation.isPending) return;

    setPlayerError("");
    reexplanation.mutate(lesson.points[pointIndex]);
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

  const startNewLesson = () => {
    requestVersionRef.current += 1;
    window.speechSynthesis.cancel();
    setLesson(null);
    setPlayerError("");
    setPlayback("idle");
    setPointComplete(false);
    setPendingStart(false);
    setWasRestored(false);
    reexplanation.reset();

    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error("Could not clear saved lesson:", error);
    }
  };

  const playLabel =
    playback === "playing" || playback === "loading"
      ? "إيقاف"
      : wasRestored
        ? "استئناف القراءة"
        : playback === "paused"
          ? "استكمال"
          : playback === "ended"
            ? "إعادة تشغيل النقطة"
            : "تشغيل";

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

        <div className="flex items-center gap-2">
          <a
            href="/planner"
            className="inline-flex min-h-10 items-center justify-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            خطتي الدراسية
          </a>

          {lesson && !analysis.isPending ? (
            <button
              type="button"
              onClick={startNewLesson}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent"
            >
              درس آخر
            </button>
          ) : null}
        </div>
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
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={goToPreviousPoint}
                disabled={pointIndex === 0 || reexplanation.isPending}
                className="inline-flex min-h-11 items-center justify-center gap-1 rounded-full border border-input bg-card px-5 text-sm font-semibold text-foreground disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="size-4" />
                السابق
              </button>

              <button
                type="button"
                onClick={togglePlayback}
                disabled={reexplanation.isPending}
                className="inline-flex min-h-12 min-w-40 items-center justify-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-button disabled:cursor-not-allowed disabled:opacity-50"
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
                onClick={goToNextPoint}
                disabled={
                  pointIndex >= lesson.points.length - 1 ||
                  reexplanation.isPending
                }
                className="inline-flex min-h-11 items-center justify-center gap-1 rounded-full border border-input bg-card px-5 text-sm font-semibold text-foreground disabled:cursor-not-allowed disabled:opacity-40"
              >
                التالي
                <ChevronLeft className="size-4" />
              </button>
            </div>

            {pointComplete ? (
              <div className="mx-auto mt-5 max-w-xl rounded-2xl border border-board-border bg-card p-4 text-center">
                <h2 className="text-lg font-semibold text-foreground">
                  هل فهمت هذه النقطة؟
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  اختر ما يناسبك، وسنكمل التعلم بناءً على إجابتك.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={understandPoint}
                    className="inline-flex min-h-12 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
                  >
                    فهمت النقطة
                  </button>

                  <button
                    type="button"
                    onClick={askForReexplanation}
                    disabled={reexplanation.isPending}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-input bg-background px-4 text-sm font-semibold text-foreground disabled:opacity-50"
                  >
                    {reexplanation.isPending ? (
                      <>
                        <LoaderCircle className="size-4 animate-spin" />
                        نجهّز شرحًا جديدًا…
                      </>
                    ) : (
                      "لم أفهم، أعد الشرح"
                    )}
                  </button>
                </div>
              </div>
            ) : null}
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
