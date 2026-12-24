/**
 * EventHub Teams & Registrations API Service
 * Connects directly to Express Backend API (/api/v1/teams)
 */

import { getAuthHeaders } from './auth';
import { getApiBaseUrl } from './config';

const BASE_URL = getApiBaseUrl('teams');

async function handleResponse(response) {
  const contentType = response.headers.get('content-type');
  const isJson = contentType && contentType.includes('application/json');
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    let textFallback = typeof data === 'string' ? data.trim() : '';
    if (textFallback && /<\s*html|<!doctype/i.test(textFallback)) {
      const preMatch = textFallback.match(/<pre>([\s\S]*?)<\/pre>/i);
      const inner = preMatch ? preMatch[1].replace(/<[^>]+>/g, '').trim() : '';
      textFallback = inner
        ? `${inner} (Backend may still be deploying — wait ~1 min and try again.)`
        : `Request failed with status ${response.status}`;
    }
    const errorMessage =
      (isJson && data?.message) ||
      (isJson && data?.error) ||
      textFallback ||
      `Request failed with status ${response.status}`;
    const error = new Error(errorMessage);
    error.statusCode = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

let inFlightMyRegistrations = null;

/**
 * Fetch all event registrations & passes for the authenticated student (/api/v1/teams/my-registrations)
 */
export async function fetchMyRegistrations() {
  if (inFlightMyRegistrations) {
    return inFlightMyRegistrations;
  }
  inFlightMyRegistrations = fetch(`${BASE_URL}/my-registrations`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
  })
    .then(handleResponse)
    .finally(() => {
      inFlightMyRegistrations = null;
    });
  return inFlightMyRegistrations;
}

/**
 * Create a Razorpay order for paid event registration (/api/v1/teams/events/:eventId/razorpay-order)
 */
export async function createTeamRazorpayOrderApi(eventId) {
  const response = await fetch(`${BASE_URL}/events/${eventId}/razorpay-order`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
  });
  return handleResponse(response);
}

/**
 * Register a team or individual pass for an event (/api/v1/teams/events/:eventId/register)
 */
export async function registerForEvent(eventId, formDataOrPayload) {
  const isFormData = formDataOrPayload instanceof FormData;
  const headers = {
    ...getAuthHeaders(),
  };
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${BASE_URL}/events/${eventId}/register`, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: isFormData ? formDataOrPayload : JSON.stringify(formDataOrPayload),
  });
  return handleResponse(response);
}

/**
 * Fetch QR pass data for a registered team (/api/v1/teams/:teamId/qr-pass)
 */
export async function fetchTeamQrPass(teamId) {
  const response = await fetch(`${BASE_URL}/${teamId}/qr-pass`, {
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
 * Verify team QR pass and check in on event day (/api/v1/teams/verify-qr-checkin)
 */
export async function verifyQrCheckInApi(eventId, qrData) {
  const response = await fetch(`${BASE_URL}/verify-qr-checkin`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify({ eventId, qrData }),
  });
  return handleResponse(response);
}

/**
 * Fetch all registered teams for an event (/api/v1/teams/events/:eventId/teams)
 */
export async function fetchEventTeamsApi(eventId, params = {}) {
  const qs = new URLSearchParams(params).toString();
  const url = `${BASE_URL}/events/${eventId}/teams${qs ? `?${qs}` : ''}`;
  const response = await fetch(url, {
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
 * Fetch decrypted winner prize payout bank details (Faculty / Creator / Admin only)
 */
export async function fetchTeamWinnerBankApi(teamId) {
  const response = await fetch(`${BASE_URL}/${teamId}/winner-bank`, {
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
 * Review a team's PPT submission (shortlisted / rejected / pending) without auto-sending email by default
 */
export async function reviewTeamSubmissionApi(teamId, { status, feedback = '', sendEmail = false }) {
  const response = await fetch(`${BASE_URL}/${teamId}/review-submission`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify({ status, feedback, sendEmail }),
  });
  return handleResponse(response);
}

/**
 * Confirm and send shortlist notification emails (only to Team Leaders) for selected or all shortlisted teams
 */
export async function sendShortlistEmailsApi(
  eventId,
  { teamIds = [], sendAllShortlisted = false, customMessage = '', resendAlreadySent = false }
) {
  const response = await fetch(`${BASE_URL}/events/${eventId}/send-shortlist-emails`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify({ teamIds, sendAllShortlisted, customMessage, resendAlreadySent }),
  });
  return handleResponse(response);
}

/**
 * Preview team meal roster or confirm selected members claiming a meal slot (/api/v1/teams/claim-meal-pass)
 */
export async function claimMealPassApi(eventId, qrData, slotId, memberKeys = null) {
  const payload = { eventId, qrData, slotId };
  if (Array.isArray(memberKeys) && memberKeys.length > 0) {
    payload.memberKeys = memberKeys;
  } else {
    payload.action = 'preview';
  }
  const response = await fetch(`${BASE_URL}/claim-meal-pass`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  return handleResponse(response);
}

/**
 * Fetch live meal slot claimed statistics (/api/v1/teams/events/:eventId/meal-stats/:slotId)
 */
export async function fetchMealStatsApi(eventId, slotId) {
  const response = await fetch(`${BASE_URL}/events/${eventId}/meal-stats/${slotId}`, {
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
 * Pause or resume a meal slot (/api/v1/teams/events/:eventId/meal-slots/:slotId/toggle)
 */
export async function toggleMealSlotApi(eventId, slotId) {
  const response = await fetch(`${BASE_URL}/events/${eventId}/meal-slots/${slotId}/toggle`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
  });
  return handleResponse(response);
}

/**
 * Verify or reject a team's initial registration UPI payment (/api/v1/teams/:teamId/verify-payment)
 */
export async function verifyTeamPaymentApi(teamId, { status, rejectionReason = '' }) {
  const response = await fetch(`${BASE_URL}/${teamId}/verify-payment`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify({ status, rejectionReason }),
  });
  return handleResponse(response);
}

/**
 * Submit or update team's Google Drive PPT presentation link after initial payment verification (/api/v1/teams/:teamId/submit-ppt)
 */
export async function submitTeamPptDriveApi(teamId, submissionDriveUrl) {
  const response = await fetch(`${BASE_URL}/${teamId}/submit-ppt`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify({ submissionDriveUrl }),
  });
  return handleResponse(response);
}

/**
 * Submit shortlisted team's final participation / PPT round fee payment (/api/v1/teams/:teamId/final-payment)
 */
export async function submitFinalPaymentApi(teamId, formData) {
  const response = await fetch(`${BASE_URL}/${teamId}/final-payment`, {
    method: 'POST',
    headers: {
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: formData,
  });
  return handleResponse(response);
}

/**
 * Verify or reject a shortlisted team's final participation payment (/api/v1/teams/:teamId/verify-final-payment)
 */
export async function verifyFinalPaymentApi(teamId, { status }) {
  const response = await fetch(`${BASE_URL}/${teamId}/verify-final-payment`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify({ status }),
  });
  return handleResponse(response);
}

/**
 * Resend confirmed QR Hall Pass email to the team leader (/api/v1/teams/:teamId/resend-hall-pass)
 */
export async function resendTeamHallPassApi(teamId) {
  const response = await fetch(`${BASE_URL}/${teamId}/resend-hall-pass`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
  });
  return handleResponse(response);
}
