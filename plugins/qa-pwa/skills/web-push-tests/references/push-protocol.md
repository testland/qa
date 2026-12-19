# Server-side push protocol: RFC 8030 responses and VAPID JWT

Companion detail for `web-push-tests`. The browser-side subscription lifecycle
(subscribe, getSubscription, push event, pushsubscriptionchange, unsubscribe)
is the runnable core in SKILL.md; this file holds the server-side protocol
tests those steps reference.

## Server-side: handle `404` and `410` for dead endpoints

Per [rfc8030] section 7.3, a push service "MUST return a 404 (Not Found)
status code if an application server attempts to send a push message" to an
expired subscription. Push services also answer `410 Gone` when "The
subscription is no longer valid and should be removed from application
server", for example after `unsubscribe()` ([web-push-protocol]). On either
code the application server deletes the endpoint from its store (both sources
accessed 2026-12-19). Test the cleanup path for both:

```ts
import { describe, it, expect, vi } from 'vitest';
import webpush from 'web-push';

describe('subscription cleanup', () => {
  it.each([404, 410])('deletes the subscription record on %i', async (statusCode) => {
    vi.spyOn(webpush, 'sendNotification').mockRejectedValue({
      statusCode,
      body: statusCode === 410 ? 'Gone' : 'Not Found',
    } as any);

    const db = { delete: vi.fn() };

    await sendAndPrune(db, { endpoint: 'https://push.example/abc', keys: { p256dh: '...', auth: '...' } }, { title: 'x' });

    expect(db.delete).toHaveBeenCalledWith('https://push.example/abc');
  });
});
```

The relevant push-service responses per [rfc8030]:

| Code | Per [rfc8030] |
|---|---|
| `201 Created` | "indicates that the push message was accepted" (section 5) |
| `404 Not Found` | Expired subscription (section 7.3) - delete endpoint |
| `410 Gone` | Not a section 7.3 answer; push services use it for a subscription that is "no longer valid" ([web-push-protocol]) - delete endpoint |
| `413 Payload Too Large` | "Push services MUST NOT return a 413 status code in responses to an entity body that is 4096 bytes or less in size" (section 7.2) - shrink the payload and resend |
| `429 Too Many Requests` | "when an application server has exceeded its rate limit"; "The push service SHOULD also include a Retry-After header" (section 8.4) - wait for `Retry-After`, then retry |

## VAPID JWT shape

Per [rfc8292], the application server signs a JWT with ECDSA on P-256 (the
`ES256` algorithm) and sends:

```
Authorization: vapid t=<JWT>, k=<base64url(public key, X9.62 uncompressed)>
```

The JWT must include three claims per [rfc8292]:

| Claim | Constraint |
|---|---|
| `aud` | "MUST include the Unicode serialization of the origin of the push resource URL" |
| `exp` | "MUST NOT be more than 24 hours from the time of the request" |
| `sub` | "SHOULD include a contact URI for the application server as either a 'mailto:' (email) or an 'https:' URI" |

Test the server-side VAPID generation:

```ts
import { decode } from 'jsonwebtoken';

it('VAPID JWT has aud, exp ≤ 24h, mailto sub', () => {
  const auth = generateVapidAuth('https://updates.push.services.mozilla.com', 'mailto:ops@example.com');
  // Parse t=<jwt>, k=<key>
  const tMatch = auth.match(/t=([^,]+)/);
  expect(tMatch).toBeTruthy();
  const payload = decode(tMatch![1]) as any;

  expect(payload.aud).toBe('https://updates.push.services.mozilla.com');
  expect(payload.exp - Math.floor(Date.now() / 1000)).toBeLessThanOrEqual(24 * 3600);
  expect(payload.sub).toMatch(/^(mailto:|https:)/);
});
```

Source references:

- rfc8030: https://datatracker.ietf.org/doc/html/rfc8030 (accessed 2026-12-19)
- web-push-protocol: https://web.dev/articles/push-notifications-web-push-protocol (accessed 2026-12-19)
- rfc8292: https://datatracker.ietf.org/doc/html/rfc8292
- w3c-push: https://www.w3.org/TR/push-api/

[rfc8030]: https://datatracker.ietf.org/doc/html/rfc8030
[rfc8292]: https://datatracker.ietf.org/doc/html/rfc8292
[web-push-protocol]: https://web.dev/articles/push-notifications-web-push-protocol
