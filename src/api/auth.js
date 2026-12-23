/**
 * EventHub Authentication API Service
 * Connects frontend React components directly to Express Backend API (/api/v1/users)
 */

import { getApiBaseUrl } from './config';

const BASE_URL = getApiBaseUrl('users');

const ACCESS_STORAGE_KEY = 'eventhub_session_access';
const REFRESH_STORAGE_KEY = 'eventhub_session_refresh';
let inMemoryAccessToken = '';
let inMemoryRefreshToken = '';

export function getAuthToken() {
  if (inMemoryAccessToken) return inMemoryAccessToken;
  try {
    const saved = typeof window !== 'undefined' ? window.sessionStorage.getItem(ACCESS_STORAGE_KEY) : '';
    if (saved) {
      inMemoryAccessToken = saved;
      return saved;
    }
  } catch {}
  return '';
}

export function getRefreshToken() {
  if (inMemoryRefreshToken) return inMemoryRefreshToken;
  try {
    const saved = typeof window !== 'undefined' ? window.sessionStorage.getItem(REFRESH_STORAGE_KEY) : '';
    if (saved) {
      inMemoryRefreshToken = saved;
      return saved;
    }
  } catch {}
  return '';
}

export function setAuthToken(accessToken = '', refreshToken = null) {
  inMemoryAccessToken = typeof accessToken === 'string' ? accessToken.trim() : '';
  if (refreshToken !== null) {
    inMemoryRefreshToken = typeof refreshToken === 'string' ? refreshToken.trim() : '';
  }
  try {
    if (typeof window !== 'undefined') {
      if (inMemoryAccessToken) {
        window.sessionStorage.setItem(ACCESS_STORAGE_KEY, inMemoryAccessToken);
      } else {
        window.sessionStorage.removeItem(ACCESS_STORAGE_KEY);
      }
      if (refreshToken !== null) {
        if (inMemoryRefreshToken) {
          window.sessionStorage.setItem(REFRESH_STORAGE_KEY, inMemoryRefreshToken);
        } else {
          window.sessionStorage.removeItem(REFRESH_STORAGE_KEY);
        }
      }
    }
    localStorage.removeItem('eventhub_token');
    localStorage.removeItem('token');
  } catch {}
}

export function getAuthHeaders() {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/**
 * Helper to handle fetch responses and standardize errors
 */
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
 * Safe fetch wrapper that surfaces connection errors clearly if backend is offline
 */
async function safeFetch(url, options = {}) {
  try {
    const response = await fetch(url, options);
    return await handleResponse(response);
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }
    if (
      error.name === 'TypeError' &&
      (error.message.includes('fetch') ||
        error.message.includes('NetworkError') ||
        error.message.includes('Failed to fetch'))
    ) {
      throw new Error(
        import.meta.env.PROD
          ? 'Unable to reach backend server. Please try again shortly.'
          : 'Backend server offline. Please ensure the backend server is running on http://localhost:8000.'
      );
    }
    throw error;
  }
}

/**
 * Send 6-digit verification OTP to user's email (/api/v1/users/send-otp)
 */
export async function sendOtp(email) {
  return safeFetch(`${BASE_URL}/send-otp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });
}

/**
 * Verify 6-digit OTP code against Redis session (/api/v1/users/verify-otp)
 */
export async function verifyOtp(email, otp) {
  return safeFetch(`${BASE_URL}/verify-otp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      otp: String(otp).trim(),
    }),
  });
}

/**
 * Register a new user (/api/v1/users/register)
 */
export async function registerUser(userData) {
  const payload = {
    name: userData.name?.trim(),
    email: userData.email?.trim().toLowerCase(),
    phonenumber: userData.phonenumber?.trim(),
    collegename: userData.collegename?.trim(),
    department: userData.department?.trim() || '',
    password: userData.password,
    otp: String(userData.otp || '').trim(),
  };

  return safeFetch(`${BASE_URL}/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
}

/**
 * Register a new organiser (/api/v1/users/register-organiser) with Employee ID & ID proof
 */
export async function registerOrganiser(userData) {
  const formData = new FormData();
  formData.append('name', userData.name?.trim() || '');
  formData.append('email', userData.email?.trim().toLowerCase() || '');
  formData.append('phonenumber', userData.phonenumber?.trim() || '');
  formData.append('collegename', userData.collegename?.trim() || '');
  formData.append('department', userData.department?.trim() || '');
  formData.append('password', userData.password || '');
  formData.append('employeeId', userData.employeeId?.trim() || '');
  formData.append('otp', String(userData.otp || '').trim());
  if (userData.idProof) {
    formData.append('idProof', userData.idProof);
  }

  return safeFetch(`${BASE_URL}/register-organiser`, {
    method: 'POST',
    body: formData,
  });
}

/**
 * Log in an existing user (/api/v1/users/login)
 */
export async function loginUser(credentials) {
  const res = await safeFetch(`${BASE_URL}/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({
      email: credentials.email?.trim().toLowerCase(),
      password: credentials.password,
    }),
  });

  // Store session-scoped Bearer fallback alongside HttpOnly cookies so cross-site LB auth never fails
  setAuthToken(res?.data?.accessToken || '', res?.data?.refreshToken || '');
  return res;
}

let refreshPromise = null;

/**
 * Silently refreshes accessToken cookie/token using the httpOnly refreshToken cookie or session fallback.
 */
export async function refreshAuthSession() {
  if (!refreshPromise) {
    const rt = getRefreshToken();
    refreshPromise = safeFetch(`${BASE_URL}/refresh-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(rt ? { refreshToken: rt } : {}),
    })
      .then((res) => {
        if (res?.data?.accessToken || res?.data?.refreshToken) {
          setAuthToken(res?.data?.accessToken || '', res?.data?.refreshToken || '');
        }
        return res;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

/**
 * Fetch current authenticated user session (/api/v1/users/me),
 * automatically refreshing an expired short-lived access token before failing.
 */
export async function getCurrentUser() {
  try {
    return await safeFetch(`${BASE_URL}/me`, {
      method: 'GET',
      headers: {
        ...getAuthHeaders(),
      },
      credentials: 'include',
    });
  } catch (err) {
    if (err?.statusCode === 401) {
      await refreshAuthSession();
      return safeFetch(`${BASE_URL}/me`, {
        method: 'GET',
        headers: {
          ...getAuthHeaders(),
        },
        credentials: 'include',
      });
    }
    throw err;
  }
}

/**
 * Update student profile info (/api/v1/users/profile)
 */
export async function updateUserProfile(profileData) {
  return safeFetch(`${BASE_URL}/profile`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify(profileData),
  });
}

/**
 * Sync read / dismissed notification IDs to MongoDB (cross-device persistence).
 * Returned automatically via GET /api/v1/users/me (0 extra reads on load).
 */
export async function updateNoticeStateApi({ readIds = [], unreadIds = [], dismissedIds = [] } = {}) {
  return safeFetch(`${BASE_URL}/notices/state`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify({ readIds, unreadIds, dismissedIds }),
  });
}

/**
 * Update student/faculty profile picture (/api/v1/users/avatar)
 */
export async function updateProfilePicture(fileOrFormData) {
  const formData = fileOrFormData instanceof FormData
    ? fileOrFormData
    : (() => {
        const fd = new FormData();
        fd.append('profilePicture', fileOrFormData);
        return fd;
      })();

  return safeFetch(`${BASE_URL}/avatar`, {
    method: 'PATCH',
    headers: {
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: formData,
  });
}

/**
 * Upload student college ID card (/api/v1/users/id-card)
 */
export async function uploadIdCard(fileOrFormData) {
  const formData = fileOrFormData instanceof FormData
    ? fileOrFormData
    : (() => {
        const fd = new FormData();
        fd.append('idCard', fileOrFormData);
        return fd;
      })();

  return safeFetch(`${BASE_URL}/id-card`, {
    method: 'PATCH',
    headers: {
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: formData,
  });
}

/**
 * Log out user and clear auth cookies and tokens (/api/v1/users/logout)
 */
export async function logoutUser() {
  try {
    await safeFetch(`${BASE_URL}/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      credentials: 'include',
    });
  } catch (err) {
    console.warn('Backend logout warning:', err.message);
  } finally {
    setAuthToken('', '');
    try {
      localStorage.removeItem('eventhub_user');
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      localStorage.removeItem('eventhub_token');
    } catch {}
  }
}

export async function sendPasswordResetOtpApi(email) {
  return safeFetch(`${BASE_URL}/forgot-password-otp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ email }),
  });
}

export async function resetPasswordWithOtpApi({ email, otp, password }) {
  return safeFetch(`${BASE_URL}/reset-password-otp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ email, otp, password }),
  });
}

export async function forgotPasswordLinkApi(email) {
  return safeFetch(`${BASE_URL}/forgot-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ email }),
  });
}

export async function resetPasswordWithTokenApi(token, password) {
  return safeFetch(`${BASE_URL}/reset-password/${encodeURIComponent(token)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ password }),
  });
}

export async function changePasswordApi({ oldPassword, newPassword }) {
  return safeFetch(`${BASE_URL}/change-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify({ oldPassword, newPassword }),
  });
}
