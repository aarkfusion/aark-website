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

print(f"\n{'All backend tests passed' if not failures else f'{failures} backend test(s) FAILED'}")
sys.exit(1 if failures else 0)
