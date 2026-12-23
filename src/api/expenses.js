/**
 * EventHub Expenses & Budget API Service
 * Connects directly to Express Backend API (/api/v1/expenses)
 */

import { getAuthHeaders } from './auth';
import { getApiBaseUrl } from './config';

const BASE_URL = getApiBaseUrl('expenses');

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
 * Submit a pre-approval purchase request BEFORE buying / uploading bill
 * POST /api/v1/expenses/events/:eventId/purchase-request
 */
export async function submitPurchaseRequestApi(eventId, payload) {
  const response = await fetch(`${BASE_URL}/events/${eventId}/purchase-request`, {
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
 * Organiser approves or rejects a pre-approval purchase request
 * PATCH /api/v1/expenses/:expenseId/pre-approval
 */
export async function decidePreApprovalApi(expenseId, { action, rejectionReason }) {
  const response = await fetch(`${BASE_URL}/${expenseId}/pre-approval`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify({
      action,
      rejectionReason,
    }),
  });
  return handleResponse(response);
}

/**
 * Upload the bill receipt for an APPROVED purchase request
 * POST /api/v1/expenses/:expenseId/upload-bill
 */
export async function uploadBillForApprovedRequestApi(expenseId, formData) {
  const response = await fetch(`${BASE_URL}/${expenseId}/upload-bill`, {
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
 * File an out-of-pocket purchase expense claim (Organiser / Admin direct entry)
 * POST /api/v1/expenses/events/:eventId/claim
 */
export async function submitExpenseClaimApi(eventId, formData) {
  const response = await fetch(`${BASE_URL}/events/${eventId}/claim`, {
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
 * Fetch all expenses and budget utilization summary for an event
 * GET /api/v1/expenses/events/:eventId/expenses
 */
export async function fetchEventExpensesApi(eventId, params = {}) {
  const query = new URLSearchParams();
  if (params.approvalStatus) query.set('approvalStatus', params.approvalStatus);
  if (params.category) query.set('category', params.category);
  if (params.assignedApproverRole) query.set('assignedApproverRole', params.assignedApproverRole);

  const qs = query.toString() ? `?${query.toString()}` : '';
  const response = await fetch(`${BASE_URL}/events/${eventId}/expenses${qs}`, {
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
 * Fetch pending approver queue for Faculty In-Charge
 * GET /api/v1/expenses/approver-queue
 */
export async function fetchApproverQueueApi(status = 'pending') {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const response = await fetch(`${BASE_URL}/approver-queue${query}`, {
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
 * Approve or Reject an expense claim (Faculty)
 * PATCH /api/v1/expenses/:expenseId/decision
 */
export async function decideExpenseApi(expenseId, { action, approvedAmount, rejectionReason }) {
  const response = await fetch(`${BASE_URL}/${expenseId}/decision`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify({
      action,
      approvedAmount,
      rejectionReason,
    }),
  });
  return handleResponse(response);
}

/**
 * Settle reimbursement with bank transaction UTR (Faculty)
 * PATCH /api/v1/expenses/:expenseId/settle
 * PATCH /api/v1/expenses/:expenseId/settle
 */
export async function settleExpenseApi(expenseId, settlementTransactionId) {
  const response = await fetch(`${BASE_URL}/${expenseId}/settle`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify({
      settlementTransactionId: String(settlementTransactionId).trim(),
    }),
  });
  return handleResponse(response);
}

/**
 * Fetch decrypted coordinator bank details for NEFT/IMPS reimbursement settlement
 */
export async function fetchExpenseSettlementBankApi(expenseId) {
  const response = await fetch(`${BASE_URL}/${expenseId}/settlement-bank`, {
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
 * Fetch authenticated user's saved payout details (masked bank last-4 + UPI ID)
 * GET /api/v1/expenses/my-payout-details
 */
export async function fetchMySavedPayoutApi() {
  const response = await fetch(`${BASE_URL}/my-payout-details`, {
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
 * Fetch an expense bill PDF/image through the authenticated backend proxy.
 * Needed because direct Cloudinary PDF CDN URLs can be ACL-restricted.
 * GET /api/v1/expenses/:expenseId/bill
 */
export async function fetchExpenseBillBlobApi(expenseId, { download = false } = {}) {
  const qs = download ? '?download=1' : '';
  const response = await fetch(`${BASE_URL}/${expenseId}/bill${qs}`, {
    method: 'GET',
    headers: {
      ...getAuthHeaders(),
    },
    credentials: 'include',
  });

  if (!response.ok) {
    let message = `Unable to load bill (${response.status})`;
    try {
      const data = await response.json();
      if (data?.message) message = data.message;
    } catch (_) {}
    throw new Error(message);
  }

  const blob = await response.blob();
  const contentType = response.headers.get('content-type') || blob.type || 'application/pdf';
  const disposition = response.headers.get('content-disposition') || '';
  const nameMatch = disposition.match(/filename="([^"]+)"/i);
  const filename = nameMatch ? nameMatch[1] : `receipt-${expenseId}.pdf`;
  return { blob, contentType, filename };
}

/**
 * Permanently delete a rejected purchase request or rejected expense claim
 * DELETE /api/v1/expenses/:expenseId
 */
export async function deleteRejectedExpenseApi(expenseId) {
  const response = await fetch(`${BASE_URL}/${expenseId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
  });
  return handleResponse(response);
}
