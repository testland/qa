const BASE = process.env.PAYMENTS_URL;

export function paymentsClient({ token, fetchImpl = fetch }) {
  return {
    async getPaymentMethod(id) {
      const res = await fetchImpl(`${BASE}/v2/payment-methods/${id}`, {
        headers: { authorization: `Bearer ${token}` },
      });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`payments ${res.status}`);
      return res.json(); // { id, brand, last4, expMonth, expYear }
    },
  };
}
