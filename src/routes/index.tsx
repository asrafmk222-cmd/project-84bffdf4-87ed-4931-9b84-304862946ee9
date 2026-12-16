import { createFileRoute } from "@tanstack/react-router";

import { LessonWorkspace } from "@/components/lesson-workspace";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "سبورة — درسك شرحًا صوتيًا ومرئيًا" },
      {
        name: "description",
        content:
          "ارفع درسك بصيغة PDF أو صورة، وشاهده يتحول إلى شرح عربي متسلسل على السبورة مع صوت المعلم.",
      },
      { property: "og:title", content: "سبورة — درسك شرحًا صوتيًا ومرئيًا" },
      {
        property: "og:description",
        content: "شرح سبوري عربي متزامن مع الصوت، مبني على محتوى درسك.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <LessonWorkspace />;
}
