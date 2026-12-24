import { useEffect, useEffectEvent } from "react";
import { haptics, supportsButtonShine, telegramMainButton } from "@/lib/telegram";

interface MainButtonOptions {
  text: string;
  loading: boolean;
  onClick(): void;
}

/** Mirrors the submit button into Telegram's native main button. No-op in a browser. */
export function useTelegramMainButton({ text, loading, onClick }: MainButtonOptions) {
  const handleClick = useEffectEvent(onClick);

  useEffect(() => {
    const button = telegramMainButton;
    if (!button) return;

    const listener = () => {
      haptics.tap();
      handleClick();
    };
    button.color = "#b3264b";
    button.textColor = "#ffffff";
    if (supportsButtonShine) button.setParams({ has_shine_effect: true });
    button.onClick(listener);
    button.show();
    return () => {
      button.offClick(listener);
      button.hide();
    };
  }, []);

  useEffect(() => {
    const button = telegramMainButton;
    if (!button) return;

    button.setText(text);
    if (loading) {
      button.disable();
      button.showProgress();
    } else {
      button.hideProgress();
      button.enable();
    }
  }, [text, loading]);
}
