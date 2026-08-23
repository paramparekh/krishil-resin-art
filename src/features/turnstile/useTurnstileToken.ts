import { useCallback, useState } from "react";
import { turnstileSiteKey } from "./TurnstileWidget";

export function useTurnstileToken() {
  const [token, setToken] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const reset = useCallback(() => {
    setToken("");
    setResetKey((value) => value + 1);
  }, []);
  return { token, setToken, reset, resetKey, required: Boolean(turnstileSiteKey) };
}
