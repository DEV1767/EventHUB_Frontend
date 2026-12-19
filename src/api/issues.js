import { getApiBaseUrl } from './config';
import { getAuthHeaders } from './auth';

const PUBLIC_BASE_URL = getApiBaseUrl('public');

export async function submitIssueReportApi(formData) {
  const headers = { ...getAuthHeaders() };
  delete headers['Content-Type'];

  const response = await fetch(`${PUBLIC_BASE_URL}/issues`, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: formData,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data?.message || `Failed to submit issue (${response.status})`);
    err.statusCode = response.status;
    throw err;
  }
  return data;
}

export async function sendAutoErrorReportApi(payload) {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeaders(),
  };

  const response = await fetch(`${PUBLIC_BASE_URL}/issues/auto`, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(payload || {}),
  });

  if (!response.ok) {
    return null;
  }
  return response.json().catch(() => null);
}
