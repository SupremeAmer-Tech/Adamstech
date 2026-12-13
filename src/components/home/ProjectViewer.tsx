"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ProjectWithPhotos } from "@/types/database";

export function longDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-NG", { month: "long", year: "numeric" });
}

/** A viewer that opens on top of the page: big photos, thumbnails, and the project details. */
export function ProjectViewer({ project, onClose }: { project: ProjectWithPhotos | null; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [photo, setPhoto] = useState(0);
  const count = project?.photos.length ?? 0;
  const projectId = project?.id ?? null;

  useEffect(() => {
    setPhoto(0);
  }, [projectId]);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (project && !element.open) element.showModal();
    if (!project && element.open) element.close();
  }, [project]);

  const step = useCallback(
    (by: number) => {
      if (count > 1) setPhoto((value) => (value + by + count) % count);
    },
    [count],
  );

  useEffect(() => {
    if (!project) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [project, step]);

  return (
      <dialog
        ref={dialog}
        className="viewer"
        aria-label={project ? project.title : "Project"}
        onClose={() => onClose()}
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        {project ? (
          <div className="viewer-body">
            <button type="button" className="viewer-close" aria-label="Close" onClick={() => onClose()}>
              &times;
            </button>
            <div className="viewer-stage">
              {project.photos[photo] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={project.photos[photo]} alt={`${project.title}, photo ${photo + 1} of ${count}`} />
              ) : (
                <span className="showcase-empty" aria-hidden="true">
                  {project.title.charAt(0).toUpperCase()}
                </span>
              )}
              {count > 1 ? (
                <>
                  <button type="button" className="viewer-arrow viewer-prev" aria-label="Previous photo" onClick={() => step(-1)}>
                    &larr;
                  </button>
                  <button type="button" className="viewer-arrow viewer-next" aria-label="Next photo" onClick={() => step(1)}>
                    &rarr;
                  </button>
                </>
              ) : null}
            </div>
            {count > 1 ? (
              <ul className="viewer-thumbs">
                {project.photos.map((url, i) => (
                  <li key={url}>
                    <button type="button" aria-label={`Photo ${i + 1}`} aria-current={i === photo} onClick={() => setPhoto(i)}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="" loading="lazy" decoding="async" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="viewer-info">
              {project.category ? <p className="chip">{project.category}</p> : null}
              <h3>{project.title}</h3>
              <dl className="viewer-facts">
                {project.location ? (
                  <div>
                    <dt>Location</dt>
                    <dd>{project.location}</dd>
                  </div>
                ) : null}
                {project.completed_on ? (
                  <div>
                    <dt>Completed</dt>
                    <dd>{longDate(project.completed_on)}</dd>
                  </div>
                ) : null}
              </dl>
              {project.description ? <p>{project.description}</p> : null}
            </div>
          </div>
        ) : null}
      </dialog>
  );
}
