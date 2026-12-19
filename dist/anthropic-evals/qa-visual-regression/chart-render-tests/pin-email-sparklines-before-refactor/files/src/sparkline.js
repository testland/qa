'use strict';

let nextId = 0;

function linearScale(d0, d1, r0, r1) {
  const span = d1 - d0 || 1;
  return (v) => r0 + ((v - d0) / span) * (r1 - r0);
}

function renderSparkline(values, { width = 120, height = 32, color = '#2563eb', label = 'Trend' } = {}) {
  const id = ++nextId;
  const clipId = `spark-clip-${id}`;
  const gradId = `spark-grad-${id}`;
  const x = (i) => (i / (values.length - 1)) * width;
  const y = linearScale(Math.min(...values), Math.max(...values), height - 2, 2);
  const pts = values.map((v, i) => [x(i), y(v)]);
  const line = pts.map(([px, py], i) => `${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`).join(' ');
  const area = `${line} L${width},${height} L0,${height} Z`;
  const [lx, ly] = pts[pts.length - 1];
  return [
    `<svg class="sparkline" xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">`,
    '  <defs>',
    `    <clipPath id="${clipId}"><rect width="${width}" height="${height}"/></clipPath>`,
    `    <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">`,
    `      <stop offset="0%" stop-color="${color}" stop-opacity="0.35"/>`,
    `      <stop offset="100%" stop-color="${color}" stop-opacity="0"/>`,
    '    </linearGradient>',
    '  </defs>',
    `  <g clip-path="url(#${clipId})">`,
    `    <path class="area" d="${area}" fill="url(#${gradId})"/>`,
    `    <path class="line" d="${line}" fill="none" stroke="${color}" stroke-width="1.5"/>`,
    '  </g>',
    `  <circle class="last" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="2" fill="${color}"/>`,
    '</svg>',
  ].join('\n');
}

module.exports = { renderSparkline };
