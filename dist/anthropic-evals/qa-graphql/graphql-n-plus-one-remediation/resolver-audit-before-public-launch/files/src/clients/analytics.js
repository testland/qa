// Read-time service, HTTP, p50 about 40 ms per call.
const BASE = process.env.ANALYTICS_URL;

export const analytics = {
  // GET /v1/read-time/:id -> { minutes }
  readTime: async (articleId) =>
    (await (await fetch(`${BASE}/v1/read-time/${articleId}`)).json()).minutes,

  // GET /v1/read-time?ids=a,b,c -> [{ articleId, minutes }], unknown ids omitted
  readTimes: async (articleIds) =>
    (await fetch(`${BASE}/v1/read-time?ids=${articleIds.join(',')}`)).json(),
};
