"""Razorpay integration helpers — no Flask here, so everything is unit-testable.

Design (no database):
  * The server prices the cart itself (prices.json + admin overrides + shipping)
    and checks stock before creating a Razorpay order. The browser never sets
    the amount.
  * Everything needed to fulfil the order (customer details, cart) is stored in
    the Razorpay order's `notes`. Razorpay is the record of the order, so the
    verify call and the webhook can both rebuild it after a restart.
  * Secrets come only from environment variables (Render):
      RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET
"""
import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone

import requests

import coupons

API = 'https://api.razorpay.com/v1'
MAX_CART_LINES = 40
NOTE_LIMIT = 256          # Razorpay: max 256 chars per note value
MAX_NOTES = 15            # Razorpay: max 15 note keys
IST = timezone(timedelta(hours=5, minutes=30))


def key_id():
    return os.getenv('RAZORPAY_KEY_ID', '').strip()


def key_secret():
    return os.getenv('RAZORPAY_KEY_SECRET', '').strip()


def webhook_secret():
    return os.getenv('RAZORPAY_WEBHOOK_SECRET', '').strip()


def is_configured():
    return bool(key_id() and key_secret())


def mode():
    """'live' for rzp_live_ keys, otherwise 'test'."""
    return 'live' if key_id().startswith('rzp_live_') else 'test'


def public_config():
    return {'enabled': is_configured(), 'key_id': key_id() if is_configured() else '', 'mode': mode()}


# ── Signatures ─────────────────────────────────────────────────────────────

def _hmac(secret, message):
    return hmac.new(secret.encode(), message.encode() if isinstance(message, str) else message,
                    hashlib.sha256).hexdigest()


def verify_payment_signature(rzp_order_id, rzp_payment_id, signature, secret=None):
    secret = secret if secret is not None else key_secret()
    if not (secret and rzp_order_id and rzp_payment_id and signature):
        return False
    return hmac.compare_digest(_hmac(secret, f'{rzp_order_id}|{rzp_payment_id}'), str(signature))


def verify_webhook_signature(raw_body, signature, secret=None):
    secret = secret if secret is not None else webhook_secret()
    if not (secret and signature):
        return False
    return hmac.compare_digest(_hmac(secret, raw_body), str(signature))


# ── Order IDs ──────────────────────────────────────────────────────────────

def new_order_id(now=None):
    now = now or datetime.now(IST)
    return f"AARK-{now.strftime('%Y%m%d')}-{secrets.randbelow(900000) + 100000}"


# ── Pricing and stock (server is the source of truth) ─────────────────────

def price_cart(cart_items, prices, overrides, inventory, shipping_flat, shipping_free_at,
               coupon_code='', coupon_defs=None):
    """Price a cart from the catalog and check stock.

    cart_items: [{'sku', 'size', 'qty'}]  (any 'price' sent by the browser is ignored)
    coupon_code: an offer code to apply; re-checked here, never trusted from the browser.
    Returns {'ok': bool, 'errors': [str], 'lines': [{sku,size,qty,price}],
             'subtotal', 'discount', 'coupon', 'shipping', 'total'}.
    """
    out = {'ok': False, 'errors': [], 'lines': [], 'subtotal': 0, 'discount': 0,
           'coupon': '', 'shipping': 0, 'total': 0}
    if not isinstance(cart_items, list) or not cart_items:
        out['errors'].append('Your cart is empty.')
        return out
    if len(cart_items) > MAX_CART_LINES:
        out['errors'].append(f'Please split orders larger than {MAX_CART_LINES} lines.')
        return out

    merged = {}
    for item in cart_items:
        item = item or {}
        sku, size = str(item.get('sku') or '').strip(), str(item.get('size') or '').strip()
        try:
            qty = int(item.get('qty'))
        except (TypeError, ValueError):
            qty = 0
        if not sku or not size or qty < 1 or qty > 20:
            out['errors'].append(f'{sku or "An item"}: invalid size or quantity.')
            continue
        merged[(sku, size)] = merged.get((sku, size), 0) + qty

    for (sku, size), qty in merged.items():
        row = prices.get(sku) if isinstance(prices, dict) else None
        price = overrides.get(sku) if sku in overrides else (row.get(size) if isinstance(row, dict) else None)
        if price is None:
            out['errors'].append(f'{sku} ({size}) is not available to buy online.')
            continue
        stock_row = inventory.get(sku) if isinstance(inventory, dict) else None
        stock = stock_row.get(size) if isinstance(stock_row, dict) else None
        if not isinstance(stock, (int, float)):
            out['errors'].append(f'{sku} ({size}) is not available to buy online.')
            continue
        if qty > stock:
            out['errors'].append(f'{sku} ({size}): only {int(stock)} left.' if stock > 0 else f'{sku} ({size}) has just sold out.')
            continue
        out['lines'].append({'sku': sku, 'size': size, 'qty': qty, 'price': int(price)})
        out['subtotal'] += int(price) * qty

    if out['errors']:
        return out

    # The offer code is judged here, on the server's own prices. If the browser sent
    # a code this server won't honour (expired overnight, cart changed, unknown code),
    # the order is stopped rather than quietly charged at full price - the customer
    # must never be charged more than the page showed them.
    chk = coupons.check(coupon_code, out['lines'], coupon_defs or {})
    if coupon_code and not chk['ok']:
        out['errors'].append(chk['error'] or 'That offer code cannot be used on this order.')
        return out
    out['coupon'] = chk['code'] if chk['ok'] else ''
    out['discount'] = chk['discount'] if chk['ok'] else 0

    # Free-shipping threshold is judged on the subtotal BEFORE the discount, so
    # applying a code can never make the shipping charge reappear.
    free_ship = (chk['ok'] and chk['free_shipping']) or out['subtotal'] >= shipping_free_at
    out['shipping'] = 0 if free_ship else shipping_flat
    out['total'] = out['subtotal'] - out['discount'] + out['shipping']
    out['ok'] = out['total'] > 0
    return out


# ── Notes: pack the order into Razorpay notes and back ────────────────────

def _chunks(text, prefix, max_chunks):
    parts = [text[i:i + NOTE_LIMIT] for i in range(0, len(text), NOTE_LIMIT)] or ['']
    if len(parts) > max_chunks:
        raise ValueError(f'{prefix} is too long to store')
    return {(prefix if i == 0 else f'{prefix}_{i + 1}'): p for i, p in enumerate(parts)}


def _clean(s, limit=None):
    s = ' '.join(str(s or '').replace('|', '/').replace(';', ',').split())
    return s[:limit] if limit else s


def pack_notes(order_id, customer, lines, shipping, test_mode, discount=0, coupon=''):
    cart = ';'.join(f"{l['sku']}|{l['size']}|{l['qty']}|{l['price']}" for l in lines)
    notes = {
        'aark_order': order_id,
        'name': _clean(customer.get('name'), 120),
        'email': _clean(customer.get('email'), 120),
        'phone': _clean(customer.get('phone'), 20),
        'state': _clean(customer.get('state'), 60),
        'ship': str(shipping),
        'mode': 'test' if test_mode else 'live',
    }
    # only carried when a code was used, so ordinary orders keep the room they had
    if discount or coupon:
        notes['disc'] = str(int(discount or 0))
        notes['code'] = _clean(coupon, 40)
    notes.update(_chunks(_clean(customer.get('address'), 500), 'addr', 2))
    notes.update(_chunks(cart, 'cart', MAX_NOTES - len(notes)))
    return notes


def _joined(notes, prefix):
    out, i = notes.get(prefix, ''), 2
    while f'{prefix}_{i}' in notes:
        out += notes[f'{prefix}_{i}']
        i += 1
    return out


def unpack_notes(notes):
    notes = notes or {}
    lines = []
    for part in filter(None, _joined(notes, 'cart').split(';')):
        sku, size, qty, price = part.split('|')
        lines.append({'sku': sku, 'size': size, 'qty': int(qty), 'price': int(price)})
    return {
        'order_id': notes.get('aark_order', ''),
        'name': notes.get('name', ''),
        'email': notes.get('email', ''),
        'phone': notes.get('phone', ''),
        'address': _joined(notes, 'addr'),
        'state': notes.get('state', ''),
        'shipping': int(notes.get('ship') or 0),
        'discount': int(notes.get('disc') or 0),
        'coupon': notes.get('code', ''),
        'test': notes.get('mode') == 'test',
        'lines': lines,
    }


# ── Razorpay REST API ──────────────────────────────────────────────────────

def _auth():
    return (key_id(), key_secret())


def create_order(amount_rupees, receipt, notes):
    r = requests.post(f'{API}/orders', auth=_auth(), timeout=15, json={
        'amount': int(amount_rupees) * 100, 'currency': 'INR', 'receipt': receipt[:40], 'notes': notes,
    })
    r.raise_for_status()
    return r.json()


def fetch_order(rzp_order_id):
    r = requests.get(f'{API}/orders/{rzp_order_id}', auth=_auth(), timeout=15)
    r.raise_for_status()
    return r.json()


def fetch_payment(rzp_payment_id):
    r = requests.get(f'{API}/payments/{rzp_payment_id}', auth=_auth(), timeout=15)
    r.raise_for_status()
    return r.json()


def capture_payment(rzp_payment_id, amount_paise):
    r = requests.post(f'{API}/payments/{rzp_payment_id}/capture', auth=_auth(), timeout=15,
                      json={'amount': int(amount_paise), 'currency': 'INR'})
    r.raise_for_status()
    return r.json()


def confirm_payment(rzp_order, payment):
    """Check that a payment really paid this order in full; capture it if needed.

    Returns (ok, detail, payment).
    """
    if payment.get('order_id') != rzp_order.get('id'):
        return False, 'payment does not belong to this order', payment
    if int(payment.get('amount') or 0) != int(rzp_order.get('amount') or -1) or payment.get('currency') != 'INR':
        return False, 'payment amount does not match the order', payment
    status = payment.get('status')
    if status == 'authorized':
        payment = capture_payment(payment['id'], payment['amount'])
        status = payment.get('status')
    if status != 'captured':
        return False, f'payment status is {status}', payment
    return True, 'ok', payment
