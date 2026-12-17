import type { LoginFormData, LoginResponse, SsoConfig } from "../types/auth-login.types";

export async function login(data: LoginFormData): Promise<LoginResponse> {
  const response = await fetch("/api/v1/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      nip: data.nip,
      password: data.password,
    }),
  });

  if (response.status === 503) {
    throw {
      status: 503,
      data: {
        message: "Sistem sedang dalam pemeliharaan. Silakan coba kembali secara berkala.",
      },
    };
  }

  // ==========================================
  // PARSE RESPONSE
  // ==========================================

  const result = await response.json().catch(() => null);

  // ==========================================
  // ERROR RESPONSE
  // ==========================================

  if (!response.ok) {
    throw {
      status: response.status,
      data: result ?? {
        message:
          response.status === 401
            ? "NIP atau password tidak valid."
            : "Gagal masuk ke sistem. Silakan coba kembali.",
      },
    };
  }

  // ==========================================
  // VALIDATE RESPONSE
  // ==========================================

  if (!result?.token || !result?.user) {
    throw {
      status: response.status,
      data: {
        message: "Response login tidak valid.",
      },
    };
  }

  return result;
}

export async function getSsoConfig(): Promise<SsoConfig> {
  const response = await fetch("/api/v1/auth/sso/config", {
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    return {
      enabled: false,
      login_url: null,
      logout_url: null,
      local_login_allowed: true,
    };
  }

  const result = await response.json().catch(() => null);

  return (
    result?.data ?? {
      enabled: false,
      login_url: null,
      logout_url: null,
      local_login_allowed: true,
    }
  );
}

export async function exchangeSsoCode(code: string): Promise<LoginResponse> {
  const response = await fetch("/api/v1/auth/sso/exchange", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ code }),
  });

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw {
      status: response.status,
      data: result ?? {
        message: "Gagal menukar kode SSO. Silakan coba login kembali.",
      },
    };
  }

  if (!result?.token || !result?.user) {
    throw {
      status: response.status,
      data: {
        message: "Response login SSO tidak valid.",
      },
    };
  }

  return result;
}

export async function logoutApi(token: string | null): Promise<{ sso_logout_url?: string | null }> {
  if (!token) {
    return {};
  }

  try {
    const response = await fetch("/api/v1/auth/logout", {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      return {};
    }

    return (await response.json().catch(() => ({}))) ?? {};
  } catch {
    return {};
  }
}
