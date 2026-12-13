import type { PhotoKind } from "@/types/database";

export interface PhotoItem {
  id: string;
  url: string;
  kind: PhotoKind;
}

const KIND_LABELS: Record<PhotoKind, string> = {
  request: "Customer photo",
  before: "Before",
  after: "After",
};

/** Thumbnails that open the full photo. `url` is a signed link made on the server. */
export function PhotoGrid({ photos }: { photos: readonly PhotoItem[] }) {
  if (photos.length === 0) return null;
  return (
    <ul className="photo-grid">
      {photos.map((photo) => (
        <li key={photo.id}>
          <a href={photo.url} target="_blank" rel="noopener noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.url} alt={KIND_LABELS[photo.kind]} loading="lazy" />
          </a>
          <span>{KIND_LABELS[photo.kind]}</span>
        </li>
      ))}
    </ul>
  );
}
