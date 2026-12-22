import { useTranslation } from "react-i18next";
import { formatDate, formatMoney, formatNumber } from "@trislabcompany/framework-ui";

// Values formatted in the language on screen (framework-ui's helpers): 1.234,50 € in Slovenian, €1,234.50 in English.
export function useFormat() {
  const { i18n } = useTranslation();
  const language = i18n.language;
  return {
    money: (amount: number) => formatMoney(amount, "EUR", language),
    number: (value: number, options?: Intl.NumberFormatOptions) => formatNumber(value, language, options),
    date: (value: string) => formatDate(value, language, { day: "numeric", month: "long" }),
  };
}
