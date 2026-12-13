"use client";

import { useState } from "react";
import type { ProjectWithPhotos } from "@/types/database";
import { longDate, ProjectViewer } from "./ProjectViewer";

/**
 * The newest projects, one under the other, each in a framed photo.
 * A click opens a viewer on this same page with all the photos and the details.
 */
export function ProjectShowcase({ projects }: { projects: ProjectWithPhotos[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = (id: string) => setOpenId(id);

  return (
    <>
      <ol className="showcase" data-reveal="group">
        {projects.map((item) => (
          <li key={item.id} className="showcase-item">
            <button type="button" className="showcase-frame" onClick={() => open(item.id)} aria-label={`Open project: ${item.title}`}>
              {item.photos[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.photos[0]} alt="" loading="lazy" decoding="async" />
              ) : (
                <span className="showcase-empty" aria-hidden="true">
                  {item.title.charAt(0).toUpperCase()}
                </span>
              )}
              {item.photos.length > 1 ? <span className="showcase-count">{item.photos.length} photos</span> : null}
            </button>
            <div className="showcase-body">
              {item.category ? <p className="chip">{item.category}</p> : null}
              <h3>{item.title}</h3>
              <p className="muted">
                {[item.location, item.completed_on ? longDate(item.completed_on) : ""].filter(Boolean).join(" · ")}
              </p>
              {item.description ? <p className="showcase-text">{item.description}</p> : null}
              <button type="button" className="btn btn-quiet" onClick={() => open(item.id)}>
                View project
              </button>
            </div>
          </li>
        ))}
      </ol>

      <ProjectViewer project={projects.find((p) => p.id === openId) ?? null} onClose={() => setOpenId(null)} />
    </>
  );
}
