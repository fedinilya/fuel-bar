import { useEffect } from "react";
import { useTelegramBackButton } from "@/hooks/use-telegram-back-button";
import { telegramMainButton } from "@/lib/telegram";

/**
 * While a sheet is open, Telegram's back button closes it instead of the shop, and the
 * native main button (which sits outside the page overlay) is hidden. No-op in a browser.
 */
export function useTelegramSheet(isOpen: boolean, onClose: () => void) {
  useTelegramBackButton(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;

    telegramMainButton?.hide();
    return () => {
      telegramMainButton?.show();
    };
  }, [isOpen]);
}
