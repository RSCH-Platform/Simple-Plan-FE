import { clearAuth, getAuthRevision, getToken } from "@/features/auth-login/services/authStorage";

import { dispatchSystemUnavailable } from "@/utils/maintenanceEvents";

// ==========================================
// GLOBAL API FETCH
// ==========================================

export async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const token = getToken();
  const revision = getAuthRevision();

  const headers = new Headers(
    init?.headers ?? (input instanceof Request ? input.headers : undefined),
  );

  const response = await fetch(input, init);

  // ==========================================
  // SERVICE UNAVAILABLE (503)
  // ==========================================

  if (response.status === 503) {
    dispatchSystemUnavailable();

    return response;
  }

  // ==========================================
  // UNAUTHORIZED (401)
  // ==========================================

  if (
    response.status === 401 &&
    token &&
    headers.get("Authorization") === `Bearer ${token}` &&
    getToken() === token &&
    getAuthRevision() === revision
  ) {
    clearAuth();
  }

  return response;
}
