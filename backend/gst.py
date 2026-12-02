"""GST for AARK orders (India, apparel). Mirrors assets/js/pricing.js.

Rules (from 22 Sep 2025), per piece:
  * taxable value up to Rs.2,500 -> 5%; above Rs.2,500 -> 18%.
  * Site prices are GST-inclusive, so taxable value = price / (1 + rate).
    With 5%: price <= Rs.2,625 -> 5%; otherwise 18%.
  * Shipping charged with the goods is a composite supply taxed at the goods'
    rate; when an order mixes slabs the highest rate is used.
  * Seller and customer in the same state -> CGST + SGST (half each);
    different states -> IGST.

Seller details come from backend/business.json (GSTIN, state). The GSTIN's
first two digits are the state code and win over the "state" field.
"""
import json
import os

LOW_RATE, HIGH_RATE, PIECE_LIMIT = 5, 18, 2500

# GST state codes
STATE_CODES = {
    'Jammu and Kashmir': '01', 'Himachal Pradesh': '02', 'Punjab': '03', 'Chandigarh': '04',
    'Uttarakhand': '05', 'Haryana': '06', 'Delhi': '07', 'Rajasthan': '08', 'Uttar Pradesh': '09',
    'Bihar': '10', 'Sikkim': '11', 'Arunachal Pradesh': '12', 'Nagaland': '13', 'Manipur': '14',
    'Mizoram': '15', 'Tripura': '16', 'Meghalaya': '17', 'Assam': '18', 'West Bengal': '19',
    'Jharkhand': '20', 'Odisha': '21', 'Chhattisgarh': '22', 'Madhya Pradesh': '23', 'Gujarat': '24',
    'Dadra and Nagar Haveli and Daman and Diu': '26', 'Maharashtra': '27', 'Karnataka': '29',
    'Goa': '30', 'Lakshadweep': '31', 'Kerala': '32', 'Tamil Nadu': '33', 'Puducherry': '34',
    'Andaman and Nicobar Islands': '35', 'Telangana': '36', 'Andhra Pradesh': '37', 'Ladakh': '38',
}
_ALIASES = {'orissa': 'Odisha', 'pondicherry': 'Puducherry', 'new delhi': 'Delhi', 'delhi (nct)': 'Delhi', 'nct of delhi': 'Delhi',
            'jammu & kashmir': 'Jammu and Kashmir', 'andaman & nicobar islands': 'Andaman and Nicobar Islands',
            'daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
            'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu'}
_CODE_TO_STATE = {v: k for k, v in STATE_CODES.items()}

BUSINESS_PATH = os.path.join(os.path.dirname(__file__), 'business.json')


def load_business():
    try:
        with open(BUSINESS_PATH) as f:
            return json.load(f)
    except Exception:
        return {}


def normalize_state(name):
    s = ' '.join(str(name or '').split())
    if not s:
        return ''
    for known in STATE_CODES:
        if known.lower() == s.lower():
            return known
    return _ALIASES.get(s.lower(), s)


def seller_state(business=None):
    b = business if business is not None else load_business()
    gstin = str(b.get('gstin') or '').strip().upper()
    if len(gstin) >= 2 and gstin[:2] in _CODE_TO_STATE:
        return _CODE_TO_STATE[gstin[:2]]
    return normalize_state(b.get('state'))


def rate_for(unit_price):
    return LOW_RATE if float(unit_price) * 100 / (100 + LOW_RATE) <= PIECE_LIMIT else HIGH_RATE


def _r2(x):
    return round(x + 1e-9, 2)


def _split(amount, rate, intra):
    taxable = _r2(amount * 100 / (100 + rate))
    tax = _r2(amount - taxable)
    if intra:
        cgst = _r2(tax / 2)
        return {'taxable': taxable, 'tax': tax, 'cgst': cgst, 'sgst': _r2(tax - cgst), 'igst': 0.0}
    return {'taxable': taxable, 'tax': tax, 'cgst': 0.0, 'sgst': 0.0, 'igst': tax}


def breakdown(lines, shipping, customer_state, business=None):
    """lines: [{'sku','size','qty','price'}] with GST-inclusive unit prices.

    Returns {'intra', 'seller_state', 'place_of_supply', 'lines': [...], 'shipping': {...}|None,
             'by_rate': {rate: {...}}, 'totals': {...}}.
    """
    s_state = seller_state(business)
    pos = normalize_state(customer_state)
    intra = bool(s_state) and pos == s_state
    out_lines, by_rate, top = [], {}, 0

    def add(rate, part):
        agg = by_rate.setdefault(rate, {'taxable': 0.0, 'tax': 0.0, 'cgst': 0.0, 'sgst': 0.0, 'igst': 0.0})
        for k in agg:
            agg[k] = _r2(agg[k] + part[k])

    for l in lines or []:
        qty, price = int(l.get('qty') or 0), float(l.get('price') or 0)
        rate = rate_for(price)
        top = max(top, rate)
        part = _split(price * qty, rate, intra)
        out_lines.append({**l, 'rate': rate, 'amount': _r2(price * qty), **part})
        add(rate, part)

    ship = None
    if shipping and top:
        ship = {'rate': top, 'amount': float(shipping), **_split(float(shipping), top, intra)}
        add(top, ship)

    totals = {'taxable': 0.0, 'tax': 0.0, 'cgst': 0.0, 'sgst': 0.0, 'igst': 0.0}
    for agg in by_rate.values():
        for k in totals:
            totals[k] = _r2(totals[k] + agg[k])
    totals['amount'] = _r2(sum(l['amount'] for l in out_lines) + (ship['amount'] if ship else 0))
    return {'intra': intra, 'seller_state': s_state, 'place_of_supply': pos, 'lines': out_lines,
            'shipping': ship, 'by_rate': by_rate, 'totals': totals}


def _inr(x):
    s = f'{x:,.2f}'
    return '&#8377;' + (s[:-3] if s.endswith('.00') else s)


def summary_html(gst, business=None):
    """GST summary block for order emails (prices are GST-inclusive)."""
    b = business if business is not None else load_business()
    if not gst or not gst.get('lines'):
        return ''
    td = 'style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right;"'
    th = 'style="padding:6px 8px;border-bottom:2px solid #A37E2C;text-align:right;font-weight:bold;color:#008080;"'
    if gst['intra']:
        head = f'<th {th}>CGST</th><th {th}>SGST</th>'
    else:
        head = f'<th {th}>IGST</th>'
    rows = ''
    for rate in sorted(gst['by_rate']):
        a = gst['by_rate'][rate]
        label = f'GST {rate}%' + (f' (CGST {rate / 2:g}% + SGST {rate / 2:g}%)' if gst['intra'] else ' (IGST)')
        cells = (f'<td {td}>{_inr(a["cgst"])}</td><td {td}>{_inr(a["sgst"])}</td>' if gst['intra']
                 else f'<td {td}>{_inr(a["igst"])}</td>')
        rows += f'<tr><td style="padding:6px 8px;border-bottom:1px solid #eee;">{label}</td><td {td}>{_inr(a["taxable"])}</td>{cells}</tr>'
    t = gst['totals']
    tot_cells = (f'<td {td}><b>{_inr(t["cgst"])}</b></td><td {td}><b>{_inr(t["sgst"])}</b></td>' if gst['intra']
                 else f'<td {td}><b>{_inr(t["igst"])}</b></td>')
    gstin = str(b.get('gstin') or '').strip()
    trade, legal = b.get('trade_name') or 'AARK', b.get('legal_name') or ''
    seller = f"Sold by {trade}" + (f' ({legal})' if legal and legal != trade else '') + (f' &middot; GSTIN {gstin}' if gstin else '')
    pos = gst.get('place_of_supply') or 'not given'
    return f"""
    <h3 style="color: #008080; margin-top: 24px;">GST summary</h3>
    <table style="width:100%;border-collapse:collapse;font-size:13px;color:#333;">
      <tr><th style="padding:6px 8px;border-bottom:2px solid #A37E2C;text-align:left;color:#008080;">Rate</th><th {th}>Taxable value</th>{head}</tr>
      {rows}
      <tr><td style="padding:6px 8px;"><b>Total</b></td><td {td}><b>{_inr(t["taxable"])}</b></td>{tot_cells}</tr>
    </table>
    <p style="margin:8px 0 0;font-size:12px;color:#666;">All prices include GST (total GST {_inr(t["tax"])}). Place of supply: {pos}. {seller}.</p>"""
