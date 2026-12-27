const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';

function normalizeApiUrl(url) {
  if (!url) return '';
  const trimmed = url.replace(/\/+$/, '');
  return isHttps && trimmed.startsWith('http://')
    ? `https://${trimmed.slice(7)}`
    : trimmed;
}

function normalizeWsUrl(url) {
  if (!url) {
    return `${isHttps ? 'wss:' : 'ws:'}//${window.location.host}/ws`;
  }
  return isHttps && url.startsWith('ws://')
    ? `wss://${url.slice(5)}`
    : url;
}

export const API_URL = normalizeApiUrl(import.meta.env.VITE_API_URL);
export const WS_URL = normalizeWsUrl(import.meta.env.VITE_WS_URL);
