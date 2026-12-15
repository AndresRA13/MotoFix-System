export const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api$/i, '');
const TOKEN_KEY = 'motofix_auth_token';

export function resolveAssetUrl(assetPath) {
  if (!assetPath) return '';
  if (/^(https?:|data:|blob:)/i.test(assetPath)) {
    return assetPath;
  }
  const normalized = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${BACKEND_ORIGIN}${normalized}`;
}

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export async function apiRequest(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      // ignore non-JSON body
    }
  }

  if (!response.ok) {
    const message = data?.error || `Error del servidor (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    if (response.status === 401 && path !== '/auth/login' && path !== '/auth/register') {
      setAuthToken(null);
      window.dispatchEvent(new Event('motofix:unauthorized'));
    }
    throw error;
  }

  return data;
}
