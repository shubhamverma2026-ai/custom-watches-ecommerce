import { supabase } from '../lib/supabase';
import { dataUrlToBlob } from '../lib/dialCanvas';
import { validateImageFile } from '../lib/validators';

export type MediaFolder = 'products' | 'collections' | 'banners' | 'options' | 'branding';

/**
 * Uploads an image file to the public `media` Supabase Storage bucket.
 * Requires an authenticated admin session enforced by Storage RLS policies.
 */
export async function uploadMediaImage(
  file: File,
  folder: MediaFolder,
): Promise<{ url: string | null; error: string | null }> {
  const check = validateImageFile(file);
  if (!check.valid) {
    return { url: null, error: check.error || 'Invalid image file.' };
  }

  if (!supabase) {
    return { url: null, error: 'Supabase client is not configured.' };
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeBase = file.name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .slice(0, 40);
  const path = `${folder}/${Date.now()}-${safeBase || 'upload'}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('media')
    .upload(path, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: file.type,
    });

  if (uploadError) {
    return { url: null, error: uploadError.message };
  }

  const { data } = supabase.storage.from('media').getPublicUrl(path);
  return { url: data.publicUrl, error: null };
}

/**
 * Uploads a customer's cropped circular dial artwork to `media/customer-dials/<uid>/`.
 * Scoped by Storage RLS so authenticated users can only insert into their own folder.
 */
export async function uploadCustomerDialImage(
  dataUrl: string,
  userId: string,
): Promise<string> {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }

  const blob = await dataUrlToBlob(dataUrl);
  const path = `customer-dials/${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;

  const { error } = await supabase.storage
    .from('media')
    .upload(path, blob, {
      cacheControl: '31536000',
      upsert: false,
      contentType: 'image/jpeg',
    });

  if (error) {
    throw new Error(error.message);
  }

  const { data } = supabase.storage.from('media').getPublicUrl(path);
  return data.publicUrl;
}
