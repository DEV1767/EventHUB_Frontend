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
export async function queryStudentRagApi(eventId, query, threadId = null) {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeaders(),
  };

  const payload = {
    eventId: String(eventId),
    query: String(query).trim(),
  };
  if (threadId) {
    payload.threadId = String(threadId);
  }

  const response = await fetch(`${BASE_URL}/rag/chat`, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(payload),
  });

  return handleResponse(response);
}

/**
 * Stream student grounded vector RAG assistant response via Server-Sent Events (SSE)
 * Streams live from Hugging Face Python AI (and streams cached answers from Redis too).
 */
export async function queryStudentRagStreamApi(
  eventId,
  query,
  threadId = null,
  { onStatus, onDelta, onDone, signal } = {}
) {
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'text/event-stream',
    ...getAuthHeaders(),
  };

  const payload = {
    eventId: String(eventId),
    query: String(query).trim(),
  };
  if (threadId) {
    payload.threadId = String(threadId);
  }

  const response = await fetch(`${BASE_URL}/rag/chat/stream`, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json')
      ? await response.json().catch(() => ({}))
      : await response.text().catch(() => '');
    const err = new Error(
      (data && typeof data === 'object' && (data.message || data.error)) ||
      `RAG stream request failed with status ${response.status}`
    );
    err.statusCode = response.status;
    err.data = data;
    throw err;
  }

  const contentType = response.headers.get('content-type') || '';
  if (!response.body || !contentType.includes('text/event-stream')) {
    throw new Error('Server did not return an SSE stream');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let assembled = '';
  let donePayload = null;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split('\n\n');
    buffer = frames.pop() || '';

    for (const frame of frames) {
      const dataLine = frame
        .split('\n')
        .find((line) => line.startsWith('data:'));
      if (!dataLine) continue;

      let evt;
      try {
        evt = JSON.parse(dataLine.slice(5).trim());
      } catch {
        continue;
      }

      if (evt.type === 'status' && evt.text) {
        onStatus?.(evt.text);
      } else if (evt.type === 'delta' && evt.text) {
        assembled += evt.text;
        onDelta?.(evt.text, assembled);
      } else if (evt.type === 'done') {
        donePayload = evt;
        onDone?.(evt);
      } else if (evt.type === 'error') {
        const err = new Error(evt.message || 'AI stream error');
        err.statusCode = evt.statusCode || 500;
        err.data = evt;
        throw err;
      }
    }
  }

  return donePayload || { answer: assembled };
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
