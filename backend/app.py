from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import smtplib
import os
import base64
import json
import secrets
import threading
import html as _html
import requests
import razorpay_gateway as rzp
import gst
import coupons
from email.mime.multipart import MIMEMultipart
from email.utils import formataddr
from email.mime.text import MIMEText
from datetime import datetime

load_dotenv()
app = Flask(__name__)
CORS(app)

GMAIL_ADDRESS = os.getenv('GMAIL_ADDRESS')
GMAIL_APP_PASSWORD = os.getenv('GMAIL_APP_PASSWORD')
OWNER_EMAIL = os.getenv('OWNER_EMAIL')

# Outbound mail. Defaults reproduce the original hardcoded Gmail behaviour, so
# leaving these unset changes nothing. They exist because some hosts block the
# standard SMTP ports outbound (DigitalOcean blocks 25/465/587 on every droplet;
# AWS and GCP block only 25), which would otherwise silence every order email.
# Port 465 uses implicit TLS; any other port uses STARTTLS, which covers the
# 587 and 2525 submission ports that transactional providers offer.
SMTP_HOST     = os.getenv('SMTP_HOST', 'smtp.gmail.com')
SMTP_PORT     = int(os.getenv('SMTP_PORT', '465'))
SMTP_USER     = os.getenv('SMTP_USER') or GMAIL_ADDRESS
SMTP_PASSWORD = os.getenv('SMTP_PASSWORD') or GMAIL_APP_PASSWORD
MAIL_FROM     = os.getenv('MAIL_FROM') or GMAIL_ADDRESS
SMTP_TIMEOUT  = int(os.getenv('SMTP_TIMEOUT', '30'))
# Display name on the From header, e.g. AARK <orders@aarkfusion.com>. Unset
# leaves the bare address, which is what the site sent before.
MAIL_FROM_NAME = os.getenv('MAIL_FROM_NAME', '')
# Where replies go. Defaults to the owner, which matters once MAIL_FROM is an
# address with no mailbox behind it (sending through a relay as
# orders@<domain> works without one, but replies to it would bounce).
MAIL_REPLY_TO = os.getenv('MAIL_REPLY_TO') or OWNER_EMAIL

# Admin inventory editor — gated by ADMIN_PASSWORD. Commits inventory.json
# to GitHub on save so GitHub Pages republishes the live site.
ADMIN_PASSWORD = os.getenv('ADMIN_PASSWORD')
GITHUB_TOKEN   = os.getenv('GITHUB_TOKEN')
GITHUB_REPO    = os.getenv('GITHUB_REPO', 'aarkfusion/aark-website')
GITHUB_BRANCH  = os.getenv('GITHUB_BRANCH', 'main')
INVENTORY_PATH = 'inventory.json'
SALES_LOG_PATH = 'data/sales-log.json'

# Server-side price check. tools/sync-catalog.mjs publishes prices.json next to
# inventory.json ({sku: {size: price}}); every order is re-priced against it and
# any mismatch is flagged in the owner email. Orders are never blocked by this.
PRICES_URL       = os.getenv('PRICES_URL', 'https://aarkfusion.com/prices.json')
# Offer codes, published next to prices.json and fetched per order, so codes and
# dates change with a push to main - this server needs no redeploy for them.
COUPONS_URL      = os.getenv('COUPONS_URL', 'https://aarkfusion.com/coupons.json')
SHIPPING_FLAT    = int(os.getenv('SHIPPING_FLAT', '70'))
SHIPPING_FREE_AT = int(os.getenv('SHIPPING_FREE_AT', '2999'))


def _smtp_connect():
    """Open an authenticated SMTP session against the configured relay."""
    if SMTP_PORT == 465:
        server = smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, timeout=SMTP_TIMEOUT)
    else:
        server = smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=SMTP_TIMEOUT)
        server.ehlo()
        server.starttls()
        server.ehlo()
    server.login(SMTP_USER, SMTP_PASSWORD)
    return server


def send_email(to_email, subject, html_body):
    msg = MIMEMultipart('alternative')
    msg['Subject'] = subject
    msg['From'] = formataddr((MAIL_FROM_NAME, MAIL_FROM)) if MAIL_FROM_NAME else MAIL_FROM
    msg['To'] = to_email
    if MAIL_REPLY_TO:
        msg['Reply-To'] = MAIL_REPLY_TO
    msg.attach(MIMEText(html_body, 'html'))
    with _smtp_connect() as server:
        server.sendmail(MAIL_FROM, to_email, msg.as_string())


def _fetch_prices():
    r = requests.get(PRICES_URL, timeout=10, headers={'Cache-Control': 'no-cache'})
    r.raise_for_status()
    return r.json()


def _fetch_coupons():
    """Offer-code definitions. Never fatal: if they can't be loaded, no code applies
    and the customer is charged full price rather than the order failing."""
    try:
        r = requests.get(COUPONS_URL, timeout=10, headers={'Cache-Control': 'no-cache'})
        r.raise_for_status()
        data = r.json()
        return data.get('coupons', data) if isinstance(data, dict) else {}
    except Exception as e:
        print(f'WARNING could not load coupons.json: {e}')
        return {}


def verify_order_prices(cart_items, order_total, prices=None, discount=0, free_shipping=False):
    """Re-price the order from the published catalog.

    discount/free_shipping describe an offer code already validated by the caller, so
    a discounted order isn't flagged as underpaid.

    Returns {'checked': bool, 'issues': [str], 'expected_total': int|None}.
    Never raises — a failure to check is reported as an issue, not an error.
    """
    result = {'checked': False, 'issues': [], 'expected_total': None}
    if not isinstance(cart_items, list) or not cart_items:
        result['issues'].append('No itemised cart was sent, so prices could not be checked.')
        return result
    try:
        prices = prices if prices is not None else _fetch_prices()
    except Exception as e:
        result['issues'].append(f'Could not load prices.json to check prices ({e}).')
        return result

    # Admin-page price edits live in inventory.json as {sku: {..., "price": N}} and win on the site
    overrides = {}
    try:
        inv, _ = _github_get_inventory()
        overrides = {k: v['price'] for k, v in inv.items() if isinstance(v, dict) and isinstance(v.get('price'), (int, float))}
    except Exception:
        pass

    expected_subtotal = 0
    for item in cart_items:
        sku  = (item or {}).get('sku')
        size = (item or {}).get('size')
        qty  = (item or {}).get('qty') or 0
        sent = (item or {}).get('price')
        row  = prices.get(sku) if isinstance(prices, dict) else None
        catalog_price = row.get(size) if isinstance(row, dict) else None
        if sku in overrides:
            catalog_price = overrides[sku]
        if catalog_price is None:
            result['issues'].append(f'{sku} ({size}): not in the price list — check this line by hand.')
            continue
        expected_subtotal += int(catalog_price) * int(qty)
        if sent is not None and int(round(float(sent))) != int(catalog_price):
            result['issues'].append(f'{sku} ({size}): customer was charged Rs.{sent}, catalog price is Rs.{catalog_price}.')

    # free shipping is judged on the subtotal before any discount, as on the site
    shipping = 0 if free_shipping or expected_subtotal >= SHIPPING_FREE_AT else SHIPPING_FLAT
    expected_total = expected_subtotal - int(discount or 0) + shipping
    result['expected_total'] = expected_total
    try:
        paid = int(round(float(str(order_total).replace(',', ''))))
        if paid < expected_total:
            result['issues'].append(f'Order total Rs.{paid} is LOWER than the catalog total Rs.{expected_total} (incl. shipping).')
    except (TypeError, ValueError):
        result['issues'].append(f'Order total "{order_total}" could not be read.')
    result['checked'] = True
    return result


def _price_warning_html(check):
    if not check or not check.get('issues'):
        return ''
    items = ''.join(f'<li style="margin:4px 0;">{i}</li>' for i in check['issues'])
    exp = f"<p style='margin:8px 0 0;'>Catalog total for this order: <b>&#8377;{check['expected_total']}</b></p>" if check.get('expected_total') else ''
    return f"""
    <div style="margin-top: 24px; padding: 16px 20px; background: #fdecea; border-left: 4px solid #c0392b; border-radius: 6px; color: #7b1d14;">
      <p style="margin: 0 0 8px; font-weight: bold;">&#9888; Price check: please verify before confirming</p>
      <ul style="margin: 0; padding-left: 18px;">{items}</ul>{exp}
    </div>"""


def build_owner_email(d):
    mailto_body = (
        f"Dear {d['customer_name']},%0D%0A%0D%0A"
        "Great news! We have verified your payment and your order is now being processed.%0D%0A%0D%0A"
        f"Order ID: {d['order_id']}%0D%0A"
        f"Total: Rs.{d['order_total']}%0D%0A%0D%0A"
        "Expected dispatch: 3-5 business days.%0D%0A%0D%0A"
        "Thank you for shopping with AARK!%0D%0A%0D%0A"
        "Warm regards,%0D%0AAARK Team"
    )
    mailto_subject = f"Your AARK Order {d['order_id']} is Being Processed"

    return f"""
<div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 32px; background: #f9f7f3;">
  <div style="background: #008080; padding: 24px; border-radius: 8px 8px 0 0; text-align: center;">
    <h1 style="color: #f9f7f3; margin: 0; font-size: 24px; letter-spacing: 3px;">AARK</h1>
    <p style="color: #c4a050; margin: 8px 0 0; letter-spacing: 1px;">New Order Received</p>
  </div>
  <div style="background: white; padding: 32px; border: 1px solid #e8e4dc;">
    <h2 style="color: #1a1a1a; border-bottom: 2px solid #A37E2C; padding-bottom: 8px;">Order #{d['order_id']}</h2>
    <p style="color: #666; font-size: 14px;">Received on: {d['date']}</p>

    <h3 style="color: #008080; margin-top: 24px;">Customer Details</h3>
    <table style="width: 100%; border-collapse: collapse;">
      <tr><td style="padding: 6px 0; color: #666; width: 40%;">Name</td><td style="padding: 6px 0; color: #1a1a1a; font-weight: bold;">{d['customer_name']}</td></tr>
      <tr><td style="padding: 6px 0; color: #666;">Email</td><td style="padding: 6px 0; color: #1a1a1a;">{d['customer_email']}</td></tr>
      <tr><td style="padding: 6px 0; color: #666;">Phone</td><td style="padding: 6px 0; color: #1a1a1a;">{d['customer_phone']}</td></tr>
      <tr><td style="padding: 6px 0; color: #666;">Address</td><td style="padding: 6px 0; color: #1a1a1a;">{d['customer_address']}</td></tr>
    </table>

    <h3 style="color: #008080; margin-top: 24px;">Order Details</h3>
    <div style="background: #f9f7f3; padding: 16px; border-radius: 4px; white-space: pre-line; color: #333;">{d['order_items']}</div>
    <p style="font-size: 20px; font-weight: bold; color: #1a1a1a; text-align: right; margin-top: 16px;">Total: &#8377;{d['order_total']}</p>
    {d.get('_gst_html', '')}
    {_price_warning_html(d.get('_price_check'))}

    {_owner_payment_html(d, mailto_subject, mailto_body)}
  </div>
  <div style="background: #1a1a1a; padding: 16px; border-radius: 0 0 8px 8px; text-align: center;">
    <p style="color: #c4a050; margin: 0; font-size: 12px; letter-spacing: 2px;">AARK — Tradition, Styled for Today</p>
  </div>
</div>
"""


def _owner_payment_html(d, mailto_subject, mailto_body):
    if d.get('payment_gateway') == 'razorpay':
        return f"""
    <h3 style="color: #008080; margin-top: 24px;">Payment</h3>
    <div style="padding: 16px 20px; background: #e8f6ee; border-left: 4px solid #27ae60; border-radius: 6px; color: #1a1a1a;">
      <p style="margin: 0; font-weight: bold;">&#10003; Paid online and confirmed by Razorpay. No manual check needed.</p>
      <p style="margin: 8px 0 0; font-family: monospace;">Payment ID: {d['utr_number']}</p>
      <p style="margin: 4px 0 0;">Method: {d.get('payment_method') or 'online'}</p>
      <p style="margin: 8px 0 0;">The customer has already been told the payment is confirmed. Dispatch within 3&#8211;5 business days.</p>
    </div>"""
    return f"""
    <h3 style="color: #008080; margin-top: 24px;">Payment Reference (UTR)</h3>
    <div style="background: #1a1a1a; color: #c4a050; padding: 16px; border-radius: 4px; font-size: 20px; text-align: center; letter-spacing: 4px; font-family: monospace;">{d['utr_number']}</div>

    <div style="margin-top: 32px; padding: 20px; background: #e0f5f5; border-radius: 8px; border-left: 4px solid #008080;">
      <p style="margin: 0 0 12px; color: #1a1a1a; font-weight: bold;">&#10003; Once you verify this UTR in your bank app, notify the customer:</p>
      <a href="mailto:{d['customer_email']}?subject={mailto_subject}&body={mailto_body}"
         style="display: inline-block; background: #008080; color: white; padding: 12px 24px; border-radius: 4px; text-decoration: none; font-weight: bold;">
        Send Processing Email to Customer
      </a>
    </div>"""


def build_customer_email(d):
    paid_online = d.get('payment_gateway') == 'razorpay'
    intro = ('Your payment is confirmed and your order is being prepared.' if paid_online else
             'We have received your order and your payment reference number. Our team is currently verifying your payment — this usually takes a few hours during business hours.')
    ref_label = 'Payment ID' if paid_online else 'UPI Ref'
    next_steps = ('We will dispatch your order within 3&#8211;5 business days and share tracking details on WhatsApp or email.' if paid_online else
                  'Once we verify your payment, you will receive another email confirming your order is being processed. Expected dispatch is 3&#8211;5 business days after confirmation.')
    return f"""
<div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 32px; background: #f9f7f3;">
  <div style="background: #008080; padding: 24px; border-radius: 8px 8px 0 0; text-align: center;">
    <h1 style="color: #f9f7f3; margin: 0; font-size: 24px; letter-spacing: 3px;">AARK</h1>
    <p style="color: #c4a050; margin: 8px 0 0; letter-spacing: 1px;">Order Confirmation</p>
  </div>
  <div style="background: white; padding: 32px; border: 1px solid #e8e4dc;">
    <h2 style="color: #1a1a1a;">Thank you, {d['customer_name']}! &#127881;</h2>
    <p style="color: #444; line-height: 1.7;">{intro}</p>

    <div style="background: #f9f7f3; border: 1px solid #A37E2C; border-radius: 8px; padding: 20px; margin: 24px 0;">
      <p style="margin: 0 0 8px; color: #666; font-size: 13px; letter-spacing: 1px; text-transform: uppercase;">Your Order ID</p>
      <p style="margin: 0; font-size: 22px; font-weight: bold; color: #008080; letter-spacing: 2px;">{d['order_id']}</p>
    </div>

    <h3 style="color: #008080;">Order Summary</h3>
    <div style="background: #f9f7f3; padding: 16px; border-radius: 4px; white-space: pre-line; color: #333;">{d['order_items']}</div>
    <p style="font-size: 18px; font-weight: bold; color: #1a1a1a; text-align: right;">Total Paid: &#8377;{d['order_total']}</p>
    <p style="color: #666; font-size: 13px; text-align: right;">{ref_label}: {d['utr_number']}</p>
    {d.get('_gst_html', '')}

    <div style="background: #fffbef; border-left: 4px solid #A37E2C; padding: 16px; margin-top: 24px; border-radius: 0 4px 4px 0;">
      <p style="margin: 0; color: #1a1a1a;"><strong>What happens next?</strong></p>
      <p style="margin: 8px 0 0; color: #555; line-height: 1.6;">{next_steps}</p>
    </div>

    <div style="text-align: center; margin-top: 32px;">
      <a href="https://wa.me/919000107301?text=Hi+AARK,+my+Order+ID+is+{d['order_id']}+and+I+need+help."
         style="display: inline-block; background: #008080; color: white; padding: 12px 28px; border-radius: 24px; text-decoration: none; font-weight: bold;">
        Message us on WhatsApp
      </a>
    </div>
  </div>
  <div style="background: #1a1a1a; padding: 16px; border-radius: 0 0 8px 8px; text-align: center;">
    <p style="color: #c4a050; margin: 0; font-size: 12px; letter-spacing: 2px;">AARK — Tradition, Styled for Today</p>
    <p style="color: #666; margin: 6px 0 0; font-size: 11px;">sales.aarkfusion@gmail.com</p>
  </div>
</div>
"""


@app.route('/', methods=['GET'])
def health():
    return jsonify({"status": "AARK backend is live"}), 200


@app.route('/place-order', methods=['POST'])
def place_order():
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No data received"}), 400

        required = ['order_id', 'customer_name', 'customer_email', 'customer_phone',
                    'customer_address', 'order_items', 'order_total', 'utr_number', 'date']
        for field in required:
            if not data.get(field):
                return jsonify({"error": f"Missing field: {field}"}), 400

        warnings = []

        # Offer code, re-checked here rather than taken from the browser. This is the
        # manual-UPI path: the customer has already transferred a sum, so a code that
        # doesn't hold up is flagged to the owner, never used to reject the order.
        discount, free_ship, coupon_code = 0, False, ''
        try:
            _items = [{'sku': i.get('sku'), 'size': i.get('size'), 'qty': int(i.get('qty') or 0),
                       'price': float(i.get('price') or 0)} for i in (data.get('cart_items') or []) if isinstance(i, dict)]
            if data.get('coupon'):
                chk = coupons.check(data.get('coupon'), _items, _fetch_coupons())
                if chk['ok']:
                    discount, free_ship, coupon_code = chk['discount'], chk['free_shipping'], chk['code']
                else:
                    warnings.append(f"Offer code {data.get('coupon')}: {chk['error']}")
        except Exception as e:
            print(f"Coupon check failed for {data.get('order_id')}: {e}")
        data['_coupon'], data['_discount'] = coupon_code, discount

        # GST summary for the emails (prices are GST-inclusive). Never blocks the order.
        try:
            items = [{'sku': i.get('sku'), 'size': i.get('size'), 'qty': int(i.get('qty') or 0),
                      'price': float(i.get('price') or 0)} for i in (data.get('cart_items') or []) if isinstance(i, dict)]
            sub = sum(i['qty'] * i['price'] for i in items)
            ship = 0 if free_ship or sub >= SHIPPING_FREE_AT else SHIPPING_FLAT
            # a discount on the invoice reduces the taxable value
            gst_lines = coupons.apportion(items, discount) if discount else items
            data['_gst_html'] = gst.summary_html(gst.breakdown(gst_lines, ship, data.get('customer_state')))
        except Exception as e:
            print(f"GST summary failed for {data.get('order_id')}: {e}")

        # Re-price the order against the published catalog (flags, never blocks)
        price_check = verify_order_prices(data.get('cart_items'), data.get('order_total'),
                                          discount=discount, free_shipping=free_ship)
        data['_price_check'] = price_check
        if price_check['issues']:
            # Owner-only: shown in the owner email, not returned to the browser
            print(f"PRICE CHECK {data.get('order_id')}: {price_check['issues']}")

        # Email to owner
        try:
            owner_subject = f"New AARK Order — {data['order_id']}"
            owner_html = build_owner_email(data)
            send_email(OWNER_EMAIL, owner_subject, owner_html)
            print(f"Owner email sent for order {data['order_id']}")
        except Exception as e:
            warnings.append(f"Owner email failed: {str(e)}")
            print(f"ERROR sending owner email: {e}")

        # Email to customer
        try:
            customer_subject = f"Your AARK Order {data['order_id']} — Payment Received"
            customer_html = build_customer_email(data)
            send_email(data['customer_email'], customer_subject, customer_html)
            print(f"Customer email sent to {data['customer_email']}")
        except Exception as e:
            warnings.append(f"Customer email failed: {str(e)}")
            print(f"ERROR sending customer email: {e}")

        # Auto-deduct sold qty from inventory.json on GitHub. Never blocks the
        # order — on failure we attach a warning and email the owner so they
        # can reconcile manually.
        cart_items = data.get('cart_items')
        if cart_items:
            ok, detail = _deduct_inventory_for_order(cart_items, data['order_id'])
            log_ok, log_detail = _append_sales_log(cart_items, data['order_id'])
            if not log_ok:
                warnings.append(f"Sales log update failed: {log_detail}")
                print(f"ERROR appending sales log: {log_detail}")
            if not ok:
                warnings.append(f"Inventory auto-deduct failed: {detail}")
                print(f"ERROR auto-deducting inventory: {detail}")
                try:
                    alert_html = (
                        f"<p>Order <b>{data['order_id']}</b> placed, but the automatic "
                        f"inventory deduction failed.</p><p>Reason: {detail}</p>"
                        f"<p>Please update inventory.json manually for: "
                        f"<pre>{json.dumps(cart_items, indent=2)}</pre></p>"
                    )
                    send_email(OWNER_EMAIL,
                               f"AARK: manual inventory reconciliation needed for {data['order_id']}",
                               alert_html)
                except Exception as alert_err:
                    print(f"ERROR sending reconciliation alert: {alert_err}")

        response = {
            "success": True,
            "order_id": data['order_id'],
            "message": "Order placed successfully"
        }
        if warnings:
            response["warnings"] = warnings

        return jsonify(response), 200

    except Exception as e:
        print(f"CRITICAL ERROR in place_order: {e}")
        return jsonify({"error": "Server error", "detail": str(e)}), 500


def build_contact_email(d):
    phone_line = f"<tr><td style='padding:6px 0;color:#666;width:40%;'>Phone</td><td style='padding:6px 0;color:#1a1a1a;'>{d['phone']}</td></tr>" if d.get('phone') else ''
    return f"""
<div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 32px; background: #f9f7f3;">
  <div style="background: #008080; padding: 24px; border-radius: 8px 8px 0 0; text-align: center;">
    <h1 style="color: #f9f7f3; margin: 0; font-size: 24px; letter-spacing: 3px;">AARK</h1>
    <p style="color: #c4a050; margin: 8px 0 0; letter-spacing: 1px;">New Website Enquiry</p>
  </div>
  <div style="background: white; padding: 32px; border: 1px solid #e8e4dc;">
    <h2 style="color: #1a1a1a; border-bottom: 2px solid #A37E2C; padding-bottom: 8px; margin-bottom: 20px;">
      {d['subject']}
    </h2>
    <h3 style="color: #008080; margin-bottom: 12px;">From</h3>
    <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
      <tr><td style="padding: 6px 0; color: #666; width: 40%;">Name</td><td style="padding: 6px 0; color: #1a1a1a; font-weight: bold;">{d['name']}</td></tr>
      <tr><td style="padding: 6px 0; color: #666;">Email</td><td style="padding: 6px 0;"><a href="mailto:{d['email']}" style="color: #008080;">{d['email']}</a></td></tr>
      {phone_line}
      <tr><td style="padding: 6px 0; color: #666;">Sent at</td><td style="padding: 6px 0; color: #1a1a1a;">{d.get('submitted_at', '')}</td></tr>
    </table>
    <h3 style="color: #008080; margin-bottom: 12px;">Message</h3>
    <div style="background: #f9f7f3; border-left: 4px solid #008080; padding: 16px 20px; border-radius: 0 6px 6px 0; color: #333; line-height: 1.7; white-space: pre-wrap;">{d['message']}</div>
    <div style="margin-top: 28px; text-align: center;">
      <a href="mailto:{d['email']}?subject=Re: {d['subject']}"
         style="display: inline-block; background: #008080; color: white; padding: 12px 28px; border-radius: 6px; text-decoration: none; font-weight: bold;">
        Reply to {d['name']}
      </a>
    </div>
  </div>
  <div style="background: #1a1a1a; padding: 16px; border-radius: 0 0 8px 8px; text-align: center;">
    <p style="color: #c4a050; margin: 0; font-size: 12px; letter-spacing: 2px;">AARK — Tradition, Styled for Today</p>
  </div>
</div>
"""


@app.route('/contact', methods=['POST'])
def contact():
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No data received"}), 400

        for field in ['name', 'email', 'subject', 'message']:
            if not data.get(field):
                return jsonify({"error": f"Missing field: {field}"}), 400

        subject = f"AARK Enquiry — {data['subject']} from {data['name']}"
        html = build_contact_email(data)
        send_email(OWNER_EMAIL, subject, html)
        print(f"Contact email sent from {data['email']}")

        return jsonify({"success": True, "message": "Message sent successfully"}), 200

    except Exception as e:
        print(f"Contact form error: {e}")
        return jsonify({"error": "Server error", "detail": str(e)}), 500


# ─────────────────────────────────────────────────────────────────────────────
# Admin inventory editor
#
# Auth model: the employee enters ADMIN_PASSWORD on admin.html; the page sends
# it as `Authorization: Bearer <password>` on every admin request. The password
# lives only in Render env vars and in the employee's sessionStorage — never
# in client source. GitHub PAT stays server-side and is used only to commit
# inventory.json on save.
# ─────────────────────────────────────────────────────────────────────────────

def _require_admin(req):
    """Return None if request is authorised; otherwise return a Flask response tuple."""
    if not ADMIN_PASSWORD:
        return jsonify({"error": "Admin not configured on server"}), 503
    header = req.headers.get('Authorization', '')
    if not header.startswith('Bearer '):
        return jsonify({"error": "Unauthorized"}), 401
    supplied = header[len('Bearer '):]
    if not secrets.compare_digest(supplied, ADMIN_PASSWORD):
        return jsonify({"error": "Unauthorized"}), 401
    return None


def _github_headers():
    if not GITHUB_TOKEN:
        raise RuntimeError("GITHUB_TOKEN not set")
    return {
        'Authorization': f'Bearer {GITHUB_TOKEN}',
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
    }


def _github_get_inventory():
    """Fetch inventory.json from GitHub. Returns (parsed_json, sha)."""
    url = f'https://api.github.com/repos/{GITHUB_REPO}/contents/{INVENTORY_PATH}'
    r = requests.get(url, headers=_github_headers(), params={'ref': GITHUB_BRANCH}, timeout=15)
    r.raise_for_status()
    payload = r.json()
    content_b64 = payload.get('content', '')
    raw = base64.b64decode(content_b64).decode('utf-8')
    return json.loads(raw), payload.get('sha')


_ADULT_SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']

def _size_rank(key):
    """Sort key for size labels — adult XS→XXL first, then kids by numeric age,
    then alphabetical fallback. `price` always sorts last."""
    if key == 'price':
        return (3, 0, '')
    if key in _ADULT_SIZE_ORDER:
        return (0, _ADULT_SIZE_ORDER.index(key), '')
    try:
        return (1, int(str(key).split('-')[0]), '')
    except (ValueError, IndexError):
        return (2, 0, key)


def _normalize_inventory(inv):
    """Return a new dict with SKUs sorted alphabetically and each row's keys
    in canonical size order (price last). Keeps the JSON file readable and
    consistent across admin saves and auto-deductions."""
    return {
        sku: {k: inv[sku][k] for k in sorted(inv[sku].keys(), key=_size_rank)}
        for sku in sorted(inv.keys())
    }


def _github_put_inventory(new_inventory, sha, commit_message):
    """Commit a new inventory.json. Returns the new SHA on success."""
    new_inventory = _normalize_inventory(new_inventory)
    url = f'https://api.github.com/repos/{GITHUB_REPO}/contents/{INVENTORY_PATH}'
    body_text = json.dumps(new_inventory, indent=2) + '\n'
    body = {
        'message': commit_message,
        'content': base64.b64encode(body_text.encode('utf-8')).decode('ascii'),
        'sha': sha,
        'branch': GITHUB_BRANCH,
    }
    r = requests.put(url, headers=_github_headers(), json=body, timeout=20)
    if r.status_code == 409:
        return None  # caller will surface a conflict message
    r.raise_for_status()
    return r.json().get('content', {}).get('sha')


def _append_sales_log(cart_items, order_id):
    """Append this order's lines to data/sales-log.json on GitHub.

    tools/sync-catalog.mjs subtracts sales logged after the inventory sheet was last
    edited, so re-syncing from the sheet never puts sold pieces back on sale.
    Returns (ok, detail); never raises.
    """
    url = f'https://api.github.com/repos/{GITHUB_REPO}/contents/{SALES_LOG_PATH}'
    entry = {
        'order_id': order_id,
        'at': datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ'),
        'items': [{'sku': i.get('sku'), 'size': i.get('size'), 'qty': i.get('qty')}
                  for i in cart_items if isinstance(i, dict) and i.get('sku')],
    }
    for _ in range(3):
        try:
            r = requests.get(url, headers=_github_headers(), params={'ref': GITHUB_BRANCH}, timeout=15)
            if r.status_code == 404:
                log, sha = [], None
            else:
                r.raise_for_status()
                payload = r.json()
                log = json.loads(base64.b64decode(payload.get('content', '')).decode('utf-8') or '[]')
                sha = payload.get('sha')
            if any(isinstance(e, dict) and e.get('order_id') == order_id for e in log):
                return True, 'duplicate'
            log.append(entry)
            body = {
                'message': f'Sales log: order {order_id}',
                'content': base64.b64encode((json.dumps(log, indent=1) + '\n').encode('utf-8')).decode('ascii'),
                'branch': GITHUB_BRANCH,
            }
            if sha:
                body['sha'] = sha
            put = requests.put(url, headers=_github_headers(), json=body, timeout=20)
            if put.status_code == 409:
                continue
            put.raise_for_status()
            return True, 'ok'
        except Exception as e:
            return False, str(e)
    return False, 'GitHub conflict after 3 retries'


def _deduct_inventory_for_order(cart_items, order_id):
    """Subtract sold qty from inventory.json on GitHub. Retries on SHA conflict.

    Returns (ok: bool, detail: str). Designed to NEVER raise — order placement
    must succeed even if the deduction fails. On failure the caller emails the
    owner so manual reconciliation is possible.
    """
    if not GITHUB_TOKEN:
        return False, "GITHUB_TOKEN not set on server"
    if not isinstance(cart_items, list) or not cart_items:
        return False, "No cart_items provided"

    for attempt in range(3):
        try:
            inv, sha = _github_get_inventory()
        except Exception as e:
            return False, f"GitHub fetch failed: {e}"

        for item in cart_items:
            sku  = (item or {}).get('sku')
            size = (item or {}).get('size')
            qty  = (item or {}).get('qty')
            if not sku or not size or not isinstance(qty, (int, float)) or qty <= 0:
                continue
            row = inv.get(sku)
            if not isinstance(row, dict) or size not in row:
                continue  # untracked SKU/size — skip silently
            current = row.get(size, 0)
            row[size] = max(0, int(current) - int(qty))

        commit_msg = f"Auto-deduct inventory for order {order_id}"
        try:
            new_sha = _github_put_inventory(inv, sha, commit_msg)
        except Exception as e:
            return False, f"GitHub commit failed: {e}"
        if new_sha:
            return True, "ok"
        # 409 conflict — someone else committed in between, retry with fresh SHA
    return False, "GitHub conflict after 3 retries"


@app.route('/admin/login', methods=['POST'])
def admin_login():
    if not ADMIN_PASSWORD:
        return jsonify({"error": "Admin not configured on server"}), 503
    data = request.get_json(silent=True) or {}
    supplied = data.get('password', '')
    if not isinstance(supplied, str) or not secrets.compare_digest(supplied, ADMIN_PASSWORD):
        return jsonify({"error": "Invalid password"}), 401
    return jsonify({"ok": True}), 200


@app.route('/admin/inventory', methods=['GET'])
def admin_get_inventory():
    auth_err = _require_admin(request)
    if auth_err:
        return auth_err
    try:
        inv, sha = _github_get_inventory()
        return jsonify({"inventory": inv, "sha": sha}), 200
    except requests.HTTPError as e:
        detail = e.response.text if e.response is not None else str(e)
        return jsonify({"error": "GitHub fetch failed", "detail": detail}), 502
    except Exception as e:
        return jsonify({"error": "Server error", "detail": str(e)}), 500


@app.route('/admin/inventory', methods=['POST'])
def admin_put_inventory():
    auth_err = _require_admin(request)
    if auth_err:
        return auth_err
    data = request.get_json(silent=True) or {}
    new_inv = data.get('inventory')
    client_sha = data.get('sha')
    if not isinstance(new_inv, dict) or not isinstance(client_sha, str):
        return jsonify({"error": "Body must include `inventory` (object) and `sha` (string)"}), 400

    # Server-side sanity: every value must be a dict; every leaf must be a non-negative number.
    for sku, row in new_inv.items():
        if not isinstance(row, dict):
            return jsonify({"error": f"SKU {sku} is not an object"}), 400
        for k, v in row.items():
            if not isinstance(v, (int, float)) or v < 0:
                return jsonify({"error": f"SKU {sku} key '{k}' must be a non-negative number"}), 400

    commit_message = f"Inventory update via admin — {datetime.utcnow().isoformat(timespec='seconds')}Z"
    try:
        new_sha = _github_put_inventory(new_inv, client_sha, commit_message)
        if new_sha is None:
            return jsonify({"error": "Conflict: someone else just saved. Reload and try again."}), 409
        return jsonify({"ok": True, "sha": new_sha}), 200
    except requests.HTTPError as e:
        detail = e.response.text if e.response is not None else str(e)
        return jsonify({"error": "GitHub commit failed", "detail": detail}), 502
    except Exception as e:
        return jsonify({"error": "Server error", "detail": str(e)}), 500


# ══════════════════════════════════════════════════════════════════════════
# Online payments (Razorpay): cards, UPI, net banking, wallets
#
#   GET  /payment-config     public key + mode, so the checkout knows what to show
#   POST /create-order       server prices the cart, checks stock, creates the Razorpay order
#   POST /verify-payment     browser hands back the payment; signature + amount checked
#   POST /razorpay-webhook   backup path if the browser never comes back
#
# Fulfilment (emails, stock deduction, sales log) runs exactly once per order:
# an in-process set covers the same worker, and the sales log on GitHub is the
# cross-process claim (its SHA check makes the append atomic).
# Test-mode orders (rzp_test_ keys) email with a [TEST] subject and never touch
# stock or the sales log.
# ══════════════════════════════════════════════════════════════════════════

_fulfilled_lock = threading.Lock()
_fulfilled = set()


def _esc(v):
    return _html.escape(str(v or ''))


def _price_overrides(inventory):
    return {k: v['price'] for k, v in (inventory or {}).items()
            if isinstance(v, dict) and isinstance(v.get('price'), (int, float))}


def _load_inventory_for_checkout():
    try:
        inv, _ = _github_get_inventory()
        return inv
    except Exception:
        r = requests.get('https://aarkfusion.com/inventory.json', timeout=10, headers={'Cache-Control': 'no-cache'})
        r.raise_for_status()
        return r.json()


@app.route('/payment-config', methods=['GET'])
def payment_config():
    # 'coupons' tells the checkout this server can price offer codes. A storefront
    # newer than its backend sees no flag and hides the code box, so a discount can
    # never be shown on a page that the server would then charge in full.
    return jsonify({'razorpay': rzp.public_config(), 'coupons': True}), 200


@app.route('/create-order', methods=['POST'])
def create_order():
    if not rzp.is_configured():
        return jsonify({'error': 'Online payment is not available right now.'}), 503
    data = request.get_json(silent=True) or {}
    customer = data.get('customer') or {}
    for field in ('name', 'email', 'phone', 'address'):
        if not str(customer.get(field) or '').strip():
            return jsonify({'error': f'Missing {field}.'}), 400
    try:
        prices = _fetch_prices()
        inventory = _load_inventory_for_checkout()
    except Exception as e:
        print(f'ERROR loading catalog for create-order: {e}')
        return jsonify({'error': 'Could not load prices. Please try again.'}), 502

    priced = rzp.price_cart(data.get('cart_items'), prices, _price_overrides(inventory), inventory,
                            SHIPPING_FLAT, SHIPPING_FREE_AT,
                            coupon_code=data.get('coupon') or '', coupon_defs=_fetch_coupons())
    if not priced['ok']:
        return jsonify({'error': ' '.join(priced['errors']) or 'Could not price this order.',
                        'problems': priced['errors']}), 409

    order_id = rzp.new_order_id()
    test_mode = rzp.mode() == 'test'
    try:
        notes = rzp.pack_notes(order_id, customer, priced['lines'], priced['shipping'], test_mode,
                               priced['discount'], priced['coupon'])
        rzp_order = rzp.create_order(priced['total'], order_id, notes)
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        print(f'ERROR creating Razorpay order: {e}')
        return jsonify({'error': 'Could not start the payment. Please try again.'}), 502

    return jsonify({
        'order_id': order_id,
        'razorpay_order_id': rzp_order['id'],
        'amount': rzp_order['amount'],          # paise
        'currency': 'INR',
        'key_id': rzp.key_id(),
        'total': priced['total'],
        'subtotal': priced['subtotal'],
        'discount': priced['discount'],
        'coupon': priced['coupon'],
        'shipping': priced['shipping'],
        'lines': priced['lines'],
        'mode': rzp.mode(),
    }), 200


def _fulfil_paid_order(rzp_order, payment):
    """Emails, stock deduction and sales log for a confirmed payment. Runs once per order."""
    o = rzp.unpack_notes(rzp_order.get('notes'))
    order_id = o['order_id'] or rzp_order.get('receipt')
    with _fulfilled_lock:
        if order_id in _fulfilled:
            return 'duplicate'
        _fulfilled.add(order_id)

    cart_items = [{'sku': l['sku'], 'size': l['size'], 'qty': l['qty']} for l in o['lines']]
    if not o['test']:
        log_ok, log_detail = _append_sales_log(cart_items, order_id)
        if log_ok and log_detail == 'duplicate':
            print(f'Order {order_id} already fulfilled by another worker')
            return 'duplicate'
        if not log_ok:
            print(f'ERROR appending sales log for {order_id}: {log_detail}')

    total = int(rzp_order['amount']) // 100
    items = '\n'.join(f"{l['sku']} — Size: {l['size']} × {l['qty']} = ₹{l['price'] * l['qty']:,}" for l in o['lines'])
    if o.get('discount'):
        items += f"\nOffer {o.get('coupon') or 'discount'} = -₹{o['discount']:,}"
    if o['shipping']:
        items += f"\nShipping = ₹{o['shipping']}"
    paid_at = datetime.fromtimestamp(payment.get('created_at') or datetime.now().timestamp(), rzp.IST)
    d = {
        'order_id': _esc(order_id), 'customer_name': _esc(o['name']), 'customer_email': _esc(o['email']),
        'customer_phone': _esc(o['phone']), 'customer_address': _esc(o['address']),
        'order_items': _esc(items), 'order_total': f'{total:,}', 'utr_number': _esc(payment.get('id')),
        'date': paid_at.strftime('%d/%m/%Y, %I:%M %p IST'), 'payment_gateway': 'razorpay',
        'payment_method': _esc(payment.get('method')),
    }
    try:
        # a discount on the invoice reduces the taxable value, so tax the discounted lines
        gst_lines = coupons.apportion(o['lines'], o['discount']) if o.get('discount') else o['lines']
        d['_gst_html'] = gst.summary_html(gst.breakdown(gst_lines, o['shipping'], o['state']))
    except Exception as e:
        print(f'GST summary failed for {order_id}: {e}')
    tag = '[TEST] ' if o['test'] else ''
    for to, subject, body in ((OWNER_EMAIL, f"{tag}New AARK Order — {order_id} (paid online)", build_owner_email(d)),
                              (o['email'], f"{tag}Your AARK Order {order_id} — Payment Confirmed", build_customer_email(d))):
        try:
            send_email(to, subject, body)
        except Exception as e:
            print(f'ERROR sending email for {order_id} to {to}: {e}')

    if not o['test']:
        ok, detail = _deduct_inventory_for_order(cart_items, order_id)
        if not ok:
            print(f'ERROR auto-deducting inventory for {order_id}: {detail}')
            try:
                send_email(OWNER_EMAIL, f'AARK: manual inventory reconciliation needed for {order_id}',
                           f'<p>Order <b>{_esc(order_id)}</b> was paid, but the automatic inventory deduction failed.</p>'
                           f'<p>Reason: {_esc(detail)}</p><pre>{_esc(json.dumps(cart_items, indent=2))}</pre>')
            except Exception as alert_err:
                print(f'ERROR sending reconciliation alert: {alert_err}')
    print(f'Fulfilled {"TEST " if o["test"] else ""}order {order_id} ({payment.get("id")})')
    return 'fulfilled'


def _fulfil_in_background(rzp_order, payment):
    def run():
        try:
            _fulfil_paid_order(rzp_order, payment)
        except Exception as e:
            print(f'CRITICAL fulfilment error for {rzp_order.get("receipt")}: {e}')
    threading.Thread(target=run, daemon=True).start()


@app.route('/verify-payment', methods=['POST'])
def verify_payment():
    data = request.get_json(silent=True) or {}
    rzp_order_id = data.get('razorpay_order_id')
    rzp_payment_id = data.get('razorpay_payment_id')
    if not rzp.verify_payment_signature(rzp_order_id, rzp_payment_id, data.get('razorpay_signature')):
        return jsonify({'error': 'Payment could not be verified.'}), 400
    try:
        rzp_order = rzp.fetch_order(rzp_order_id)
        ok, detail, payment = rzp.confirm_payment(rzp_order, rzp.fetch_payment(rzp_payment_id))
    except Exception as e:
        print(f'ERROR verifying payment {rzp_payment_id}: {e}')
        return jsonify({'error': 'Could not reach the payment provider. If money was taken, your order is safe; we will confirm by email.'}), 502
    if not ok:
        print(f'PAYMENT REJECTED {rzp_payment_id}: {detail}')
        return jsonify({'error': 'Payment could not be verified.'}), 400
    _fulfil_in_background(rzp_order, payment)
    return jsonify({'success': True, 'order_id': rzp.unpack_notes(rzp_order.get('notes'))['order_id'],
                    'payment_id': payment['id'], 'method': payment.get('method')}), 200


@app.route('/razorpay-webhook', methods=['POST'])
def razorpay_webhook():
    raw = request.get_data()
    if not rzp.verify_webhook_signature(raw, request.headers.get('X-Razorpay-Signature')):
        return jsonify({'error': 'bad signature'}), 400
    event = request.get_json(silent=True) or {}
    name = event.get('event')
    payment = ((event.get('payload') or {}).get('payment') or {}).get('entity') or {}
    if name == 'payment.failed':
        print(f"Payment failed: {payment.get('id')} order {payment.get('order_id')}: {payment.get('error_description')}")
        return jsonify({'ok': True}), 200
    if name not in ('order.paid', 'payment.captured') or not payment.get('order_id'):
        return jsonify({'ok': True, 'ignored': name}), 200
    try:
        rzp_order = rzp.fetch_order(payment['order_id'])
        ok, detail, payment = rzp.confirm_payment(rzp_order, payment)
    except Exception as e:
        print(f'ERROR in webhook for {payment.get("id")}: {e}')
        return jsonify({'error': 'retry'}), 502      # Razorpay retries non-2xx
    if not ok:
        print(f'WEBHOOK payment not fulfilled {payment.get("id")}: {detail}')
        return jsonify({'ok': True}), 200
    _fulfil_in_background(rzp_order, payment)
    return jsonify({'ok': True}), 200


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port)
