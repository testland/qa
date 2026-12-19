export const visits = [];

export function record(url, at) {
  visits.push({ url, at });
}

export function clear() {
  visits.length = 0;
}
