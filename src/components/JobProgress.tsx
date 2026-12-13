import { PROGRESS_STEPS, STATUS_LABELS, progressIndex, type JobStatus } from "@/domain/jobs";

/** The steps of a job, with the current one marked. A cancelled job shows a single line instead. */
export function JobProgress({ status }: { status: JobStatus }) {
  if (status === "cancelled") {
    return <p className="progress-cancelled">This request was cancelled.</p>;
  }
  const current = progressIndex(status);

  return (
    <ol className="progress" aria-label="Job progress">
      {PROGRESS_STEPS.map((step, index) => (
        <li
          key={step}
          data-state={index < current ? "past" : index === current ? "current" : "future"}
          aria-current={index === current ? "step" : undefined}
        >
          <span>{STATUS_LABELS[step]}</span>
        </li>
      ))}
    </ol>
  );
}
