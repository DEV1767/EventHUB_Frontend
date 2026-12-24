/**
 * EventHub Events API Service
 * Connects directly to Express Backend API (/api/v1/events)
 */

import { getAuthHeaders } from './auth';
import { getApiBaseUrl } from './config';

const BASE_URL = getApiBaseUrl('events');

const EVENTS_BUST_WINDOW_MS = 2 * 60 * 1000;
let eventsStaleVersion = 0;
let eventsStaleUntil = 0;
const inFlightEventsRequests = new Map();

export function markEventsStale() {
  eventsStaleVersion = Date.now();
  eventsStaleUntil = eventsStaleVersion + EVENTS_BUST_WINDOW_MS;
}

function getActiveEventsVersion() {
  return eventsStaleVersion > 0 && Date.now() < eventsStaleUntil ? eventsStaleVersion : 0;
}

async function handleResponse(response) {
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
    error.data = data;
    throw error;
  }

  return data;
}

/**
 * Fetch all events with optional filters (pagination, status, category, search)
 */
export async function fetchAllEvents(params = {}) {
  const query = new URLSearchParams();
  if (params.page) query.set('page', params.page);
  if (params.limit) query.set('limit', params.limit);
  if (params.status) query.set('status', params.status);
  if (params.category) query.set('category', params.category);
  if (params.search) query.set('search', params.search);
  if (params.collegename) query.set('collegename', params.collegename);
  const activeVersion = params.fresh ? Date.now() : getActiveEventsVersion();
  if (activeVersion) query.set('_v', String(activeVersion));

  const qs = query.toString() ? `?${query.toString()}` : '';
  const dedupKey = `${BASE_URL}${qs}`;
  if (!params.fresh && inFlightEventsRequests.has(dedupKey)) {
    return inFlightEventsRequests.get(dedupKey);
  }

  const reqPromise = fetch(dedupKey, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
  })
    .then(handleResponse)
    .finally(() => {
      inFlightEventsRequests.delete(dedupKey);
    });

  if (!params.fresh) {
    inFlightEventsRequests.set(dedupKey, reqPromise);
  }
  return reqPromise;
}

/**
 * Fetch single event details by ID
 */
export async function fetchEventById(eventId) {
  const activeVersion = getActiveEventsVersion();
  const qs = activeVersion ? `?_v=${activeVersion}` : '';
  const response = await fetch(`${BASE_URL}/${eventId}${qs}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
  });
  return handleResponse(response);
}

/**
 * Create a new event (Faculty/Admin only)
 */
export async function createEventApi(eventData) {
  const isFormData = eventData instanceof FormData;
  const headers = { ...getAuthHeaders() };
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(BASE_URL, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: isFormData ? eventData : JSON.stringify(eventData),
  });
  const data = await handleResponse(response);
  markEventsStale();
  return data;
}

/**
 * Update existing event by ID (Faculty/Admin only)
 */
export async function updateEventApi(eventId, eventData) {
  const isFormData = eventData instanceof FormData;
  const headers = { ...getAuthHeaders() };
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${BASE_URL}/${eventId}`, {
    method: 'PUT',
    headers,
    credentials: 'include',
    body: isFormData ? eventData : JSON.stringify(eventData),
  });
  const data = await handleResponse(response);
  markEventsStale();
  return data;
}

/**
 * Export full event data (summary, teams, expenses) before deletion
 */
export async function exportEventDataApi(eventId) {
  const response = await fetch(`${BASE_URL}/${eventId}/export`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
  });
  return handleResponse(response);
}

/**
 * Delete event by ID (Faculty/Admin only)
 */
export async function deleteEventApi(eventId) {
  const response = await fetch(`${BASE_URL}/${eventId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
  });
  const data = await handleResponse(response);
  markEventsStale();
  return data;
}

/**
 * Fetch all coordinators assigned to an event
 */
export async function fetchEventCoordinatorsApi(eventId) {
  const response = await fetch(`${BASE_URL}/${eventId}/coordinators`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
  });
  return handleResponse(response);
}

/**
 * Invite / Assign a student coordinator to an event (Faculty only)
 */
export async function inviteCoordinatorApi(
  eventId,
  studentEmail,
  roleTrack = 'Event Coordinator',
  canReviewSubmissions = false
) {
  const response = await fetch(`${BASE_URL}/${eventId}/coordinators`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify({ studentEmail, roleTrack, canReviewSubmissions }),
  });
  return handleResponse(response);
}

/**
 * Grant or revoke PPT review & shortlist email permission for a coordinator (Faculty only)
 */
export async function updateCoordinatorPermissionsApi(eventId, coordinatorId, canReviewSubmissions) {
  const response = await fetch(`${BASE_URL}/${eventId}/coordinators/${coordinatorId}/permissions`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify({ canReviewSubmissions: Boolean(canReviewSubmissions) }),
  });
  return handleResponse(response);
}

/**
 * Revoke / Remove a coordinator delegation from an event (Faculty only)
 */
export async function removeCoordinatorApi(eventId, coordinatorId) {
  const response = await fetch(`${BASE_URL}/${eventId}/coordinators/${coordinatorId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
  });
  return handleResponse(response);
}

/**
 * Fetch all mentors assigned to monitor an event
 */
export async function fetchEventMentorsApi(eventId) {
  const response = await fetch(`${BASE_URL}/${eventId}/mentors`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
  });
  return handleResponse(response);
}

/**
 * Assign a mentor to monitor an event (Faculty or Event Coordinator)
 */
export async function assignMentorApi(eventId, mentorData) {
  const response = await fetch(`${BASE_URL}/${eventId}/mentors`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify(mentorData),
  });
  return handleResponse(response);
}

/**
 * Remove a mentor from an event (Faculty or Event Coordinator)
 */
export async function removeMentorApi(eventId, mentorId) {
  const response = await fetch(`${BASE_URL}/${eventId}/mentors/${mentorId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
  });
  return handleResponse(response);
}

/**
 * Pre-warm confirmed event teams into Redis for fast gate QR check-in (/api/v1/events/:id/load-event-data)
 */
export async function preloadEventDataApi(eventId) {
  if (!eventId) return null;
  const response = await fetch(`${BASE_URL}/${eventId}/load-event-data`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
  });
  return handleResponse(response);
}
