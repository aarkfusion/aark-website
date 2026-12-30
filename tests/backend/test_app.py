"""Backend unit tests — no network, no email, no GitHub (all mocked).

Run from the repo root:  python3 tests/backend/test_app.py
Needs the backend requirements:  pip install -r backend/requirements.txt
"""
import json, os, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'backend'))
import app as A  # noqa: E402

prices = json.load(open(os.path.join(ROOT, 'prices.json')))
failures = 0
def check(cond, label):
    global failures
    print(('  ✓ ' if cond else '  ✗ ') + label)
    failures += 0 if cond else 1

# Never touch the network
A._github_get_inventory = lambda: ({}, 'sha')
A.send_email = lambda *a, **k: None
A._deduct_inventory_for_order = lambda *a: (True, 'ok')
A._append_sales_log = lambda *a: (True, 'ok')
A._fetch_prices = lambda: prices

# Pick a real adult and kids SKU from the published prices
adult = next(s for s, r in prices.items() if 'M' in r)
kid = next(s for s, r in prices.items() if any(k.endswith('yr') for k in r))
kid_size = next(k for k in prices[kid] if k.endswith('yr'))
a_price, k_price = prices[adult]['M'], prices[kid][kid_size]

print('Price check')
sub = a_price + 2 * k_price
total = sub + (0 if sub >= A.SHIPPING_FREE_AT else A.SHIPPING_FLAT)
r = A.verify_order_prices([{'sku': adult, 'size': 'M', 'qty': 1, 'price': a_price},
                           {'sku': kid, 'size': kid_size, 'qty': 2, 'price': k_price}], str(total), prices)
check(r['checked'] and not r['issues'], f'honest order passes ({adult} + 2×{kid} = ₹{total})')
r = A.verify_order_prices([{'sku': adult, 'size': 'M', 'qty': 1, 'price': 10}], '80', prices)
check(len(r['issues']) == 2, 'tampered price and low total are both flagged')
r = A.verify_order_prices([{'sku': 'ZZ999', 'size': 'M', 'qty': 1, 'price': 500}], '570', prices)
check(any('not in the price list' in i for i in r['issues']), 'unknown SKU is flagged for a manual check')
A._github_get_inventory = lambda: ({adult: {'M': 1, 'price': a_price + 100}}, 'sha')
r = A.verify_order_prices([{'sku': adult, 'size': 'M', 'qty': 1, 'price': a_price + 100}], str(a_price + 100 + A.SHIPPING_FLAT), prices)
check(not r['issues'], 'admin-page price override is respected')
A._github_get_inventory = lambda: ({}, 'sha')

print('Owner email')
html = A.build_owner_email({'customer_name': 'T', 'order_id': 'X', 'order_total': '80', 'customer_email': 'a@b.c',
                            'customer_phone': '1', 'customer_address': 'x', 'order_items': 'i', 'utr_number': '1',
                            'date': 'd', '_price_check': A.verify_order_prices([{'sku': adult, 'size': 'M', 'qty': 1, 'price': 10}], '80', prices)})
check('Price check' in html, 'price warning appears in the owner email')

print('/place-order')
c = A.app.test_client()
order = {'order_id': 'T1', 'customer_name': 'T', 'customer_email': 'a@b.c', 'customer_phone': '1', 'customer_address': 'x',
         'order_items': 'i', 'order_total': '80', 'utr_number': '1', 'date': 'd',
         'cart_items': [{'sku': adult, 'size': 'M', 'qty': 1, 'price': 10}]}
resp = c.post('/place-order', json=order)
body = resp.get_json()
check(resp.status_code == 200 and body.get('success'), 'order is accepted even when the price check flags it')
check('Price check' not in json.dumps(body), 'price-check details are not sent back to the browser')
check(c.post('/place-order', json={}).status_code == 400, 'empty order is rejected')

# ── Online payments (Razorpay) ─────────────────────────────────────────────
import hmac, hashlib, threading
import razorpay_gateway as R

print('Razorpay helpers')
check(R.verify_payment_signature('order_1', 'pay_1', hmac.new(b'sec', b'order_1|pay_1', hashlib.sha256).hexdigest(), 'sec'),
      'valid payment signature is accepted')
check(not R.verify_payment_signature('order_1', 'pay_2', hmac.new(b'sec', b'order_1|pay_1', hashlib.sha256).hexdigest(), 'sec'),
      'signature for another payment is rejected')
check(not R.verify_payment_signature('order_1', 'pay_1', 'x', ''), 'no secret configured means nothing verifies')
body_raw = b'{"event":"order.paid"}'
check(R.verify_webhook_signature(body_raw, hmac.new(b'wh', body_raw, hashlib.sha256).hexdigest(), 'wh'), 'valid webhook signature is accepted')
check(not R.verify_webhook_signature(body_raw + b' ', hmac.new(b'wh', body_raw, hashlib.sha256).hexdigest(), 'wh'), 'tampered webhook body is rejected')

inv = {adult: {'M': 2, 'L': 0}, kid: {kid_size: 5}}
pc = R.price_cart([{'sku': adult, 'size': 'M', 'qty': 1, 'price': 1}, {'sku': kid, 'size': kid_size, 'qty': 2}],
                  prices, {}, inv, 70, 2999)
check(pc['ok'] and pc['subtotal'] == a_price + 2 * k_price, 'server prices the cart and ignores the browser price')
check(pc['total'] == pc['subtotal'] + (0 if pc['subtotal'] >= 2999 else 70), 'shipping is added by the server')
check(not R.price_cart([{'sku': adult, 'size': 'M', 'qty': 3}], prices, {}, inv, 70, 2999)['ok'], 'more than the stock is refused')
check(not R.price_cart([{'sku': adult, 'size': 'L', 'qty': 1}], prices, {}, inv, 70, 2999)['ok'], 'sold-out size is refused')
check(not R.price_cart([{'sku': adult, 'size': 'M', 'qty': 1}], prices, {}, {}, 70, 2999)['ok'], 'inquiry-only SKU (not in inventory) is refused')
check(not R.price_cart([{'sku': adult, 'size': 'M', 'qty': 0}], prices, {}, inv, 70, 2999)['ok'], 'zero quantity is refused')
check(not R.price_cart([], prices, {}, inv, 70, 2999)['ok'], 'empty cart is refused')
check(R.price_cart([{'sku': adult, 'size': 'M', 'qty': 1}], prices, {adult: 999}, inv, 70, 2999)['subtotal'] == 999,
      'admin price override wins')

print('Offer codes (server side)')
CDEFS = {
    'FLAT500':  {'label': '₹500 off', 'type': 'flat', 'value': 500, 'minSubtotal': 5000, 'until': '2099-01-01'},
    'TWO300':   {'label': '₹300 off', 'type': 'flat', 'value': 300, 'minSubtotal': 2500, 'minItems': 2, 'until': '2099-01-01'},
    'TEN':      {'label': '10% off', 'type': 'percent', 'value': 10, 'freeShipping': True, 'until': '2099-01-01'},
    'GONE':     {'label': 'expired', 'type': 'percent', 'value': 10, 'until': '2000-01-01'},
}
big = [{'sku': adult, 'size': 'M', 'qty': 2}]          # 2 x a_price
big_sub = 2 * a_price


def pc_with(code, items=None):
    return R.price_cart(items if items is not None else big, prices, {}, inv, 70, 2999,
                        coupon_code=code, coupon_defs=CDEFS)


nocode = pc_with('')
check(nocode['ok'] and nocode['discount'] == 0 and nocode['coupon'] == '',
      'no code: priced exactly as before, discount 0')

ten = pc_with('TEN')
check(ten['ok'] and ten['discount'] == round(big_sub * 0.10) and ten['shipping'] == 0,
      'a percentage code discounts and waives shipping on the server')
check(ten['total'] == big_sub - ten['discount'], 'server total is subtotal minus discount plus shipping')

# The whole point of server-side pricing: a code the server will not honour must STOP
# the order, never be silently dropped and the customer charged the full amount.
for bad, why in (('GONE', 'an expired code'), ('NOPE', 'an unknown code'),
                 ('FLAT500', 'a code whose minimum this cart misses')):
    r = pc_with(bad, [{'sku': kid, 'size': kid_size, 'qty': 1}])
    check(not r['ok'] and r['errors'], f'{why} stops the order instead of charging full price')

check(not pc_with('TWO300', [{'sku': adult, 'size': 'M', 'qty': 1}])['ok'],
      'a 2-piece code is refused on a single-piece cart')

# browser-supplied discounts are never trusted
sneaky = R.price_cart([{'sku': adult, 'size': 'M', 'qty': 2, 'price': 1}], prices, {}, inv, 70, 2999,
                      coupon_code='TEN', coupon_defs=CDEFS)
check(sneaky['subtotal'] == big_sub, 'the browser cannot set prices even when a code is applied')

# a discount on the invoice reduces the taxable value
import coupons as C
import gst as _gst
ap = C.apportion([{'sku': 'A', 'size': 'M', 'qty': 1, 'price': 2700},
                  {'sku': 'B', 'size': 'M', 'qty': 3, 'price': 1000}], 500)
check(abs(sum(l['price'] * l['qty'] for l in ap) - 5200) < 0.005,
      'apportioned lines add back to the discounted subtotal')
check(_gst.rate_for(2700) == 18 and _gst.rate_for(ap[0]['price']) == 5,
      'the GST slab follows the discounted price (CGST Act s.15(3)(a))')
g_full = _gst.breakdown([{'sku': 'A', 'size': 'M', 'qty': 2, 'price': 1170}], 0, 'Kerala')
g_disc = _gst.breakdown(C.apportion([{'sku': 'A', 'size': 'M', 'qty': 2, 'price': 1170}], 234), 0, 'Kerala')
check(g_disc['totals']['tax'] < g_full['totals']['tax'], 'a discount lowers the GST declared in the emails')

_c = {'name': 'A', 'email': 'a@b.co', 'phone': '9', 'address': 'x'}
ncoup = R.pack_notes('AARK-2', _c, [{'sku': adult, 'size': 'M', 'qty': 1, 'price': a_price}], 0, False, 234, 'TEN')
bcoup = R.unpack_notes(ncoup)
check(len(ncoup) <= 15 and bcoup['discount'] == 234 and bcoup['coupon'] == 'TEN',
      'the code and discount survive the round trip through Razorpay notes')
check(R.unpack_notes(R.pack_notes('A3', _c,
                                  [{'sku': adult, 'size': 'M', 'qty': 1, 'price': a_price}], 70, False))['discount'] == 0,
      'an order with no code carries no extra note keys')

lines = [{'sku': adult, 'size': 'M', 'qty': 1, 'price': a_price}] + \
        [{'sku': kid, 'size': kid_size, 'qty': 1, 'price': k_price}] * 30
cust = {'name': 'Asha | R', 'email': 'a@b.co', 'phone': '9876543210', 'address': 'Flat 2; Road ' + 'x' * 300}
notes = R.pack_notes('AARK-1', cust, lines, 70, False)
back = R.unpack_notes(notes)
check(len(notes) <= 15 and all(len(v) <= 256 for v in notes.values()), 'notes fit Razorpay limits (15 keys, 256 chars)')
check(back['lines'] == lines and back['shipping'] == 70 and back['order_id'] == 'AARK-1' and not back['test'],
      'a 31-line cart survives the round trip through notes')
check(back['address'].startswith('Flat 2, Road') and back['name'] == 'Asha / R', 'separators in customer text cannot break the cart')

print('Payment endpoints')
os.environ.update(RAZORPAY_KEY_ID='rzp_test_abc', RAZORPAY_KEY_SECRET='sec', RAZORPAY_WEBHOOK_SECRET='wh')
cfg = c.get('/payment-config').get_json()['razorpay']
check(cfg == {'enabled': True, 'key_id': 'rzp_test_abc', 'mode': 'test'}, 'config exposes only the public key and mode')

A._github_get_inventory = lambda: (inv, 'sha')
created = {}
def fake_create(amount, receipt, notes):
    created.update(amount=amount, receipt=receipt, notes=notes)
    return {'id': 'order_X', 'amount': amount * 100, 'receipt': receipt, 'notes': notes}
R.create_order = fake_create
customer = {'name': 'Asha', 'email': 'a@b.co', 'phone': '9876543210', 'address': '1 Road, Hyderabad, 500001'}
resp = c.post('/create-order', json={'customer': customer, 'cart_items': [{'sku': adult, 'size': 'M', 'qty': 1, 'price': 1}]})
co = resp.get_json()
exp_total = a_price + (0 if a_price >= A.SHIPPING_FREE_AT else A.SHIPPING_FLAT)
check(resp.status_code == 200 and co['total'] == exp_total and created['amount'] == exp_total,
      f'create-order charges the catalog price (₹{exp_total}), not the ₹1 sent by the browser')
check(co['order_id'].startswith('AARK-') and co['razorpay_order_id'] == 'order_X' and co['amount'] == exp_total * 100, 'response carries order IDs and paise')
check(c.post('/create-order', json={'customer': customer, 'cart_items': [{'sku': adult, 'size': 'M', 'qty': 9}]}).status_code == 409,
      'create-order refuses more than the stock')
check(c.post('/create-order', json={'customer': {**customer, 'email': ''}, 'cart_items': [{'sku': adult, 'size': 'M', 'qty': 1}]}).status_code == 400,
      'create-order needs the customer details')

# Fulfilment: count side effects; run background work inline
sent, deducted, logged = [], [], []
A.send_email = lambda to, subj, body: sent.append((to, subj, body))
A._deduct_inventory_for_order = lambda items, oid: (deducted.append(oid), (True, 'ok'))[1]
_log = set()
def fake_log(items, oid):
    if oid in _log: return True, 'duplicate'
    _log.add(oid); logged.append(oid); return True, 'ok'
A._append_sales_log = fake_log
A._fulfil_in_background = lambda o, p: A._fulfil_paid_order(o, p)

def order_entity(oid, mode):
    return {'id': 'order_' + oid, 'amount': exp_total * 100, 'receipt': oid,
            'notes': R.pack_notes(oid, customer, [{'sku': adult, 'size': 'M', 'qty': 1, 'price': a_price}],
                                  exp_total - a_price, mode == 'test')}
def payment_entity(oid, status='captured', amount=None):
    return {'id': 'pay_' + oid, 'order_id': 'order_' + oid, 'amount': amount or exp_total * 100,
            'currency': 'INR', 'status': status, 'method': 'upi', 'created_at': 1764662400}
orders, payments = {}, {}
R.fetch_order = lambda i: orders[i]
R.fetch_payment = lambda i: payments[i]
R.capture_payment = lambda i, amt: {**payments[i], 'status': 'captured'}
def sig(oid):
    return hmac.new(b'sec', f'order_{oid}|pay_{oid}'.encode(), hashlib.sha256).hexdigest()
def verify(oid):
    return c.post('/verify-payment', json={'razorpay_order_id': 'order_' + oid, 'razorpay_payment_id': 'pay_' + oid,
                                           'razorpay_signature': sig(oid)})

orders['order_L1'], payments['pay_L1'] = order_entity('AARK-L1', 'live'), payment_entity('L1')
orders['order_L1']['id'], orders['order_L1']['notes']['aark_order'] = 'order_L1', 'AARK-L1'
r = verify('L1')
check(r.status_code == 200 and r.get_json()['order_id'] == 'AARK-L1', 'genuine payment is verified')
check(deducted == ['AARK-L1'] and logged == ['AARK-L1'] and len(sent) == 2, 'live order: stock deducted, sale logged, 2 emails sent')
owner_html = sent[0][2]
check('Paid online and confirmed by Razorpay' in owner_html and 'pay_L1' in owner_html and 'Send Processing Email' not in owner_html,
      'owner email says the payment is confirmed (no manual UTR step)')
check('Payment Confirmed' in sent[1][1] and 'Your payment is confirmed' in sent[1][2], 'customer email confirms the payment')

wh_body = json.dumps({'event': 'order.paid', 'payload': {'payment': {'entity': payments['pay_L1']}}}).encode()
r = c.post('/razorpay-webhook', data=wh_body, headers={'X-Razorpay-Signature': hmac.new(b'wh', wh_body, hashlib.sha256).hexdigest(),
                                                         'Content-Type': 'application/json'})
check(r.status_code == 200 and deducted == ['AARK-L1'] and len(sent) == 2, 'webhook after verify does not fulfil the order twice')
A._fulfilled.clear()
check(A._fulfil_paid_order(orders['order_L1'], payments['pay_L1']) == 'duplicate' and len(sent) == 2,
      'sales-log claim stops a second worker from fulfilling it again')

r = c.post('/razorpay-webhook', data=wh_body, headers={'X-Razorpay-Signature': 'forged', 'Content-Type': 'application/json'})
check(r.status_code == 400, 'webhook with a forged signature is rejected')

orders['order_W1'], payments['pay_W1'] = order_entity('AARK-W1', 'live'), payment_entity('W1')
orders['order_W1']['id'] = 'order_W1'
wb = json.dumps({'event': 'order.paid', 'payload': {'payment': {'entity': payments['pay_W1']}}}).encode()
c.post('/razorpay-webhook', data=wb, headers={'X-Razorpay-Signature': hmac.new(b'wh', wb, hashlib.sha256).hexdigest(), 'Content-Type': 'application/json'})
check('AARK-W1' in deducted, 'webhook alone completes an order when the customer closed the page')

orders['order_T1'], payments['pay_T1'] = order_entity('AARK-T1', 'test'), payment_entity('T1')
orders['order_T1']['id'] = 'order_T1'
n = len(sent)
verify('T1')
check('AARK-T1' not in deducted and 'AARK-T1' not in logged, 'test-mode payment never touches stock or the sales log')
check(len(sent) == n + 2 and all(s[1].startswith('[TEST]') for s in sent[n:]), 'test-mode emails are marked [TEST]')

orders['order_U1'], payments['pay_U1'] = order_entity('AARK-U1', 'live'), payment_entity('U1', amount=100)
orders['order_U1']['id'] = 'order_U1'
check(verify('U1').status_code == 400 and 'AARK-U1' not in deducted, 'underpaid payment is rejected')
orders['order_A1'], payments['pay_A1'] = order_entity('AARK-A1', 'live'), payment_entity('A1', status='authorized')
orders['order_A1']['id'] = 'order_A1'
check(verify('A1').status_code == 200 and 'AARK-A1' in deducted, 'authorized-only payment is captured, then fulfilled')
bad = c.post('/verify-payment', json={'razorpay_order_id': 'order_L1', 'razorpay_payment_id': 'pay_L1', 'razorpay_signature': 'nope'})
check(bad.status_code == 400, 'verify with a bad signature is rejected')
for k in ('RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET'):
    os.environ.pop(k)
check(c.get('/payment-config').get_json()['razorpay']['enabled'] is False, 'without keys, online payment stays off')
check(c.post('/create-order', json={}).status_code == 503, 'create-order is unavailable without keys')

# ── GST ─────────────────────────────────────────────────────────────────────
import gst as G
print('GST')
check([G.rate_for(p) for p in (1570, 2470, 2625, 2626, 2770, 2970, 5970)] == [5, 5, 5, 18, 18, 18, 18],
      'per-piece slab: 5% up to ₹2,625 incl. GST (₹2,500 taxable), 18% above')
biz = {'gstin': '', 'state': 'Telangana'}
b = G.breakdown([{'sku': 'A', 'size': 'M', 'qty': 2, 'price': 2100}], 0, 'Telangana', biz)
check(b['intra'] and b['totals']['taxable'] == 4000 and b['totals']['cgst'] == 100 and b['totals']['sgst'] == 100 and b['totals']['igst'] == 0,
      'Telangana customer: ₹4,200 incl. → ₹4,000 taxable + CGST ₹100 + SGST ₹100')
b = G.breakdown([{'sku': 'A', 'size': 'M', 'qty': 1, 'price': 2950}], 70, 'Karnataka', biz)
check(not b['intra'] and b['totals']['igst'] == round(2950 - 2950 / 1.18, 2) + round(70 - 70 / 1.18, 2) and b['shipping']['rate'] == 18,
      'other state: IGST; shipping taxed at the goods rate')
b = G.breakdown([{'sku': 'A', 'size': 'M', 'qty': 1, 'price': 1970}, {'sku': 'B', 'size': 'M', 'qty': 1, 'price': 3970}], 70, 'Delhi (NCT)', biz)
check(set(b['by_rate']) == {5, 18} and b['shipping']['rate'] == 18 and b['place_of_supply'] == 'Delhi',
      'mixed order: both slabs, shipping at the highest rate, "Delhi (NCT)" understood')
check(abs(b['totals']['taxable'] + b['totals']['tax'] - b['totals']['amount']) < 0.011, 'taxable + GST adds back to the amount paid')
check(G.seller_state({'gstin': '29ABCDE1234F1Z5', 'state': 'Telangana'}) == 'Karnataka', 'GSTIN state code wins over the state field')
check(G.seller_state() == 'Telangana', 'business.json seller state is Telangana')
h = G.summary_html(G.breakdown([{'sku': 'A', 'size': 'M', 'qty': 1, 'price': 2100}], 70, 'Telangana', biz), biz)
check('CGST' in h and 'SGST' in h and 'IGST' not in h and 'All prices include GST' in h, 'email GST summary shows CGST + SGST for same-state orders')
check('GST summary' in sent[0][2] and 'GST summary' in sent[1][2], 'online-order emails (owner + customer) include the GST summary')
sent.clear()
c.post('/place-order', json={**order, 'customer_state': 'Kerala', 'order_total': str(a_price + A.SHIPPING_FLAT),
                              'cart_items': [{'sku': adult, 'size': 'M', 'qty': 1, 'price': a_price}]})
check(sent and all('GST summary' in x[2] and 'IGST' in x[2] for x in sent), 'UPI-order emails include GST (IGST for Kerala)')

print(f"\n{'All backend tests passed' if not failures else f'{failures} backend test(s) FAILED'}")
sys.exit(1 if failures else 0)
