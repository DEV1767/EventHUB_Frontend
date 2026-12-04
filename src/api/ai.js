/**
 * EventHub AI Services API Client (PRD 8.5)
 * Connects to /api/v1/ai/agent/query and /api/v1/ai/rag/chat
 */

import { getAuthHeaders } from './auth';
import { getApiBaseUrl } from './config';

const BASE_URL = getApiBaseUrl('ai');

async function handleResponse(response) {
  const contentType = response.headers.get('content-type');
  const isJson = contentType && contentType.includes('application/json');
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const errorMessage =
      (isJson && data?.message) ||
      (isJson && data?.error) ||
      (typeof data === 'string' && data) ||
      `AI request failed with status ${response.status}`;
    const error = new Error(errorMessage);
    error.statusCode = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

/**
 * Execute deterministic tool-calling query via Operations Agent (Faculty & Coordinator)
 * PRD FR-10, UC-02, Section 8.5
 */
export async function queryOperationsAgentApi(eventId, query, threadId = null) {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeaders(),
  };

  const response = await fetch(`${BASE_URL}/agent/query`, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify({
      eventId: String(eventId),
      query: String(query).trim(),
      threadId: threadId || `session_${eventId}_${Date.now()}`,
    }),
  });

  return handleResponse(response);
}

/**
 * Query student grounded vector RAG assistant
 * PRD FR-03, Section 8.5
 */
export async function queryStudentRagApi(eventId, query) {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeaders(),
  };

  const response = await fetch(`${BASE_URL}/rag/chat`, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify({
      eventId: String(eventId),
      query: String(query).trim(),
    }),
  });

  return handleResponse(response);
}

/**
 * Upload PDF rulebook/brochure to Vector Store for an event
 * Grounded RAG Document Ingestion (PRD 3.2, FR-03)
 */
export async function uploadEventDocumentPdfApi(eventId, file, title = '') {
  const authHeaders = getAuthHeaders();
  // Delete Content-Type so browser sets boundary multipart automatically
  delete authHeaders['Content-Type'];

  const formData = new FormData();
  formData.append('file', file);
  formData.append('eventId', String(eventId));
  if (title) {
    formData.append('title', title);
  }

  const response = await fetch(`${BASE_URL}/documents/upload-pdf`, {
    method: 'POST',
    headers: authHeaders,
    credentials: 'include',
    body: formData,
  });

  return handleResponse(response);
}

/**
 * Broadcast & sync live event-day flash notice directly to Vector RAG
 * Real-time event day updates for RAG retrieval
 */
export async function syncEventNoticeApi(eventId, text, title = '', priority = 'info') {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeaders(),
  };

  const response = await fetch(`${BASE_URL}/documents/sync-notice`, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify({
      eventId: String(eventId),
      text: String(text).trim(),
      title: title || 'Live Event Update',
      priority,
    }),
  });

  return handleResponse(response);
}

/**
 * Fetch knowledge base status, indexed documents, and live notices for an event
 */
export async function fetchEventKnowledgeBaseApi(eventId) {
  const headers = {
    ...getAuthHeaders(),
  };

  const response = await fetch(`${BASE_URL}/documents/knowledge/${eventId}`, {
    method: 'GET',
    headers,
    credentials: 'include',
  });

  return handleResponse(response);
}

/**
 * Fetch public live notices and AI chat status for an event (student/public safe)
 */
export async function fetchPublicEventNoticesApi(eventId) {
  const response = await fetch(`${BASE_URL}/documents/notices/${eventId}`, {
    method: 'GET',
    credentials: 'include',
  });

  return handleResponse(response);
}

/**
 * Toggle AI Chatbot Assistant for an event
 */
export async function toggleEventAiChatApi(eventId) {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeaders(),
  };

  const response = await fetch(`${BASE_URL}/settings/toggle-chat`, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify({ eventId: String(eventId) }),
  });

  return handleResponse(response);
}
