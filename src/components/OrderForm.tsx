"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { createJob } from "@/actions/orders";
import {
  CATEGORIES,
  CATEGORY_HINTS,
  CATEGORY_LABELS,
  SERVICES,
  type Category,
  type OrderErrors,
} from "@/domain/orders";
import { uploadJobPhotos } from "@/lib/storage-client";
import { LocationPicker, type PickedPlace } from "./LocationPicker";

const MAX_PHOTOS = 6;
const MAX_BYTES = 20 * 1024 * 1024;

interface Props {
  userId: string;
  /** The company phone number for emergencies, digits and "+" only. May be empty. */
  phone: string;
  initialCategory: Category | null;
}

interface Pin {
  lat: number;
  lng: number;
  country: string | null;
}

/** The order form: what is wrong, where, and optional photos. Everything is checked again on the server. */
export function OrderForm({ userId, phone, initialCategory }: Props) {
  const router = useRouter();
  const [category, setCategory] = useState<Category | null>(initialCategory);
  const [service, setService] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [pin, setPin] = useState<Pin | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
  const [errors, setErrors] = useState<OrderErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();

  function chooseCategory(next: Category) {
    setCategory(next);
    setService("");
  }

  function handlePick(place: PickedPlace) {
    setPin({ lat: place.lat, lng: place.lng, country: place.country });
    // Fill the address from the pin, but never overwrite something the customer already typed.
    setAddress((current) => (current.trim() === "" && place.suggestedAddress ? place.suggestedAddress : current));
  }

  function handlePhotos(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const chosen = Array.from<File>(input.files ?? []);
    input.value = "";
    const usable = chosen.filter((file) => file.type.startsWith("image/") && file.size <= MAX_BYTES);
    if (usable.length < chosen.length) setMessage("Some files were skipped. Use photos under 20 MB.");
    setPhotos((current) => [...current, ...usable].slice(0, MAX_PHOTOS));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setMessage(null);
    setBusy(true);

    const result = await createJob({
      category,
      service,
      description,
      address,
      landmark,
      lat: pin?.lat,
      lng: pin?.lng,
      country: pin?.country ?? "",
    });

    if (!result.ok) {
      setBusy(false);
      setErrors(result.errors ?? {});
      setMessage(result.message);
      return;
    }

    let photoProblem = false;
    if (photos.length > 0) {
      const outcome = await uploadJobPhotos(result.id, userId, "request", photos);
      photoProblem = outcome.failed > 0;
    }
    startTransition(() => {
      router.push(`/orders/${result.id}?placed=1${photoProblem ? "&photos=failed" : ""}`);
    });
  }

  const services = category ? SERVICES[category] : [];

  return (
    <form className="order-form stack-lg" onSubmit={handleSubmit} noValidate>
      <fieldset className="card stack">
        <legend className="order-step">1. What do you need?</legend>
        <div className="category-grid">
          {CATEGORIES.map((value) => (
            <label key={value} className={`category-card${category === value ? " is-selected" : ""}`}>
              <input
                type="radio"
                name="category"
                value={value}
                checked={category === value}
                onChange={() => chooseCategory(value)}
              />
              <strong>{CATEGORY_LABELS[value]}</strong>
              <span>{CATEGORY_HINTS[value]}</span>
            </label>
          ))}
        </div>
        {errors.category ? (
          <p role="alert" className="form-error">
            {errors.category}
          </p>
        ) : null}
        {category === "emergency" ? (
          <div className="notice notice-warn" role="note">
            <p>
              <strong>Is anyone in danger, or is water near electrics?</strong> Switch off the power and the main water
              valve if it is safe to do so.
              {phone ? (
                <>
                  {" "}
                  For the fastest help, <a href={`tel:${phone}`}>call us now on {phone}</a> as well as sending this
                  request.
                </>
              ) : null}
            </p>
          </div>
        ) : null}
      </fieldset>

      <fieldset className="card stack">
        <legend className="order-step">2. Tell us about it</legend>
        <label className="field">
          <span>Service</span>
          <select
            name="service"
            value={service}
            onChange={(event) => setService(event.target.value)}
            disabled={!category}
            aria-invalid={errors.service ? true : undefined}
          >
            <option value="">{category ? "Choose a service" : "Choose what you need first"}</option>
            {services.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          {errors.service ? <small className="form-error">{errors.service}</small> : null}
        </label>
        <label className="field">
          <span>What is happening?</span>
          <textarea
            name="description"
            rows={5}
            maxLength={2000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="For example: water is leaking under the kitchen sink and the floor is wet."
            aria-invalid={errors.description ? true : undefined}
          />
          {errors.description ? <small className="form-error">{errors.description}</small> : null}
        </label>
      </fieldset>

      <fieldset className="card stack">
        <legend className="order-step">3. Where is the job?</legend>
        <p className="muted">
          Your browser will ask permission if you tap &quot;Use my current location&quot;. Our plumber is sent to the pin
          you place, so please check it is right.
        </p>
        <LocationPicker value={pin} onPick={handlePick} error={errors.location} />
        <label className="field">
          <span>Address</span>
          <input
            name="address"
            value={address}
            maxLength={300}
            onChange={(event) => setAddress(event.target.value)}
            autoComplete="street-address"
            aria-invalid={errors.address ? true : undefined}
          />
          {errors.address ? <small className="form-error">{errors.address}</small> : null}
        </label>
        <label className="field">
          <span>Landmark (optional)</span>
          <input
            name="landmark"
            value={landmark}
            maxLength={200}
            onChange={(event) => setLandmark(event.target.value)}
            placeholder="Near the market, yellow gate, and so on"
          />
          {errors.landmark ? <small className="form-error">{errors.landmark}</small> : null}
        </label>
      </fieldset>

      <fieldset className="card stack">
        <legend className="order-step">4. Photos (optional)</legend>
        <p className="muted">Photos help us bring the right parts. Up to {MAX_PHOTOS}.</p>
        <label className="btn btn-quiet photo-pick">
          Add photos
          <input
            type="file"
            accept="image/*"
            multiple
            className="visually-hidden"
            onChange={handlePhotos}
            disabled={photos.length >= MAX_PHOTOS}
          />
        </label>
        {photos.length > 0 ? (
          <ul className="file-list">
            {photos.map((file, index) => (
              <li key={`${file.name}-${index}`}>
                <span>{file.name}</span>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => setPhotos((current) => current.filter((_, i) => i !== index))}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </fieldset>

      {message ? (
        <p role="alert" className="form-error">
          {message}
        </p>
      ) : null}
      <div>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? (photos.length > 0 ? "Sending and uploading photos..." : "Sending...") : "Send my request"}
        </button>
      </div>
    </form>
  );
}
