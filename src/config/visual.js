export const palette = {
  night: '#080815', depth: '#151127', lavender: '#b69cff', rose: '#f2b6d6',
  gold: '#f6d8a8', ivory: '#f7f2ff', muted: '#c5b9d7',
};

export const profiles = {
  high: { petals: [32, 16], particles: 3200, dpr: 1.75, pixels: 2400000, triangles: 90000, calls: 55, segments: 128, bloom: true },
  standard: { petals: [24, 12], particles: 1400, dpr: 1.25, pixels: 1400000, triangles: 55000, calls: 45, segments: 96, bloom: true },
  light: { petals: [12, 6], particles: 500, dpr: 1, pixels: 850000, triangles: 25000, calls: 30, segments: 64, bloom: false },
};

/** @typedef {keyof typeof profiles} Profile */
export const profileLabels = { high: 'Alto', standard: 'Estándar', light: 'Ligero', svg: 'SVG' };
export const camera = { fov: 35, near: 0.1, far: 50, coverage: 0.85, centerY: 0.36 };
export const material = { roughness: 0.24, metalness: 0.08, clearcoat: 0.7, iridescence: 0.45, transmission: 0 };
export const bloom = { strength: 0.46, radius: 0.38, threshold: 1.16, exposure: 0.84 };

/** @param {number} width @param {number} height @param {number} deviceDpr @param {Profile} profile */
export function pixelRatio(width, height, deviceDpr, profile) {
  const { dpr, pixels } = profiles[profile];
  return Math.min(deviceDpr, dpr, Math.sqrt(pixels / (width * height)));
}
