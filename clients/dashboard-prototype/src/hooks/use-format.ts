import { useTranslation } from "react-i18next";
import { formatDate, formatMoney, formatNumber } from "@trislabcompany/framework-ui";
import { today } from "@/mocks/util";

// Values formatted in the language on screen (framework-ui's helpers): 1.234,50 € in Slovenian, €1,234.50 in English.
export function useFormat() {
  const { i18n } = useTranslation();
  const language = i18n.language;
  return {
    money: (amount: number) => formatMoney(amount, "EUR", language),
    number: (value: number, options?: Intl.NumberFormatOptions) => formatNumber(value, language, options),
    // The year only when it is not this one: "12. januar" for a date this year, "12. januar 2029" for one that is far away.
    date: (value: string) => formatDate(value, language, value.slice(0, 4) === today().slice(0, 4) ? { day: "numeric", month: "long" } : { day: "numeric", month: "long", year: "numeric" }),
  };
}
