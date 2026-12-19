'use strict';

const { renderSparkline } = require('./sparkline');

function renderKpiEmail(kpis) {
  const rows = kpis.map((k) => {
    const latest = k.weekly[k.weekly.length - 1];
    const chart = renderSparkline(k.weekly, { label: `${k.name}, last ${k.weekly.length} weeks` });
    return `<tr><td class="kpi-name">${k.name}</td><td class="kpi-value">${latest}</td><td class="kpi-chart">${chart}</td></tr>`;
  });
  return `<table class="kpis">\n${rows.join('\n')}\n</table>`;
}

module.exports = { renderKpiEmail };
