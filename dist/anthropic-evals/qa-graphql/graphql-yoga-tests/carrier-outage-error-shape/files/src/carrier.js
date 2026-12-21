const HOST = 'api.parcelhub.internal';

export function carrierClient({ fetchImpl = fetch } = {}) {
  return {
    async track(trackingCode) {
      const res = await fetchImpl(`https://${HOST}/v3/track/${trackingCode}`);
      if (!res.ok) {
        throw new Error(`carrier API ${res.status} from ${HOST} for ${trackingCode}`);
      }
      return res.json(); // { status, eta }
    },
  };
}
