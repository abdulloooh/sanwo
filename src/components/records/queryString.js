export default function queryString(search) {
  const params = new URLSearchParams(search || "");
  const out = {};
  params.forEach((value, key) => {
    out[key] = value;
  });
  return out;
}
