import { getApiBaseUrl } from './config';

const PUBLIC_BASE_URL = getApiBaseUrl('public');

async function postPublicJson(path, payload) {
  const response = await fetch(`${PUBLIC_BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload || {}),
  });

  const contentType = response.headers.get('content-type');
  const isJson = contentType && contentType.includes('application/json');
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const errorMessage =
      (isJson && data?.message) ||
      (isJson && data?.error) ||
      (typeof data === 'string' && data) ||
      `Request failed with status ${response.status}`;
    const error = new Error(errorMessage);
    error.statusCode = response.status;
    throw error;
  }

  return data;
}

export function submitPublicInquiryApi(payload) {
  return postPublicJson('/inquiries', payload);
}

export function bookCallApi(payload) {
  return postPublicJson('/book-call', {
    requestType: 'book_call',
    ...(payload || {}),
  });
}

export async function fetchPublicSystemStatus() {
  const response = await fetch(`${PUBLIC_BASE_URL}/status`, {
    method: 'GET',
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`Status check failed with ${response.status}`);
  }
  const payload = await response.json();
  return payload?.data || {};
}
