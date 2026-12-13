import { STATUS_LABELS, type JobStatus } from "@/domain/jobs";

export function StatusBadge({ status }: { status: JobStatus }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABELS[status]}</span>;
}
