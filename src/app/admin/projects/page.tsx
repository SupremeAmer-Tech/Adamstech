import type { Metadata } from "next";
import { deleteProject } from "@/actions/content";
import { ActionForm } from "@/components/ActionForm";
import { ProjectForm } from "@/components/ProjectForm";
import { getProjects } from "@/lib/data";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Projects | Admin" };

export default async function AdminProjectsPage() {
  const projects = await getProjects();

  return (
    <div className="stack-lg">
      <h1 className="page-title">Projects</h1>
      <div className="card stack">
        <h2>Post a project</h2>
        <p className="muted">The three newest projects show on the Home page, and visitors can open each one to see all its photos. All of them show on the Projects page.</p>
        <ProjectForm />
      </div>

      <div className="stack">
        <h2>Posted projects</h2>
        {projects.length === 0 ? (
          <p className="empty">Nothing posted yet.</p>
        ) : (
          <ul className="card link-list">
            {projects.map((project) => (
              <li key={project.id}>
                <div className="row-link">
                  <span>
                    <strong>{project.title}</strong>
                    <br />
                    <span className="muted">
                      {project.category ? `${project.category} · ` : ""}
                      {project.location ? `${project.location} · ` : ""}
                      {formatDate(project.created_at)}
                    </span>
                  </span>
                  <ActionForm
                    action={deleteProject}
                    submitLabel="Remove"
                    submitClassName="btn btn-danger btn-small"
                    className="inline-form"
                    confirmText={`Remove "${project.title}"?`}
                  >
                    <input type="hidden" name="id" value={project.id} />
                  </ActionForm>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
