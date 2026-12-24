import type { Language } from "../../src/i18n/language";

interface BotTexts {
  welcome: string;
  openShop: string;
  menuButton: string;
}

/** What customers see in the chat. A language added to the site must be added here too. */
export const botTexts: Record<Language, BotTexts> = {
  uk: {
    welcome: "95 бензин з доставкою за вашою адресою.\nОформіть замовлення в нашому магазині 👇",
    openShop: "Відкрити магазин",
    menuButton: "Магазин",
  },
  ru: {
    welcome: "95 бензин с доставкой по вашему адресу.\nОформите заказ в нашем магазине 👇",
    openShop: "Открыть магазин",
    menuButton: "Магазин",
  },
};
