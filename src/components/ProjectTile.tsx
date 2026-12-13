import type { Project } from "@/types/database";

export function ProjectTile({ project }: { project: Project }) {
  return (
    <article className="project-tile">
      <div className="project-frame">
        {project.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="project-media" src={project.cover_url} alt={project.title} loading="lazy" />
        ) : (
          <div className="project-media project-media-empty" aria-hidden="true">
            {project.title.charAt(0).toUpperCase()}
          </div>
        )}
      </div>
      <h3>{project.title}</h3>
      {project.location ? <p className="muted">{project.location}</p> : null}
      {project.description ? <p className="project-description">{project.description}</p> : null}
    </article>
  );
}

export function EmptyProjects() {
  return <p className="empty">No projects posted yet. Finished jobs will show here.</p>;
}
