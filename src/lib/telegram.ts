const APP_BACKGROUND = "#12090c";

// telegram-web-app.js also defines WebApp in ordinary browsers; only a real launch has initData.
const webApp = window.Telegram?.WebApp?.initData ? window.Telegram.WebApp : undefined;
// Header colors, haptics and the back button all arrived in Bot API 6.1.
const supports61 = webApp?.isVersionAtLeast("6.1") ?? false;

export const supportsButtonShine = webApp?.isVersionAtLeast("7.10") ?? false;
export const telegramMainButton = webApp?.MainButton;
export const telegramBackButton = supports61 ? webApp?.BackButton : undefined;
export const telegramLanguage = webApp?.initDataUnsafe?.user?.language_code;

export const haptics = {
  selection() {
    if (supports61) webApp?.HapticFeedback.selectionChanged();
  },
  notify(type: "error" | "success") {
    if (supports61) webApp?.HapticFeedback.notificationOccurred(type);
  },
};

export function initTelegram() {
  if (!webApp) return;
  webApp.ready();
  webApp.expand();
  // Otherwise dragging the slider or scrolling up can collapse the shop.
  if (webApp.isVersionAtLeast("7.7")) webApp.disableVerticalSwipes();
  if (supports61) {
    webApp.setHeaderColor(APP_BACKGROUND);
    webApp.setBackgroundColor(APP_BACKGROUND);
  }
}
