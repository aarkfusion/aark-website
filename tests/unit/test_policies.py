"""Policy pages: present, generated from backend/business.json, linked and deployed.

Run: python3 tests/unit/test_policies.py
"""
import json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
os.chdir(ROOT)
B = json.load(open('backend/business.json'))
PAGES = ['terms.html', 'privacy.html', 'refund-policy.html', 'shipping-policy.html', 'contact.html']
failures = 0
def check(cond, label):
    global failures
    print(('  ✓ ' if cond else '  ✗ ') + label)
    failures += 0 if cond else 1

print('Policy pages')
for p in PAGES:
    html = open(p).read() if os.path.exists(p) else ''
    check(B['gstin'] in html and B['legal_name'] in html and 'Rahamathnagar' in html, f'{p}: seller name, GSTIN and address')
    check(B['grievance_officer']['email'] in html and '48 hours' in html, f'{p}: grievance officer with 48-hour acknowledgement')
    for href in re.findall(r'href="([a-z-]+\.html)"', html):
        check(os.path.exists(href), f'{p}: link to {href} exists') if href not in ('index.html',) else None
check('one month' in open('contact.html').read(), 'contact page: complaints resolved within one month')
check('Country of origin: India' in open('terms.html').read(), 'terms: country of origin')
check(re.match(r'^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$', B['gstin']) is not None, 'GSTIN format is valid')

deploy = open('.github/workflows/deploy-pages.yml').read()
check(all(p in deploy for p in PAGES), 'deploy workflow publishes every policy page')
idx, co = open('index.html').read(), open('checkout.html').read()
check(all(p in idx for p in ('terms.html', 'privacy.html', 'refund-policy.html', 'shipping-policy.html', 'contact.html')), 'site footer links every policy page')
check(B['gstin'] in idx and 'terms.html' in co and 'refund-policy.html' in co, 'footer shows GSTIN; checkout links Terms and Refunds')
check('Country of origin: India' in open('assets/js/app.js').read(), 'product pages show country of origin')

print(f"\n{'All policy tests passed' if not failures else f'{failures} policy test(s) FAILED'}")
sys.exit(1 if failures else 0)
