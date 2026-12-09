export const CURRENCIES = [
  { code: "INR", symbol: "₹", locale: "en-IN" },
  { code: "USD", symbol: "$", locale: "en-US" },
  { code: "EUR", symbol: "€", locale: "de-DE" },
  { code: "GBP", symbol: "£", locale: "en-GB" },
  { code: "AED", symbol: "AED ", locale: "en-AE" },
  { code: "AUD", symbol: "A$", locale: "en-AU" },
  { code: "CAD", symbol: "C$", locale: "en-CA" },
  { code: "SGD", symbol: "S$", locale: "en-SG" },
  { code: "JPY", symbol: "¥", locale: "ja-JP" },
  { code: "SAR", symbol: "SAR ", locale: "en-SA" },
];

export function formatMoney(amount, code = "INR", options = {}) {
  const currency = CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];
  const value = Number(amount) || 0;
  return `${currency.symbol}${value.toLocaleString(currency.locale, {
    maximumFractionDigits: options.decimals ? 2 : 0,
    minimumFractionDigits: 0,
  })}`;
}

export function currencyCode(code) {
  return CURRENCIES.find((c) => c.code === code)?.code || "INR";
}