"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { errorMessage } from "@/lib/client";

export function useMutation() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const run = useCallback(
    async (
      action: () => Promise<unknown>,
      options: { successMessage?: string; onSuccess?: () => void } = {},
    ): Promise<boolean> => {
      setBusy(true);
      setError(null);
      setSuccess(null);
      try {
        await action();
        if (options.successMessage) setSuccess(options.successMessage);
        options.onSuccess?.();
        router.refresh();
        return true;
      } catch (caught) {
        setError(errorMessage(caught));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [router],
  );

  const reset = useCallback(() => {
    setError(null);
    setSuccess(null);
  }, []);

  return { busy, error, success, run, reset, setError };
}
