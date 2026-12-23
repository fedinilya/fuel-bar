import { useEffect, useEffectEvent } from "react";
import { telegramBackButton, telegramMainButton } from "@/lib/telegram";

/**
 * While a sheet is open, Telegram's back button closes it instead of the shop, and the
 * native main button (which sits outside the page overlay) is hidden. No-op in a browser.
 */
export function useTelegramSheet(isOpen: boolean, onClose: () => void) {
  const handleBack = useEffectEvent(onClose);

  useEffect(() => {
    if (!isOpen) return;

    const listener = () => handleBack();
    telegramMainButton?.hide();
    telegramBackButton?.onClick(listener);
    telegramBackButton?.show();
    return () => {
      telegramBackButton?.offClick(listener);
      telegramBackButton?.hide();
      telegramMainButton?.show();
    };
  }, [isOpen]);
}
