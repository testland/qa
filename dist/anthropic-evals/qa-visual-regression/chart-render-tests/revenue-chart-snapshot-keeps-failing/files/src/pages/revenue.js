import { renderRevenueChart } from '../charts/revenueChart.js';
import { pollNotifications } from '../notifications.js';

document.querySelector('#last-refreshed').textContent =
  `Last refreshed ${new Date().toLocaleTimeString()}`;
pollNotifications(document.querySelector('.notifications .badge'));

fetch('/api/revenue?range=12m')
  .then((res) => res.json())
  .then((rows) => {
    window.__revenueChart = renderRevenueChart(document.querySelector('#revenue-chart'), rows);
  });
