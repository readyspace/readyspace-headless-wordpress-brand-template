import 'server-only';
import { cache } from 'react';
import { loadProfile, loadPages, read, checkIdentity } from './profile.cjs';
export const local =
  process.env.NODE_ENV === 'development' &&
  process.env.BRAND_PREVIEW === '1' &&
  process.env.SITE_ENV === 'staging';
export const brand = cache(() => {
  const id = process.env.BRAND_ID;
  const p = loadProfile(id);
  if (!local) checkIdentity(id, p);
  return p;
});
export const drafts = cache(() => (local ? loadPages(process.env.BRAND_ID, brand()) : []));
export const asset = (file: string) => '/brand-assets/' + file;
export function assetBody(file: string) {
  const id = process.env.BRAND_ID;
  if (!Object.values(brand().assets).includes(file) && !drafts().some((page) => page.art === file))
    return null;
  return read(id, file);
}
