import type { Category } from "@/domain/orders";
import type { LineItem } from "@/domain/money";
import type { JobStatus } from "@/domain/jobs";
import type { Sender } from "@/domain/chat";

export type Role = "client" | "staff" | "admin";
export type ViewerRole = Role | "guest";
export type Availability = "available" | "busy" | "off_duty";

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  email: string | null;
  phone: string | null;
  role: Role;
  availability: Availability;
}

export interface Project {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  cover_url: string | null;
  category: string | null;
  completed_on: string | null;
  created_at: string;
}

export interface ProjectPhoto {
  id: string;
  project_id: string;
  url: string;
  sort_order: number;
}

/** A project with all of its photos, cover first. */
export interface ProjectWithPhotos extends Project {
  photos: string[];
}

export type ReviewStatus = "pending" | "approved" | "rejected";

export interface Review {
  id: string;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
  status?: ReviewStatus;
}

export interface SiteImage {
  slot: string;
  url: string;
  alt: string | null;
}

export interface ServiceRate {
  id: string;
  title: string;
  description: string | null;
  price_from: number;
  price_to: number | null;
  unit: string | null;
  sort_order: number;
  active: boolean;
}

export interface ReviewStats {
  total: number;
  average: number;
}

export interface TeamMember {
  id: string;
  name: string;
  job_title: string;
  bio: string | null;
  photo_url: string | null;
  sort_order: number;
}

export interface Job {
  id: string;
  code: string;
  client_id: string;
  category: Category;
  service: string;
  description: string;
  address: string;
  landmark: string | null;
  lat: number;
  lng: number;
  country: string | null;
  status: JobStatus;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
  assigned_at: string | null;
  completed_at: string | null;
}

export type PhotoKind = "request" | "before" | "after";

export interface JobPhoto {
  id: string;
  job_id: string;
  path: string;
  kind: PhotoKind;
  uploaded_by: string;
  created_at: string;
}

export interface JobEvent {
  id: string;
  job_id: string;
  actor_id: string | null;
  from_status: JobStatus | null;
  to_status: JobStatus;
  note: string | null;
  created_at: string;
}

export interface StaffLocation {
  job_id: string;
  staff_id: string;
  lat: number;
  lng: number;
  updated_at: string;
}

export interface Message {
  id: string;
  client_id: string;
  sender: Sender;
  sender_id: string | null;
  body: string;
  needs_admin: boolean;
  created_at: string;
}

export interface MessageThread {
  client_id: string;
  full_name: string | null;
  email: string | null;
  last_at: string;
  last_body: string;
  last_sender: Sender;
  needs_reply: boolean;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  body: string | null;
  href: string | null;
  read_at: string | null;
  created_at: string;
}

export type QuoteStatus = "sent" | "accepted" | "declined" | "superseded";

export interface Quote {
  id: string;
  job_id: string;
  currency: string;
  items: LineItem[];
  total_minor: number;
  note: string | null;
  status: QuoteStatus;
  created_by: string | null;
  created_at: string;
  responded_at: string | null;
}

export type InvoiceStatus = "unpaid" | "pending_confirmation" | "paid" | "void";

export interface Invoice {
  id: string;
  number: string;
  job_id: string;
  quote_id: string | null;
  currency: string;
  items: LineItem[];
  total_minor: number;
  status: InvoiceStatus;
  created_at: string;
  paid_at: string | null;
}

export type PaymentStatus = "pending" | "confirmed" | "rejected";

export interface Payment {
  id: string;
  invoice_id: string;
  client_id: string;
  method: "bank_transfer" | "online";
  amount_minor: number;
  currency: string;
  status: PaymentStatus;
  reference: string | null;
  proof_path: string | null;
  note: string | null;
  created_at: string;
  confirmed_at: string | null;
  confirmed_by: string | null;
}

export interface SiteSettings {
  about: string | null;
  years_experience: number | null;
  cac_number: string | null;
  address: string | null;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  x_url: string | null;
  tiktok_url: string | null;
}

export interface PaymentSettings {
  bank_name: string | null;
  account_name: string | null;
  account_number: string | null;
  instructions: string | null;
}

export interface KnowledgeRow {
  id: string;
  title: string;
  content: string;
  created_at: string;
}
