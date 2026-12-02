import { fetchCategories } from './api.js';
import { getMeta, setMeta } from './store.js';

export async function categories() {
  const cached = await getMeta('categories');
  if (cached && Date.now() - cached.at < 864e5) return cached.list;
  try {
    const res = await fetchCategories();
    const list = (res.data || []).filter(c => c.slug && c.name);
    await setMeta('categories', { at: Date.now(), list });
    return list;
  } catch (e) {
    if (cached) return cached.list;
    throw e;
  }
}
