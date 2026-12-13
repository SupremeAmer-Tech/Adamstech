// Job statuses and who may move a job between them.
// The same rules live in the database (can_transition in supabase/002_operations.sql).

export const JOB_STATUSES = ["received", "assigned", "on_the_way", "working", "done", "cancelled"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];
export type JobActor = "client" | "staff" | "admin";

export const STATUS_LABELS: Record<JobStatus, string> = {
  received: "Received",
  assigned: "Plumber assigned",
  on_the_way: "On the way",
  working: "Work in progress",
  done: "Done",
  cancelled: "Cancelled",
};

/** Statuses during which the assigned staff member's location may be shared. */
export const TRACKABLE_STATUSES: readonly JobStatus[] = ["assigned", "on_the_way", "working"];

/** The steps shown in the progress bar, in order. */
export const PROGRESS_STEPS: readonly JobStatus[] = ["received", "assigned", "on_the_way", "working", "done"];

export function isJobStatus(value: unknown): value is JobStatus {
  return typeof value === "string" && (JOB_STATUSES as readonly string[]).includes(value);
}

export function isOpen(status: JobStatus): boolean {
  return status !== "done" && status !== "cancelled";
}

export function isTrackable(status: JobStatus): boolean {
  return TRACKABLE_STATUSES.includes(status);
}

const STAFF_STEPS: ReadonlyArray<readonly [JobStatus, JobStatus]> = [
  ["assigned", "on_the_way"],
  ["on_the_way", "working"],
  ["working", "done"],
];

const ADMIN_STEPS: ReadonlyArray<readonly [JobStatus, JobStatus]> = [
  ["assigned", "on_the_way"],
  ["assigned", "working"],
  ["assigned", "done"],
  ["on_the_way", "working"],
  ["on_the_way", "done"],
  ["working", "done"],
];

function hasStep(steps: ReadonlyArray<readonly [JobStatus, JobStatus]>, from: JobStatus, to: JobStatus): boolean {
  return steps.some(([a, b]) => a === from && b === to);
}

export function canTransition(actor: JobActor, from: JobStatus, to: JobStatus): boolean {
  switch (actor) {
    case "staff":
      return hasStep(STAFF_STEPS, from, to);
    case "admin":
      return (to === "cancelled" && isOpen(from)) || hasStep(ADMIN_STEPS, from, to);
    case "client":
      return to === "cancelled" && (from === "received" || from === "assigned");
    default:
      return false;
  }
}

/** The one forward step a staff member can take next, or null when there is none. */
export function nextStaffStatus(from: JobStatus): JobStatus | null {
  const step = STAFF_STEPS.find(([a]) => a === from);
  return step ? step[1] : null;
}

/** Position in the progress bar: 0 to 4, or -1 for a cancelled job. */
export function progressIndex(status: JobStatus): number {
  return PROGRESS_STEPS.indexOf(status);
}
