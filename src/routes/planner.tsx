import { createFileRoute } from "@tanstack/react-router";
import { StudyPlanner } from "@/components/study-planner";

export const Route = createFileRoute("/planner")({
  component: PlannerPage,
});

function PlannerPage() {
  return <StudyPlanner />;
}
