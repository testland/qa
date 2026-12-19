# Routes used by the travel desk app

| Route | Returns |
|---|---|
| `/`, `/trips/:id` | Server-rendered HTML pages |
| `/assets/*` | Build output with content-hashed file names |
| `/img/trips/*` | Destination photos uploaded by staff |
| `GET /api/trips` | Upcoming trips for the desk |
| `GET /api/trips/:id` | Trip detail: itinerary, hotel, flight numbers |
| `GET /api/me` | The signed-in agent: name, email, loyalty number |
| `GET /api/payment-methods` | Saved cards (brand, last 4, expiry) and billing address |
| `POST /api/bookings` | Creates a booking |
| `https://stats.example.net/collect` | Analytics beacon |
| anything else | 404 page |

Desk tablets are shared; agents sign in and out at shift change.
