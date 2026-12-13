import type { Metadata } from "next";
import { ProjectGallery } from "@/components/home/ProjectGallery";
import { EmptyProjects } from "@/components/ProjectTile";
import { getProjectsWithPhotos } from "@/lib/data";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const projects = await getProjectsWithPhotos();

  return (
    <section className="section">
      <div className="shell">
        <h1 className="page-title">Our projects</h1>
        <p className="lede">Every job we have posted, newest first. Open a project to see all its photos.</p>
        {projects.length === 0 ? <EmptyProjects /> : <ProjectGallery projects={projects} />}
      </div>
    </section>
  );
}
