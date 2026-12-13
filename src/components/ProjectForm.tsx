"use client";

import { useState } from "react";
import { saveProject } from "@/actions/content";
import { PROJECT_CATEGORIES } from "@/domain/home";
import { ActionForm } from "./ActionForm";
import { ImageField } from "./ImageField";
import { MultiImageField } from "./MultiImageField";

/** The "Post a project" form. The pictures are cleared after each successful post. */
export function ProjectForm() {
  const [round, setRound] = useState(0);
  return (
    <ActionForm action={saveProject} submitLabel="Post project" resetOnSuccess onSuccess={() => setRound((n) => n + 1)}>
      <label className="field">
        <span>Title</span>
        <input name="title" maxLength={120} required />
      </label>
      <div className="field-row">
        <label className="field">
          <span>Category</span>
          <select name="category" defaultValue="">
            <option value="">No category</option>
            {PROJECT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Date completed (optional)</span>
          <input name="completed_on" type="date" />
        </label>
      </div>
      <label className="field">
        <span>Location (optional)</span>
        <input name="location" maxLength={120} placeholder="Gwarinpa, Abuja" />
      </label>
      <label className="field">
        <span>Description (optional)</span>
        <textarea name="description" rows={4} maxLength={2000} />
      </label>
      <ImageField key={`cover-${round}`} name="cover_url" label="Main photo" />
      <MultiImageField key={`more-${round}`} name="photo_url" label="More photos (optional)" />
    </ActionForm>
  );
}
