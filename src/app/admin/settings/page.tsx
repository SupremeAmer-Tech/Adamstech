import type { Metadata } from "next";
import { savePaymentSettings, saveSiteSettings } from "@/actions/content";
import { ActionForm } from "@/components/ActionForm";
import { getPaymentSettings, getSiteSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Settings | Admin" };

export default async function AdminSettingsPage() {
  const [site, bank] = await Promise.all([getSiteSettings(), getPaymentSettings()]);

  return (
    <div className="stack-lg page-narrow">
      <h1 className="page-title">Settings</h1>

      <div className="card stack">
        <h2>Company details</h2>
        <p className="muted">Shown on the About page and used for contact buttons.</p>
        <ActionForm action={saveSiteSettings} submitLabel="Save details">
          <label className="field">
            <span>About us</span>
            <textarea name="about" rows={5} maxLength={3000} defaultValue={site.about ?? ""} />
          </label>
          <label className="field">
            <span>Years of experience</span>
            <input name="years_experience" inputMode="numeric" defaultValue={site.years_experience ?? ""} />
          </label>
          <label className="field">
            <span>CAC registration number</span>
            <input name="cac_number" maxLength={40} defaultValue={site.cac_number ?? ""} />
          </label>
          <label className="field">
            <span>Office address</span>
            <input name="address" maxLength={300} defaultValue={site.address ?? ""} />
          </label>
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" maxLength={120} defaultValue={site.email ?? ""} />
          </label>
          <label className="field">
            <span>Phone (calls)</span>
            <input name="phone" type="tel" maxLength={30} defaultValue={site.phone ?? ""} placeholder="+234 ..." />
          </label>
          <label className="field">
            <span>WhatsApp number (with country code, digits only)</span>
            <input name="whatsapp" inputMode="numeric" maxLength={20} defaultValue={site.whatsapp ?? ""} placeholder="2348012345678" />
          </label>
          <label className="field">
            <span>Facebook page link (optional)</span>
            <input name="facebook_url" type="url" maxLength={200} defaultValue={site.facebook_url ?? ""} placeholder="https://facebook.com/..." />
          </label>
          <label className="field">
            <span>Instagram link (optional)</span>
            <input name="instagram_url" type="url" maxLength={200} defaultValue={site.instagram_url ?? ""} placeholder="https://instagram.com/..." />
          </label>
          <label className="field">
            <span>X (Twitter) link (optional)</span>
            <input name="x_url" type="url" maxLength={200} defaultValue={site.x_url ?? ""} placeholder="https://x.com/..." />
          </label>
          <label className="field">
            <span>TikTok link (optional)</span>
            <input name="tiktok_url" type="url" maxLength={200} defaultValue={site.tiktok_url ?? ""} placeholder="https://tiktok.com/@..." />
          </label>
        </ActionForm>
      </div>

      <div className="card stack">
        <h2>Bank details for transfers</h2>
        <p className="muted">Customers see these on their invoice. Check them carefully.</p>
        <ActionForm action={savePaymentSettings} submitLabel="Save bank details">
          <label className="field">
            <span>Bank</span>
            <input name="bank_name" maxLength={80} defaultValue={bank?.bank_name ?? ""} />
          </label>
          <label className="field">
            <span>Account name</span>
            <input name="account_name" maxLength={120} defaultValue={bank?.account_name ?? ""} />
          </label>
          <label className="field">
            <span>Account number</span>
            <input name="account_number" inputMode="numeric" maxLength={30} defaultValue={bank?.account_number ?? ""} />
          </label>
          <label className="field">
            <span>Instructions (optional)</span>
            <textarea name="instructions" rows={3} maxLength={500} defaultValue={bank?.instructions ?? ""} />
          </label>
        </ActionForm>
      </div>
    </div>
  );
}
