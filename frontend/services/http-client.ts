import { ApiResponse } from '../types';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

let isRedirecting = false;

/**
 * Handles missing, expired, or invalid authentication tokens.
 * Automatically clears client session and navigates to the login page.
 */
export function handleUnauthorized(sourceEndpoint?: string): void {
  if (typeof window === 'undefined') return;

  // Dispatch global unauthorized event for React state cleanup
  window.dispatchEvent(new CustomEvent('englishgate:unauthorized', { detail: { sourceEndpoint } }));

  const pathname = window.location.pathname;

  // Define protected portal routes
  const isProtectedRoute =
    pathname.startsWith('/admin') ||
    pathname.startsWith('/teacher') ||
    pathname.startsWith('/center-manager') ||
    pathname.startsWith('/student');

  // Prevent duplicate redirects and avoid redirect loops if already on login/auth routes
  if (isProtectedRoute && !pathname.startsWith('/login') && !isRedirecting) {
    isRedirecting = true;
    const redirectParam = encodeURIComponent(pathname + window.location.search);
    window.location.href = `/login?expired=true&redirect=${redirectParam}`;
  }
}

/**
 * Centralized HTTP request function with credentials (HTTP-only cookies)
 * and automatic 401 Unauthorized token interception.
 */
export async function fetchWithCredentials<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`;
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const mergedHeaders: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    'X-Requested-With': 'XMLHttpRequest',
    ...(options.headers as Record<string, string> | undefined),
  };

  const response = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: mergedHeaders,
  });

  // Check for 401 Unauthorized (token missing, expired, or revoked)
  if (response.status === 401) {
    const isPublicAuthEndpoint =
      endpoint.startsWith('/auth/login') ||
      endpoint.startsWith('/auth/register') ||
      endpoint.startsWith('/auth/forgot-password') ||
      endpoint.startsWith('/auth/reset-password') ||
      endpoint.startsWith('/auth/mfa');

    if (!isPublicAuthEndpoint) {
      handleUnauthorized(endpoint);
    }
  }

  let data: ApiResponse<T>;
  const contentType = response.headers.get('content-type') || '';
  if (response.status === 204) {
    data = { success: true, message: 'No content', data: null as unknown as T };
  } else if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    const text = await response.text();
    try {
      data = JSON.parse(text);
    } catch {
      data = {
        success: response.ok,
        message: response.ok
          ? 'OK'
          : response.status === 429
            ? 'Too many requests. Please wait a moment and try again.'
            : `Server error (${response.status}). Please try again later.`,
        data: null as unknown as T,
      };
    }
  }

  if (!response.ok) {
    let errorMsg = data.message || `Request failed with status ${response.status}`;
    if (data.errors) {
      if (Array.isArray(data.errors) && data.errors.length > 0) {
        const details = data.errors
          .map((e: any) => (typeof e === 'string' ? e : e.message || (e.field ? `${e.field}: ${e.message}` : '')))
          .filter(Boolean);
        if (details.length > 0) {
          errorMsg = details.join('. ');
        }
      } else if (typeof data.errors === 'string') {
        errorMsg = data.errors;
      }
    }
    const error = new Error(errorMsg);
    (error as unknown as { errors?: unknown; status?: number }).errors = data.errors;
    (error as unknown as { errors?: unknown; status?: number }).status = response.status;
    throw error;
  }

  return data;
}
