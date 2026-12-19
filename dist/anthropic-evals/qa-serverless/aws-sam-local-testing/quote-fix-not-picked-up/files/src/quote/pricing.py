from decimal import ROUND_UP, Decimal

RATES = {"domestic": Decimal("4.10"), "eu": Decimal("7.35"), "world": Decimal("12.80")}
PER_KG = Decimal("1.15")
STEP = Decimal("0.05")


def quote_total(weight_kg, zone):
    raw = RATES[zone] + PER_KG * Decimal(str(weight_kg))
    # QUO-311: carrier contract says totals round UP to the next 0.05.
    return (raw / STEP).quantize(Decimal("1"), rounding=ROUND_UP) * STEP
