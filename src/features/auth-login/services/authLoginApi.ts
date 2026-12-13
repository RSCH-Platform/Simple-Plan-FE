import type { LoginFormData, LoginResponse } from "../types/auth-login.types";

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
