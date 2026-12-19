const list = document.querySelector('#orders');
const toast = document.querySelector('#toast');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');

async function loadOrders() {
  try {
    const res = await fetch('/api/orders');
    if (!res.ok) throw new Error(String(res.status));
    const orders = await res.json();
    list.innerHTML = orders
      .map((o) => `<li data-testid="order-row">${o.id} - ${o.customer} - ${o.lines} lines</li>`)
      .join('');
  } catch {
    list.innerHTML = '';
    toast.hidden = false;
  }
}

loadOrders();
