export class ApiError extends Error {
  constructor(message, status, retryAfter = 0) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

async function call(url, opts = {}) {
  let res;
  try {
    res = await fetch(url, opts);
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError('offline', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.detail || 'Request failed', res.status, Number(res.headers.get('Retry-After')) || 0);
  return data;
}

const store = {
  get: k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } },
  set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} }
};

export const passcode = { get: () => store.get('learno:passcode'), set: v => store.set('learno:passcode', v.trim()) };

export const fetchCategories = () => call('/api/categories?lang=en');

export const fetchQuestions = (params, signal) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''));
  return call('/api/questions?' + q, { signal });
};

export const generate = async (params, signal) => {
  const code = passcode.get();
  const data = await call('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(code ? { 'X-Studio-Passcode': code } : {}) },
    body: JSON.stringify(params),
    signal
  });
  return data.questions;
};

// Plain-language messages. They say what happened and what to do next.
export const describe = e => {
  if (!(e instanceof ApiError)) return 'Something went wrong on our side. Try again in a moment.';
  if (e.status === 0) return 'You are offline. Saved questions still work.';
  if (e.status === 429) return `The question source is busy. Wait ${e.retryAfter || 'a few'} seconds and try again.`;
  if (e.status === 401) return 'AI Studio is locked. Add the studio passcode in Settings.';
  return e.message;
};
