"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { useMarketplace } from "@/components/providers/marketplace-provider";
import { sanitizeRedirectPath } from "@/modules/auth/redirect";
import type { AuthActionResult } from "@/modules/auth/session-actions";

export function useSessionAction() {
  const { resetSession, status } = useMarketplace();
  const router = useRouter();
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [redirecting, startTransition] = useTransition();
  const [notice, setNotice] = useState<AuthActionResult | null>(null);
  const unavailable = status === "unconfigured";

  async function run(action: () => Promise<AuthActionResult>) {
    if (running.current || unavailable || redirecting) return;
    running.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const result = await action();
      setNotice(result);
      if (result.ok && result.redirectTo) {
        const href = sanitizeRedirectPath(result.redirectTo);
        // The store drops the previous user immediately. The destination can
        // render its loading state while the fresh snapshot is in flight.
        void resetSession();
        startTransition(() => router.replace(href));
      }
    } catch {
      setNotice({
        ok: false,
        message: "Chưa nhận được phản hồi. Vui lòng kiểm tra kết nối rồi thử lại.",
      });
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return {
    run,
    pending: busy || redirecting,
    unavailable,
    notice: unavailable
      ? { ok: false, message: "Dịch vụ tài khoản chưa sẵn sàng. Vui lòng quay lại sau." }
      : notice,
  };
}
