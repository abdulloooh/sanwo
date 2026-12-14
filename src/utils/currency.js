export function formatNGN(value) {
  const num = Number(value) || 0;
  return `₦${Math.abs(num).toLocaleString("en-NG")}`;
}

export function formatNGNSigned(value) {
  const num = Number(value) || 0;
  const prefix = num < 0 ? "-" : "";
  return `${prefix}${formatNGN(num)}`;
}
