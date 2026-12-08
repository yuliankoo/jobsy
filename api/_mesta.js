/* Súradnice centier miest — rovnaké ako v ponuky.html (blok CESTA). */
const KS = {
  'Bratislava': [48.1486, 17.1077], 'Trnava': [48.3774, 17.5872], 'Trenčín': [48.8945, 18.0444],
  'Nitra': [48.3069, 18.0864], 'Žilina': [49.2231, 18.7394], 'B. Bystrica': [48.7363, 19.1462],
  'Prešov': [48.9985, 21.2339], 'Košice': [48.7164, 21.2611]
};
function vzd(a, b) {
  if (!a || !b) return null;
  const r = Math.PI / 180, dl = (b[0] - a[0]) * r, dg = (b[1] - a[1]) * r;
  const x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dg / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(x));
}
module.exports = { KS, vzd };
