/** "RWF 25,000". Accepts text too: the API returns stored prices as strings. */
export const formatRwf = (amount: number | string) =>
  `RWF ${Number(amount).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
