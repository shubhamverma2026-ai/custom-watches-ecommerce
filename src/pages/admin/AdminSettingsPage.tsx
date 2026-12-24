import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { Button } from '../../components/ui/Button';
import { useAdminData } from '../../context/AdminDataContext';
import { useToast } from '../../context/ToastContext';
import { updateSiteSettingsDb } from '../../services/adminService';
import type { SiteSettings, SocialLinkItem } from '../../types';

export function AdminSettingsPage() {
  const { siteSettings, refreshAdminData } = useAdminData();
  const { showToast } = useToast();

  const [draft, setDraft] = useState<SiteSettings>(siteSettings);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setDraft(siteSettings);
  }, [siteSettings]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      await updateSiteSettingsDb(draft);
      await refreshAdminData();
      showToast('Site & footer settings saved to Supabase.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save settings.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const addFooterLink = () => {
    setDraft((prev) => ({
      ...prev,
      footer_links: [...prev.footer_links, { label: 'New Link', href: '/shop' }],
    }));
  };

  const addSocialLink = () => {
    setDraft((prev) => ({
      ...prev,
      social_links: [
        ...prev.social_links,
        { platform: 'instagram', label: 'Instagram', url: 'https://instagram.com' },
      ],
    }));
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-brand-ink">
            Footer &amp; Website Settings
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Update brand identity, custom logo, contact info, social links, footer menus, and SEO metadata.
          </p>
        </div>

        <Button type="submit" variant="primary" isLoading={isSaving}>
          <Save className="h-4 w-4" />
          Save Settings
        </Button>
      </div>

      <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-5 shadow-xs">
        <h2 className="font-editorial text-xl font-semibold text-brand-ink">
          Brand Identity &amp; Currency
        </h2>

        <ImageUploader
          label="Website Logo (Optional — uses burgundy crown wordmark if empty)"
          folder="branding"
          value={draft.logo_url || ''}
          onChange={(url) => setDraft((d) => ({ ...d, logo_url: url || null }))}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Brand Name
            </label>
            <input
              type="text"
              value={draft.brand_name}
              onChange={(e) => setDraft((d) => ({ ...d, brand_name: e.target.value }))}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Currency Symbol
            </label>
            <input
              type="text"
              value={draft.currency_symbol}
              onChange={(e) =>
                setDraft((d) => ({ ...d, currency_symbol: e.target.value }))
              }
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Brand Tagline (shown in Footer)
            </label>
            <input
              type="text"
              value={draft.tagline}
              onChange={(e) => setDraft((d) => ({ ...d, tagline: e.target.value }))}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4 shadow-xs">
        <h2 className="font-editorial text-xl font-semibold text-brand-ink">
          Contact Details
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Support Email
            </label>
            <input
              type="email"
              value={draft.contact_email}
              onChange={(e) =>
                setDraft((d) => ({ ...d, contact_email: e.target.value }))
              }
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Support Phone
            </label>
            <input
              type="text"
              value={draft.contact_phone}
              onChange={(e) =>
                setDraft((d) => ({ ...d, contact_phone: e.target.value }))
              }
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Atelier / Store Address
            </label>
            <input
              type="text"
              value={draft.contact_address}
              onChange={(e) =>
                setDraft((d) => ({ ...d, contact_address: e.target.value }))
              }
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-5 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="font-editorial text-xl font-semibold text-brand-ink">
            Footer Links
          </h2>
          <Button type="button" variant="secondary" size="sm" onClick={addFooterLink}>
            <Plus className="h-3.5 w-3.5" />
            Add Link
          </Button>
        </div>

        <div className="space-y-2.5">
          {draft.footer_links.map((item, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <input
                type="text"
                value={item.label}
                onChange={(e) => {
                  const copy = [...draft.footer_links];
                  copy[idx] = { ...copy[idx], label: e.target.value };
                  setDraft((d) => ({ ...d, footer_links: copy }));
                }}
                placeholder="Label"
                className="sm:col-span-5 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm"
              />
              <input
                type="text"
                value={item.href}
                onChange={(e) => {
                  const copy = [...draft.footer_links];
                  copy[idx] = { ...copy[idx], href: e.target.value };
                  setDraft((d) => ({ ...d, footer_links: copy }));
                }}
                placeholder="/shop"
                className="sm:col-span-6 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-mono"
              />
              <button
                type="button"
                aria-label="Remove footer link"
                onClick={() =>
                  setDraft((d) => ({
                    ...d,
                    footer_links: d.footer_links.filter((_, i) => i !== idx),
                  }))
                }
                className="sm:col-span-1 justify-self-end p-2 text-rose-600 hover:bg-rose-50 rounded"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-neutral-100 flex items-center justify-between">
          <h3 className="font-editorial text-lg font-semibold text-brand-ink">
            Social Media Links
          </h3>
          <Button type="button" variant="secondary" size="sm" onClick={addSocialLink}>
            <Plus className="h-3.5 w-3.5" />
            Add Social
          </Button>
        </div>

        <div className="space-y-2.5">
          {draft.social_links.map((item, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <select
                value={item.platform}
                onChange={(e) => {
                  const copy = [...draft.social_links];
                  copy[idx] = {
                    ...copy[idx],
                    platform: e.target.value as SocialLinkItem['platform'],
                  };
                  setDraft((d) => ({ ...d, social_links: copy }));
                }}
                className="sm:col-span-3 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm"
              >
                <option value="instagram">Instagram</option>
                <option value="facebook">Facebook</option>
                <option value="youtube">YouTube</option>
                <option value="twitter">Twitter</option>
                <option value="whatsapp">WhatsApp</option>
              </select>
              <input
                type="url"
                value={item.url}
                onChange={(e) => {
                  const copy = [...draft.social_links];
                  copy[idx] = { ...copy[idx], url: e.target.value };
                  setDraft((d) => ({ ...d, social_links: copy }));
                }}
                className="sm:col-span-8 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm"
              />
              <button
                type="button"
                aria-label="Remove social link"
                onClick={() =>
                  setDraft((d) => ({
                    ...d,
                    social_links: d.social_links.filter((_, i) => i !== idx),
                  }))
                }
                className="sm:col-span-1 justify-self-end p-2 text-rose-600 hover:bg-rose-50 rounded"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4 shadow-xs">
        <h2 className="font-editorial text-xl font-semibold text-brand-ink">
          SEO &amp; Copyright
        </h2>

        <div>
          <label className="block text-xs font-semibold text-neutral-700 mb-1">
            SEO Browser Title
          </label>
          <input
            type="text"
            value={draft.seo_title}
            onChange={(e) => setDraft((d) => ({ ...d, seo_title: e.target.value }))}
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-700 mb-1">
            SEO Meta Description
          </label>
          <textarea
            rows={2}
            value={draft.seo_description}
            onChange={(e) =>
              setDraft((d) => ({ ...d, seo_description: e.target.value }))
            }
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-700 mb-1">
            Copyright Line
          </label>
          <input
            type="text"
            value={draft.copyright_text}
            onChange={(e) =>
              setDraft((d) => ({ ...d, copyright_text: e.target.value }))
            }
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
          />
        </div>
      </section>
    </form>
  );
}
