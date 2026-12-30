"""Offer codes for AARK orders. Mirrors the coupon half of assets/js/pricing.js.

Definitions come from the published coupons.json (next to prices.json), so codes
and dates change with a push to main and need no deploy of this server.

The browser works out a discount only to show it. This module is what decides
what the customer is actually charged: /create-order re-checks the code and
re-prices the cart here before the Razorpay order is created.

A discount shown on the invoice reduces the taxable value (CGST Act s.15(3)(a)),
so apportion() spreads an order-level discount across the lines; gst.breakdown()
is then handed the discounted prices and judges each piece's slab on them.
"""
import datetime
import math

# JS Math.round is half-up; Python's round() is half-even. Keep them in step.
def _round_half_up(x):
    return int(math.floor(float(x) + 0.5))


def ist_today(now=None):
    """Offers are dated in the seller's timezone, not the server's."""
    n = now or datetime.datetime.now(datetime.timezone.utc)
    return (n + datetime.timedelta(hours=5, minutes=30)).strftime('%Y-%m-%d')


def pieces(lines):
    return sum(int(l.get('qty') or 0) for l in (lines or []))


def subtotal_of(lines):
    return sum(float(l.get('price') or 0) * int(l.get('qty') or 0) for l in (lines or []))


def discount_for(defn, subtotal):
    """Whole rupees, capped by maxDiscount (if set) and never more than the subtotal."""
    if not defn:
        return 0
    if defn.get('type') == 'percent':
        raw = _round_half_up(float(subtotal or 0) * float(defn.get('value') or 0) / 100)
    else:
        raw = _round_half_up(float(defn.get('value') or 0))
    if defn.get('maxDiscount'):
        raw = min(raw, int(float(defn['maxDiscount'])))
    return max(0, min(raw, int(math.floor(float(subtotal or 0)))))


def check(raw_code, lines, coupons, today=None):
    """-> {'ok','code','def','discount','free_shipping','error'}"""
    code = str(raw_code or '').strip().upper()
    out = {'ok': False, 'code': code, 'def': None, 'discount': 0, 'free_shipping': False, 'error': ''}
    if not code:
        return out                                   # no code is not an error
    defn = (coupons or {}).get(code)
    if not defn:
        out['error'] = f'{code} is not a valid code.'
        return out

    day = today or ist_today()
    if defn.get('from') and day < defn['from']:
        out['error'] = f'{code} is not active yet.'
        return out
    if defn.get('until') and day > defn['until']:
        out['error'] = f"{code} expired on {defn['until']}."
        return out

    sub = subtotal_of(lines)
    if defn.get('minItems') and pieces(lines) < int(defn['minItems']):
        out['error'] = f"{code} needs at least {int(defn['minItems'])} pieces in your bag."
        return out
    if defn.get('minSubtotal') and sub < float(defn['minSubtotal']):
        out['error'] = f"{code} applies to orders of Rs.{int(defn['minSubtotal']):,} or more."
        return out

    out['def'] = defn
    out['discount'] = discount_for(defn, sub)
    out['free_shipping'] = bool(defn.get('freeShipping'))
    out['ok'] = out['discount'] > 0 or out['free_shipping']
    if not out['ok']:
        out['error'] = f'{code} gives nothing on this order.'
    return out


def apportion(lines, discount):
    """Spread an order-level discount across the lines, in paise, so the parts add
    up to it exactly. Returns copies carrying the discounted unit price."""
    out = [dict(l) for l in (lines or [])]
    sub = subtotal_of(out)
    d = max(0.0, min(float(discount or 0), sub))
    if not d or not sub:
        return out
    cuts = [_round_half_up(d * 100 * (float(l.get('price') or 0) * int(l.get('qty') or 0)) / sub) for l in out]
    drift = _round_half_up(d * 100) - sum(cuts)
    if drift:
        big = max(range(len(out)), key=lambda n: float(out[n].get('price') or 0) * int(out[n].get('qty') or 0))
        cuts[big] += drift
    for n, l in enumerate(out):
        qty = int(l.get('qty') or 1) or 1
        l['price'] = max(0.0, (float(l.get('price') or 0) * qty * 100 - cuts[n]) / 100 / qty)
    return out
