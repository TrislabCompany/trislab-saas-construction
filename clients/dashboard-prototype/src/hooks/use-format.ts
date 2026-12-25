import { useTranslation } from "react-i18next";
import { formatDate, formatMoney, formatNumber } from "@trislabcompany/framework-ui";
import { useAuth } from "@/auth/use-auth";
import { QUOTE_PRICE_READ, amountPermission, type AmountScope, type ComponentScope } from "@/lib/permissions";
import { today } from "@/mocks/util";

// Values formatted in the language on screen (framework-ui's helpers): 1.234,50 € in Slovenian, €1,234.50 in English.
export function useFormat() {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const language = i18n.language;
  // The prices and amounts of a quote are a component of the page with a permission of its own (Quotes > Projects and
  // quotes > Prices and amounts): a person without it sees dots where the amount would be.
  const seesPrices = user?.permissions.includes(QUOTE_PRICE_READ) ?? false;
  return {
    seesPrices,
    money: (amount: number) => formatMoney(amount, "EUR", language),
    /** Whether the person may see the money of this part of a page (a component permission of the tree). */
    canSee: (scope: ComponentScope) => user?.permissions.includes(amountPermission(scope)) ?? false,
    /** Money of one part of a page: dots to a person whose roles do not give that component. */
    moneyOf: (scope: AmountScope) => (amount: number) => (user?.permissions.includes(amountPermission(scope)) ? formatMoney(amount, "EUR", language) : "•••"),
    price: (amount: number) => (seesPrices ? formatMoney(amount, "EUR", language) : "•••"),
    number: (value: number, options?: Intl.NumberFormatOptions) => formatNumber(value, language, options),
    // The year only when it is not this one: "12. januar" for a date this year, "12. januar 2029" for one that is far away.
    date: (value: string) => formatDate(value, language, value.slice(0, 4) === today().slice(0, 4) ? { day: "numeric", month: "long" } : { day: "numeric", month: "long", year: "numeric" }),
  };
}
