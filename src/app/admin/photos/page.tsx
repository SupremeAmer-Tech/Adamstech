import type { Metadata } from "next";
import { removeSiteImage, saveSiteImage } from "@/actions/home";
import { ActionForm } from "@/components/ActionForm";
import { ImageField } from "@/components/ImageField";
import { PHOTO_SLOTS } from "@/domain/home";
import { getSiteImages } from "@/lib/data";

export const metadata: Metadata = { title: "Site photos | Admin" };

export default async function AdminPhotosPage() {
  const images = await getSiteImages();

  return (
    <div className="stack-lg">
      <div>
        <h1 className="page-title">Site photos</h1>
        <p className="lede">
          Real photos of your work make the biggest difference. Use bright, sharp pictures of finished bathrooms, pipes
          and equipment. Until you upload one, the site shows a clean plumbing illustration in its place.
        </p>
      </div>

      <div className="photo-slot-grid">
        {PHOTO_SLOTS.map((slot) => {
          const current = images[slot.slot];
          return (
            <section key={slot.slot} className="card stack photo-slot">
              <div>
                <h2>{slot.label}</h2>
                <p className="muted">{slot.hint}</p>
              </div>
              {current ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={current.url} alt={current.alt ?? slot.label} className="image-preview" />
              ) : (
                <p className="empty">No photo yet.</p>
              )}
              <ActionForm action={saveSiteImage} submitLabel={current ? "Replace photo" : "Save photo"}>
                <input type="hidden" name="slot" value={slot.slot} />
                <ImageField name="url" label="New picture" />
                <label className="field">
                  <span>Short description (helps people using screen readers)</span>
                  <input name="alt" maxLength={160} defaultValue={current?.alt ?? ""} />
                </label>
              </ActionForm>
              {current ? (
                <ActionForm
                  action={removeSiteImage}
                  submitLabel="Remove photo"
                  submitClassName="btn btn-danger btn-small"
                  confirmText={`Remove the ${slot.label.toLowerCase()} photo?`}
                >
                  <input type="hidden" name="slot" value={slot.slot} />
                </ActionForm>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}
