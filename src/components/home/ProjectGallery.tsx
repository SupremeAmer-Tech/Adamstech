"use client";

import { useMemo, useState } from "react";
import type { ProjectWithPhotos } from "@/types/database";
import { ProjectViewer } from "./ProjectViewer";

/** Every project as a gallery, with a filter by category. */
export function ProjectGallery({ projects }: { projects: ProjectWithPhotos[] }) {
  const [filter, setFilter] = useState<string>("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const found = new Set<string>();
    for (const project of projects) if (project.category) found.add(project.category);
    return Array.from(found).sort();
  }, [projects]);

  const shown = filter === "all" ? projects : projects.filter((p) => p.category === filter);

  return (
    <>
      {categories.length > 0 ? (
        <div className="filter-row" role="group" aria-label="Filter projects by category">
          {["all", ...categories].map((name) => (
            <button key={name} type="button" className="filter-chip" aria-pressed={filter === name} onClick={() => setFilter(name)}>
              {name === "all" ? "All projects" : name}
            </button>
          ))}
        </div>
      ) : null}
      {shown.length === 0 ? (
        <p className="empty">No projects in this category yet.</p>
      ) : (
        <ul className="gallery">
          {shown.map((item) => (
            <li key={item.id}>
              <button type="button" className="gallery-tile" onClick={() => setOpenId(item.id)} aria-label={`Open project: ${item.title}`}>
                <span className="gallery-photo">
                  {item.photos[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.photos[0]} alt="" loading="lazy" decoding="async" />
                  ) : (
                    <span className="showcase-empty" aria-hidden="true">
                      {item.title.charAt(0).toUpperCase()}
                    </span>
                  )}
                  {item.photos.length > 1 ? <span className="showcase-count">{item.photos.length} photos</span> : null}
                </span>
                <span className="gallery-caption">
                  {item.category ? <span className="chip">{item.category}</span> : null}
                  <strong>{item.title}</strong>
                  {item.location ? <span className="muted">{item.location}</span> : null}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <ProjectViewer project={projects.find((p) => p.id === openId) ?? null} onClose={() => setOpenId(null)} />
    </>
  );
}
