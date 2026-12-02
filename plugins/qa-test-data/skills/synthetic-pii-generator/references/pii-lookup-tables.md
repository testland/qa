# PII safe-value lookup tables

Reserved test ranges and processor-published test values that pass real
format validators without matching a real person. Emit these constants
instead of trusting a generator's defaults, which may collide with a
real number.

## Phone numbers - region-specific test ranges

| Region | Test range                                |
|--------|-------------------------------------------|
| US     | Line numbers `555-0100` - `555-0199` (the `555-01XX` block), reserved as fictitious, non-working numbers ([nanpa-555](https://www.nationalnanpa.com/pdf/NRUF/ATIS-0300115.pdf)). `555` is the exchange, not the area code: write `202-555-0123`, not `(555) 0123`. |
| UK     | Mobile `07700 900000` - `07700 900999`; London `020 7946 0000` - `020 7946 0999` (Ofcom numbers for TV and radio drama) ([ofcom-drama](https://www.ofcom.org.uk/phones-and-broadband/phone-numbers/numbers-for-drama)). |
| Germany | Berlin `+49 30 23125 000` - `999`, mobile `+49 176 040690 00` - `99` (Bundesnetzagentur numbers for media productions, permanently unassigned) ([bnetza-drama](https://bundesnetzagentur.de/DE/Fachthemen/Telekommunikation/Nummerierung/DramaNumbers/artikel.html)). |

Faker's `phone_number` defaults to format-valid but doesn't guarantee
non-real numbers. For absolute safety, post-process generated phone
numbers to substitute the regional test range.

## Government IDs - never generate real-format

| ID                   | Synthetic strategy                                          |
|----------------------|-------------------------------------------------------------|
| US SSN               | Use area `000` or `666` (e.g. `666-12-3456`): SSA never assigns areas 000, 666 or 900-999 as SSNs ([ssa-randomization](https://www.ssa.gov/employer/randomization.html)). Do not use `9XX`: the IRS issues ITINs there. Faker's en_US `ssn()` returns valid-format SSNs (area 001-899, excluding 666), so it can collide with a real number ([faker-ssn](https://github.com/joke2k/faker/blob/master/faker/providers/ssn/en_US/__init__.py)). |
| US ITIN              | IRS-issued: begins with `9`, 4th-5th digits 50-65, 70-88, 90-92 or 94-99 ([irs-p4757](https://www.irs.gov/pub/irs-pdf/p4757.pdf)). Never generate values in these ranges. |
| UK NI Number         | Use the `QQ` prefix, e.g. `QQ123456A` (HMRC's own example; Q is never used as a prefix letter) ([hmrc-nim39110](https://www.gov.uk/hmrc-internal-manuals/national-insurance-manual/nim39110)). |
| Generic              | If your test environment doesn't enforce format validation, use obvious-fake values like `000-00-0000`. |

**Never generate values from a real-issuance range.** A correctly-
formatted but real-issuance SSN may collide with a real person - the
exact privacy violation this skill avoids.

## Credit card numbers - published test numbers

Payment processors publish complete test card numbers that pass the
Luhn checksum and work only in their test environments. Use them
verbatim; do not append random digits to a prefix, which produces a
new number that may belong to a real card.

| Card type        | Published test number (use verbatim)                       |
|------------------|------------------------------------------------------------|
| Visa             | `4242 4242 4242 4242` (Stripe), `4111 1111 1111 1111` (Adyen) |
| Mastercard       | `5555 5555 5555 4444` (Stripe)                             |
| American Express | `3782 822463 10005` (Stripe)                               |
| Discover         | `6011 1111 1111 1117` (Stripe)                             |

Sources: [stripe-testing](https://docs.stripe.com/testing),
[adyen-test-cards](https://docs.adyen.com/development-resources/testing/test-card-numbers).
Faker's `credit_card_number()` produces format-valid values but may
collide with a real card if the issuer's BIN happens to match; use the
processors' published test numbers instead.
