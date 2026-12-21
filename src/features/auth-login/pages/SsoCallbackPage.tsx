import { useEffect, useRef, useState } from "react";

import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { IconAlertTriangle, IconLoader2 } from "@tabler/icons-react";

import { useAuth } from "../context/AuthContext";
import { exchangeSsoCode } from "../services/authLoginApi";

import { clearMaintenanceState } from "@/utils/maintenanceEvents";

export default function SsoCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login: setAuth } = useAuth();

  const [errorMessage, setErrorMessage] = useState<string | null>(() =>
    !searchParams.get("sso_error") && !searchParams.get("code")
      ? "Kode autentikasi SSO tidak ditemukan."
      : null,
  );
  const exchangedRef = useRef(false);

  useEffect(() => {
    if (exchangedRef.current) {
      return;
    }

    exchangedRef.current = true;

    const ssoError = searchParams.get("sso_error");
    const code = searchParams.get("code");

    if (ssoError) {
      navigate(`/login?sso_error=${encodeURIComponent(ssoError)}`, { replace: true });
      return;
    }

    if (!code) {
      return;
    }

    exchangeSsoCode(code)
      .then((result) => {
        clearMaintenanceState();
        setAuth(result.token, result.user);
        navigate("/", { replace: true });
      })
      .catch((err: unknown) => {
        const message =
          (err as { data?: { message?: string } })?.data?.message ??
          "Autentikasi SSO gagal. Silakan coba masuk kembali.";
        setErrorMessage(message);
      });
  }, [navigate, searchParams, setAuth]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
        {errorMessage ? (
          <div className="space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-50 text-danger-600">
              <IconAlertTriangle size={24} />
            </div>

            <h1 className="text-lg font-semibold text-slate-900">Login SSO Gagal</h1>

            <p className="text-sm text-slate-600">{errorMessage}</p>

            <Link
              to="/login"
              className="
                inline-flex h-10 items-center justify-center
                rounded-md bg-primary-600 px-5 text-sm
                font-medium text-white transition hover:bg-primary-700
              "
            >
              Kembali ke Halaman Login
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <IconLoader2 size={32} className="mx-auto animate-spin text-primary-600" />
            <p className="text-sm font-medium text-slate-700">Memverifikasi sesi SSO...</p>
          </div>
        )}
      </div>
    </div>
  );
}
