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
 * File an out-of-pocket purchase expense claim (Coordinator / Faculty)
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
 * Trigger on-demand Bill Correctness OCR for an expense claim (Organiser / Admin)
 * POST /api/v1/expenses/:expenseId/run-ocr
 */
export async function runExpenseOcrApi(expenseId) {
  const response = await fetch(`${BASE_URL}/${expenseId}/run-ocr`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
  });
  return handleResponse(response);
}
