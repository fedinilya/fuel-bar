import { useEffect, useEffectEvent } from "react";
import { haptics, telegramBackButton } from "@/lib/telegram";

// A sheet can open above a step that also handles "back", so only the newest handler runs.
const handlers: (() => void)[] = [];
const handleBack = () => {
  haptics.tap();
  handlers.at(-1)?.();
};

/** While active, Telegram's native back button is shown and calls `onBack`. No-op in a browser. */
export function useTelegramBackButton(isActive: boolean, onBack: () => void) {
  const handler = useEffectEvent(onBack);

  useEffect(() => {
    if (!isActive) return;

    const entry = () => handler();
    handlers.push(entry);
    if (handlers.length === 1) {
      telegramBackButton?.onClick(handleBack);
      telegramBackButton?.show();
    }
    return () => {
      handlers.splice(handlers.indexOf(entry), 1);
      if (handlers.length > 0) return;
      telegramBackButton?.offClick(handleBack);
      telegramBackButton?.hide();
    };
  }, [isActive]);
}
