import { useCallback, useState } from "react";
import { usePreventRemove } from "expo-router";

interface CartExitGuardOptions {

  enabled: boolean;

  onDiscard?: () => void;

  onStepBack?: () => boolean;
}

export function useCartExitGuard({ enabled, onDiscard, onStepBack }: CartExitGuardOptions) {
  const [pendingExit, setPendingExit] = useState<(() => void) | null>(null);

  usePreventRemove(enabled, ({ repeat }) => {
    if (onStepBack?.()) return;

setPendingExit(() => repeat);
  });

  const confirmDiscard = useCallback(() => {
    const leave = pendingExit;
    setPendingExit(null);
    onDiscard?.();
    leave?.();
  }, [onDiscard, pendingExit]);

  const cancelDiscard = useCallback(() => setPendingExit(null), []);

  return {
    discardPromptVisible: pendingExit !== null,
    confirmDiscard,
    cancelDiscard,
  };
}
