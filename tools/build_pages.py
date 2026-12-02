#!/usr/bin/env python3
"""Generates all static, crawlable HTML pages for luumiya.com.
Run from the project root:  python3 tools/build_pages.py
Dynamic data (products, cart, orders) is rendered by js/shop.js at runtime; this script only writes the page shells,
header/footer, legal pages and guides so that they are visible to search engines and AdSense reviewers without JS."""
import json, os, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://luumiya.com"
TODAY = "2 December 2026"
ISO = "2026-12-02"
pages_written = []

import re
_cfg = open(os.path.join(ROOT, "js", "config.js"), encoding="utf-8").read()
_m = re.search(r"ADSENSE_CLIENT:\s*'([^']+)'", _cfg)
ADSENSE_META = f'<meta name="google-adsense-account" content="{_m.group(1)}">' if _m else ""

FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
         '<link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,500;6..96,600;6..96,700&family=Hanken+Grotesk:wght@400;600;700&display=swap" rel="stylesheet">')

LOGO = ('<svg viewBox="0 0 40 48" width="30" height="36" aria-hidden="true"><path d="M5 44V20C5 10 12 4 20 4s15 6 15 16v24" fill="none" stroke="currentColor" stroke-width="3"/>'
        '<circle cx="20" cy="26" r="5" fill="#C7A46A"/></svg>')


def header(r, nav):
    def a(label, href, key):
        return f'<a href="{r}{href}" data-nav="{key}">{label}</a>'
    return f'''<a class="skip" href="#main">Skip to content</a>
<div class="announce"><p>Free shipping on orders above ₹999. 7-day easy returns on garments and footwear.</p></div>
<header class="site-header"><div class="wrap bar">
  <button class="menu-btn" type="button" aria-label="Menu" aria-expanded="false" aria-controls="primaryNav"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 5h16M2 10h16M2 15h16"/></svg></button>
  <a class="brand" href="{r}index.html" aria-label="LUUMIYA home">{LOGO}<b>LUUMIYA</b></a>
  <nav class="primary" id="primaryNav" aria-label="Main">
    {a("Shop", "shop.html", "shop")}{a("Skincare", "shop.html?cat=Cosmetics", "cosmetics")}{a("Garments", "shop.html?cat=Garments", "garments")}{a("Footwear", "shop.html?cat=Footwear", "footwear")}{a("Guides", "guides.html", "guides")}{a("About", "about.html", "about")}
    <form class="search m-search" action="{r}shop.html" role="search"><input name="q" type="search" placeholder="Search products" aria-label="Search products"></form>
  </nav>
  <form class="search" action="{r}shop.html" role="search"><input name="q" type="search" placeholder="Search products" aria-label="Search products"></form>
  <a class="hd-link" href="{r}account.html">Account</a>
  <a class="hd-link" href="{r}track.html">Track</a>
  <a class="bag" href="{r}cart.html" aria-label="Shopping bag">Bag <span id="cartCount">0</span></a>
</div></header>'''


def footer(r):
    return f'''<footer class="site-footer"><div class="wrap">
  <div class="fgrid">
    <div><a class="brand" href="{r}index.html">{LOGO}<b>LUUMIYA</b></a>
      <p class="small" style="margin-top:14px">Skincare, garments and footwear for everyday life. LUUMIYA is a brand of Vaani Trading.</p>
      <ul class="small">
        <li data-cfg-row>Address: <span data-cfg="SELLER_ADDRESS"></span></li>
        <li data-cfg-row>GSTIN: <span data-cfg="SELLER_GSTIN"></span></li>
        <li data-cfg-row>Phone: <a data-cfg-tel="SELLER_PHONE" href="#"><span data-cfg="SELLER_PHONE"></span></a></li>
        <li data-cfg-row>Email: <a data-cfg-mail="SUPPORT_EMAIL" href="#"><span data-cfg="SUPPORT_EMAIL"></span></a></li>
      </ul></div>
    <div><h4>Shop</h4><ul>
      <li><a href="{r}shop.html">All products</a></li><li><a href="{r}shop.html?cat=Cosmetics">Skincare</a></li><li><a href="{r}shop.html?cat=Garments">Garments</a></li><li><a href="{r}shop.html?cat=Footwear">Footwear</a></li><li><a href="{r}cart.html">Shopping bag</a></li></ul></div>
    <div><h4>Help</h4><ul>
      <li><a href="{r}account.html">My account and orders</a></li><li><a href="{r}track.html">Track your order</a></li><li><a href="{r}pages/shipping-policy.html">Shipping policy</a></li><li><a href="{r}pages/refund-policy.html">Refunds and returns</a></li><li><a href="{r}size-guide.html">Size guide</a></li><li><a href="{r}faq.html">FAQ</a></li><li><a href="{r}pages/contact.html">Contact us</a></li></ul></div>
    <div><h4>Company</h4><ul>
      <li><a href="{r}about.html">About LUUMIYA</a></li><li><a href="{r}guides.html">Guides</a></li><li><a href="{r}pages/terms.html">Terms and conditions</a></li><li><a href="{r}pages/privacy-policy.html">Privacy policy</a></li><li><a href="{r}pages/cookie-policy.html">Cookie policy</a></li><li><a href="{r}pages/disclaimer.html">Disclaimer</a></li><li><a href="#" data-consent-reset>Cookie settings</a></li></ul></div>
  </div>
  <div class="legal-line"><span>© 2026 Vaani Trading. All rights reserved. LUUMIYA is a brand of Vaani Trading.</span><span>Prices in INR, inclusive of GST. Pay by UPI, card, netbanking or cash on delivery.</span></div>
</div></footer>'''


AD = '<div class="ad" data-ad hidden><small>Advertisement</small></div>'


def write(path, title, desc, body, nav="", store=False, robots=None, extra_head="", extra_body_attr="", canonical=True):
    depth = path.count("/")
    r = "/" if path == "404.html" else "../" * depth
    scripts = f'<script src="{r}js/config.js"></script>'
    if store:
        scripts += f'<script src="{r}js/seed-products.js"></script><script src="{r}js/store.js"></script>'
    scripts += f'<script src="{r}js/ui.js"></script>'
    if store:
        scripts += f'<script src="{r}js/shop.js"></script>'
    url = f"{SITE}/{path}" if path != "index.html" else f"{SITE}/"
    html = f'''<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
{f'<meta name="robots" content="{robots}">' if robots else ''}
{f'<link rel="canonical" href="{url}">' if canonical and not robots else ''}
<meta property="og:type" content="website"><meta property="og:site_name" content="LUUMIYA"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{url}">
<meta name="theme-color" content="#2A1634">
<link rel="icon" href="{r}favicon.svg" type="image/svg+xml">
{FONTS}
<link rel="stylesheet" href="{r}styles/theme.css">
{extra_head}
{ADSENSE_META}
</head>
<body data-root="{r}" data-nav="{nav}" {extra_body_attr}>
{header(r, nav)}
<main id="main">
{body}
</main>
{footer(r)}
{scripts}
</body>
</html>
'''
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, "w", encoding="utf-8").write(html)
    if not robots:
        pages_written.append((path, "0.8"))


def head(h1, p, crumbs=""):
    return f'<section class="page-head"><div class="wrap">{crumbs}<h1>{h1}</h1><p>{p}</p></div></section>'


def legal(path, title, desc, h1, body, intro=""):
    write(path, f"{title} | LUUMIYA", desc,
          head(h1, intro or f"Last updated {TODAY}.") + f'<div class="prose card">{body}</div>')


# ---------------------------------------------------------------- storefront shells
write("index.html", "LUUMIYA | Skincare, Garments and Footwear in India",
      "Shop LUUMIYA skincare, cotton garments and everyday footwear. Prices include GST, 7-day returns on apparel and footwear, cash on delivery and order tracking across India.",
      f'''<section class="hero"><div class="wrap hero-in">
  <div><h1>Soft light for everyday life.</h1>
    <p class="lead">LUUMIYA brings together skincare, cotton clothing and comfortable footwear, with honest prices that already include GST.</p>
    <div class="cta"><a class="btn gold" href="shop.html">Shop the collection</a><a class="btn light" href="guides.html">Read our guides</a></div></div>
  <div class="arches" aria-label="Shop by category">
    <a class="arch" href="shop.html?cat=Cosmetics"><strong>Skincare</strong><span data-count="Cosmetics"></span></a>
    <a class="arch" href="shop.html?cat=Garments"><strong>Garments</strong><span data-count="Garments"></span></a>
    <a class="arch" href="shop.html?cat=Footwear"><strong>Footwear</strong><span data-count="Footwear"></span></a>
  </div></div></section>
<section class="section"><div class="wrap">
  <div class="sec-head"><div><h2>Featured this season</h2><p>A short edit of what customers reach for first.</p></div><a class="btn ghost sm" href="shop.html">View all products</a></div>
  <div class="grid" id="featured"><div class="loading" style="grid-column:1/-1">Loading products…</div></div></div></section>
<section class="section tight"><div class="wrap"><div class="values">
  <div><h4>Prices include GST</h4><p>The price you see is the price you pay for the product. Shipping is shown before you confirm.</p></div>
  <div><h4>Easy returns</h4><p>Return garments and footwear within 7 days of delivery if unused and with tags.</p></div>
  <div><h4>Track every order</h4><p>Use your order ID and mobile number to follow your parcel from our shelf to your door.</p></div>
  <div><h4>Cash on delivery</h4><p>Prefer to pay at the door? Cash on delivery is available on eligible orders.</p></div></div></div></section>
<section class="section white"><div class="wrap story">
  <div class="frame" aria-hidden="true"><svg viewBox="0 0 200 200" width="45%" aria-hidden="true"><circle cx="100" cy="100" r="14" fill="#fff" opacity=".9"/><circle cx="100" cy="100" r="40" fill="none" stroke="#fff" stroke-opacity=".5"/><circle cx="100" cy="100" r="70" fill="none" stroke="#fff" stroke-opacity=".25"/></svg></div>
  <div><h2>Why we named it LUUMIYA</h2>
    <p>The name is built around light. We wanted a small brand that feels calm and clear: clean labels on skincare, breathable cotton on the hanger and shoes that are easy to live in.</p>
    <p>LUUMIYA is run by Vaani Trading from Kolkata. We list the material, the size and the country of origin on every product page, because you should know what you are buying before you pay.</p>
    <a class="btn ghost" href="about.html">Read our story</a></div></div></section>
<section class="section"><div class="wrap">
  <div class="sec-head"><div><h2>From the LUUMIYA guides</h2><p>Practical advice on skin, fit and care, written for Indian weather and wardrobes.</p></div><a class="btn ghost sm" href="guides.html">All guides</a></div>
  <div class="guide-grid">
    <a class="gcard" href="guides/skincare-routine-indian-climate.html"><h3>A simple skincare routine for Indian weather</h3><p>Four steps that work in humid summers and dry winters.</p></a>
    <a class="gcard" href="guides/choosing-kurta-fit-and-fabric.html"><h3>How to choose a kurta: fit, fabric and care</h3><p>Read the label, measure yourself and keep cotton soft for years.</p></a>
    <a class="gcard" href="guides/sneaker-fit-and-care.html"><h3>Getting the right sneaker fit</h3><p>When to measure, what to check and how to clean EVA soles.</p></a></div></div></section>
{AD}''',
      nav="home", store=True, extra_body_attr='data-page="home"',
      extra_head='<script type="application/ld+json">' + json.dumps({
          "@context": "https://schema.org", "@type": "Organization", "name": "LUUMIYA", "legalName": "Vaani Trading",
          "url": SITE + "/", "email": "support@luumiya.com",
          "address": {"@type": "PostalAddress", "addressLocality": "Kolkata", "addressRegion": "West Bengal", "addressCountry": "IN"}}) + '</script>'
      + '<script type="application/ld+json">' + json.dumps({
          "@context": "https://schema.org", "@type": "WebSite", "name": "LUUMIYA", "url": SITE + "/",
          "potentialAction": {"@type": "SearchAction", "target": SITE + "/shop.html?q={search_term_string}", "query-input": "required name=search_term_string"}}) + '</script>')

write("shop.html", "Shop Skincare, Garments and Footwear | LUUMIYA",
      "Browse LUUMIYA skincare, cotton garments and footwear. Filter by category, sort by price and order with GST-inclusive prices and cash on delivery.",
      f'''<section class="page-head"><div class="wrap"><p class="crumbs"><a href="index.html">Home</a> / Shop</p><h1 id="shopTitle">All products</h1><p id="shopIntro">Skincare, garments and footwear from LUUMIYA, priced in rupees with GST included.</p></div></section>
<section class="section tight"><div class="wrap">
  <div class="toolbar"><div class="chips" id="chips" role="group" aria-label="Category"></div>
    <div class="chips" style="align-items:center"><label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="inStock" style="width:auto"> In stock only</label>
      <label class="sr" for="q" style="position:absolute;left:-999px">Search</label><input id="q" type="search" placeholder="Search" style="width:170px;padding:9px 12px">
      <label for="sort" style="position:absolute;left:-999px">Sort by</label><select id="sort"><option value="featured">Featured</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="discount">Biggest discount</option></select></div></div>
  <p class="small muted" id="resultCount" aria-live="polite"></p>
  <div class="grid" id="grid"><div class="loading" style="grid-column:1/-1">Loading products…</div></div></div></section>
{AD}''', nav="shop", store=True, extra_body_attr='data-page="shop"')
write("product.html", "Product | LUUMIYA", "LUUMIYA product details, sizes, price, shipping and returns.",
      '<div class="wrap"><div class="pdp" id="pdp"><div class="loading" style="grid-column:1/-1">Loading product…</div></div>'
      '<section id="related" hidden style="padding-bottom:64px"><h2>You may also like</h2><div class="grid" id="relGrid"></div></section></div>',
      nav="shop", store=True, extra_body_attr='data-page="product"', robots=None)

write("cart.html", "Your Bag | LUUMIYA", "Review the items in your LUUMIYA shopping bag.",
      '<section class="page-head"><div class="wrap"><h1>Your bag</h1></div></section><div class="wrap" id="cartBody"><div class="loading">Loading…</div></div>',
      nav="", store=True, robots="noindex,follow", extra_body_attr='data-page="cart" data-noconsent')
write("checkout.html", "Checkout | LUUMIYA", "Secure checkout for your LUUMIYA order.",
      '<section class="page-head"><div class="wrap"><h1>Checkout</h1></div></section><div class="wrap" id="checkoutBody"><div class="loading">Loading…</div></div>',
      nav="", store=True, robots="noindex,nofollow", extra_body_attr='data-page="checkout" data-noconsent')
write("track.html", "Track Your Order | LUUMIYA", "Track your LUUMIYA order with your order ID and mobile number.",
      '''<section class="page-head"><div class="wrap"><h1>Track your order</h1><p>Enter the order ID from your confirmation and the mobile number you used at checkout.</p></div></section>
<div class="wrap" style="padding:32px 20px 72px;max-width:760px"><form class="panel" id="trackForm"><div class="form-grid">
<label class="f">Order ID<input id="tid" name="id" placeholder="e.g. LM261202-4821" required></label>
<label class="f">Mobile number<input name="mobile" inputmode="numeric" maxlength="10" placeholder="10-digit number" required></label></div>
<p style="margin:16px 0 0"><button class="btn" type="submit">Track order</button></p></form><div id="trackResult" style="margin-top:20px" aria-live="polite"></div></div>''',
      nav="", store=True, extra_body_attr='data-page="track" data-noconsent')

write("account.html", "My Account | LUUMIYA", "Sign in to see your LUUMIYA orders and tracking.",
      '<section class="page-head"><div class="wrap"><h1>My account</h1><p>Your orders and delivery tracking in one place.</p></div></section><div class="wrap" style="padding:24px 20px 72px;max-width:820px" id="accountBody"><div class="loading">Loading…</div></div>',
      nav="", store=True, robots="noindex,nofollow", extra_body_attr='data-page="account" data-noconsent')

write("pages/contact.html", "Contact Us | LUUMIYA", "Contact LUUMIYA (Vaani Trading) for order help, returns, product questions or business enquiries. Replies within 1-2 business days.",
      head("Contact us", "Questions about an order, a product or a return? Send us a message and we will reply within one to two business days.") +
      '''<div class="wrap two" style="padding-bottom:72px"><form class="panel" id="contactForm" novalidate>
<div class="form-grid"><label class="f">Your name<input name="name" required autocomplete="name"></label><label class="f">Email<input name="email" type="email" required autocomplete="email"></label>
<label class="f">Phone (optional)<input name="phone" inputmode="tel" autocomplete="tel"></label><label class="f">Order ID (optional)<input name="orderId"></label>
<label class="f full">How can we help?<textarea name="message" required></textarea></label>
<input name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true"></div>
<p id="contactMsg" class="err" role="status" style="margin-top:12px"></p><p style="margin:12px 0 0"><button class="btn gold" type="submit">Send message</button></p></form>
<aside><div class="panel"><h3>Customer support</h3><p class="small muted">Monday to Saturday, 10:00 AM to 6:00 PM IST. Closed on Sundays and national holidays.</p>
<p>Email: <a data-cfg-mail="SUPPORT_EMAIL" href="#"><span data-cfg="SUPPORT_EMAIL"></span></a></p>
<p data-cfg-row>Phone: <a data-cfg-tel="SELLER_PHONE" href="#"><span data-cfg="SELLER_PHONE"></span></a></p>
<p>Registered business: Vaani Trading<br><span data-cfg="SELLER_ADDRESS"></span></p></div>
<div class="panel"><h3>Grievance officer</h3><p class="small muted">As required under the Consumer Protection (E-Commerce) Rules, 2020 and the Information Technology Act, 2000.</p>
<p>Name: <span data-cfg="GRIEVANCE_OFFICER"></span><br>Email: <a data-cfg-mail="GRIEVANCE_EMAIL" href="#"><span data-cfg="GRIEVANCE_EMAIL"></span></a></p>
<p class="small muted">We acknowledge complaints within 48 hours and resolve them within one month of receipt.</p></div></aside></div>''',
      nav="", store=True, extra_body_attr='data-page="contact"')

# ---------------------------------------------------------------- content pages
write("about.html", "About LUUMIYA | Vaani Trading, Kolkata",
      "LUUMIYA is a skincare, garments and footwear brand from Vaani Trading in Kolkata. Learn how we choose products, price them and look after customers.",
      head("About LUUMIYA", "A small brand from Kolkata, built around clear labels, honest pricing and good service.") + f'''<div class="prose">
<h2>Who we are</h2>
<p>LUUMIYA is a brand of <strong>Vaani Trading</strong>, a business based in Kolkata, West Bengal. We sell three kinds of everyday products: skincare, cotton garments and footwear. Our online store at luumiya.com ships across India.</p>
<h2>What we care about</h2>
<h3>Clear information</h3><p>Every product page lists its material or key ingredients, size options, net quantity, country of origin and who markets it. If something is not suitable for returns, we say so before you pay.</p>
<h3>Honest pricing</h3><p>Prices are shown in rupees and include GST. We show the MRP next to our selling price so you can see the saving. Shipping is calculated at checkout and is free on orders above ₹999.</p>
<h3>Service you can reach</h3><p>You can track every order with your order ID and mobile number, and you can reach a real person at our support email on working days. Read how we handle <a href="pages/refund-policy.html">returns and refunds</a> and <a href="pages/shipping-policy.html">shipping</a>.</p>
<h2>How we choose products</h2>
<p>We start with daily use. Skincare should be simple to follow and gentle to begin with. Clothing should be breathable and hold its shape after many washes. Footwear should be light enough to wear all day. Before a product goes live, we write its description from the product itself, not from marketing copy.</p>
<h2>Learn more</h2>
<p>Our <a href="guides.html">guides</a> explain skincare routines, kurta fit and sneaker care. If you need help choosing a size, start with the <a href="size-guide.html">size guide</a>. For anything else, <a href="pages/contact.html">contact us</a>.</p>
<div class="callout"><strong>Business details.</strong> Vaani Trading, Kolkata, West Bengal, India. Email <a data-cfg-mail="SUPPORT_EMAIL" href="#"><span data-cfg="SUPPORT_EMAIL"></span></a>.</div></div>{AD}''', nav="about", store=False)

faqs = [
 ("How do I place an order?", "Open a product, choose your size and colour if shown, and select Add to bag. Then go to your bag, review the items and continue to checkout. Enter your delivery address, choose a payment method and place the order."),
 ("Which payment methods do you accept?", "We accept cash on delivery on eligible orders. Online payment by UPI, cards, netbanking and wallets is available through Razorpay when enabled at checkout. We never see or store your card details."),
 ("Is GST included in the price?", "Yes. All prices on LUUMIYA include GST. Your invoice shows the taxable value and tax split. If you have a business GSTIN, enter it at checkout so that we can mention it on your tax invoice."),
 ("How much does shipping cost and how long does it take?", "Shipping is free on orders above ₹999 and ₹49 below that. We dispatch within 1 to 3 business days and delivery usually takes 3 to 7 business days, depending on your pincode. See the <a href='pages/shipping-policy.html'>Shipping Policy</a>."),
 ("How can I track my order?", "Go to <a href='track.html'>Track order</a> and enter your order ID and the mobile number you used at checkout. Once the parcel ships, the courier name and tracking number appear there."),
 ("Can I cancel my order?", "You can cancel before the order is dispatched. Write to us with your order ID as soon as possible. After dispatch, you can refuse delivery or use the return process if the item is eligible."),
 ("What is your return policy?", "Garments and footwear can be returned or exchanged within 7 days of delivery if unused, unwashed and with tags. Opened skincare products cannot be returned for hygiene reasons unless they arrive damaged, defective or incorrect. Full details are in our <a href='pages/refund-policy.html'>Refund and Returns Policy</a>."),
 ("When will I get my refund?", "Approved refunds for prepaid orders go back to the original payment method within 5 to 7 business days after the returned item passes inspection. For cash on delivery orders we refund by UPI or bank transfer."),
 ("I received a damaged or wrong item. What should I do?", "Contact us within 48 hours of delivery with your order ID and clear photos. An unboxing video helps us resolve it faster. We will arrange a replacement or refund at no cost to you."),
 ("How do I choose my size?", "Use our <a href='size-guide.html'>size guide</a> and compare it with a garment that fits you well. If you are between sizes, choose the larger one for a relaxed fit. Exchanges for size are accepted within the return window."),
 ("Is my skincare suitable for sensitive skin?", "Everyone's skin is different. Please read the ingredient list and do a patch test on your inner forearm for 24 hours before first use. Stop using a product if you notice irritation, and speak to a doctor if it continues."),
 ("Do you deliver across India?", "We deliver to most pincodes in India through our courier partners. If your pincode is not serviceable, we will contact you to arrange a refund or an alternative."),
 ("How do I contact you?", "Use the form on our <a href='pages/contact.html'>Contact page</a> or email us. We reply within one to two business days, Monday to Saturday."),
]
write("faq.html", "Frequently Asked Questions | LUUMIYA",
      "Answers about ordering, GST, payments, shipping time, returns, refunds, sizing and tracking at LUUMIYA.",
      head("Frequently asked questions", "Quick answers about orders, delivery, returns and products.") +
      '<div class="prose faq">' + "".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in faqs) + '<p style="margin-top:24px">Still stuck? <a href="pages/contact.html">Contact us</a> and we will help.</p></div>' + AD,
      nav="", store=False)

write("size-guide.html", "Size Guide for Garments and Footwear | LUUMIYA",
      "Find your size with LUUMIYA's guide for tees, kurtas and footwear. Includes how to measure and what to do when you are between sizes.",
      head("Size guide", "Use these charts as a starting point. For the most accurate fit, compare with a garment or shoe that you already own and like.") + f'''<div class="prose">
<h2>How to measure</h2>
<ul><li><strong>Chest:</strong> Measure around the fullest part of your chest, under the arms, keeping the tape level.</li><li><strong>Length:</strong> Measure from the highest point of the shoulder down to where you want the hem to fall.</li><li><strong>Foot:</strong> Stand on a sheet of paper, mark the heel and the longest toe, and measure the distance in centimetres. Measure in the evening, when feet are slightly larger.</li></ul>
<h2>Tees and kurtas (body chest, inches)</h2>
<table><thead><tr><th>Size</th><th>Chest to fit</th><th>Typical garment chest, relaxed fit</th></tr></thead><tbody>
<tr><td>S</td><td>35-37</td><td>40-41</td></tr><tr><td>M</td><td>38-40</td><td>42-43</td></tr><tr><td>L</td><td>41-43</td><td>44-45</td></tr><tr><td>XL</td><td>44-46</td><td>46-47</td></tr></tbody></table>
<p class="small muted">Oversized and relaxed styles are cut wider than your body measurement. If you want a closer fit, go one size down.</p>
<h2>Footwear (UK/India)</h2>
<table><thead><tr><th>UK/India size</th><th>Foot length (cm, approx.)</th></tr></thead><tbody>
<tr><td>6</td><td>24.1</td></tr><tr><td>7</td><td>25.0</td></tr><tr><td>8</td><td>25.9</td></tr><tr><td>9</td><td>26.7</td></tr><tr><td>10</td><td>27.6</td></tr></tbody></table>
<p class="small muted">Leave about 1 cm between your longest toe and the end of the shoe. Between two sizes? Choose the larger one.</p>
<div class="callout">Sizes can vary slightly between styles. Any product-specific measurements appear on its product page. If a size does not work, you can exchange it within 7 days. See the <a href="pages/refund-policy.html">returns policy</a>.</div></div>{AD}''', nav="", store=False)

# ---------------------------------------------------------------- guides
guides = [
 ("skincare-routine-indian-climate", "A Simple Skincare Routine for Indian Weather",
  "A four-step skincare routine that adapts to humid summers, monsoon and dry winters, with patch test advice and ingredient basics.",
  "Four steps that work in humid summers and dry winters.", f'''
<p>India's weather changes the way skin behaves. Coastal humidity makes skin oily and prone to clogged pores, while north Indian winters strip moisture. A routine does not need ten products. Four steps, done consistently, cover most needs.</p>
<h2>Step 1: Cleanse gently</h2><p>Wash your face morning and night with a mild cleanser and lukewarm water. Hot water and harsh scrubbing remove natural oils and leave skin tight. If you wear sunscreen or sweat heavily, cleanse again in the evening.</p>
<h2>Step 2: Add a treatment serum in the morning</h2><p>A vitamin C or niacinamide serum is a common morning choice. Apply two or three drops to clean, slightly damp skin. Introduce one new product at a time and wait at least a week before adding another, so you know what suits you.</p>
<h2>Step 3: Moisturise, even if you are oily</h2><p>Oily skin still needs water-based hydration. In humid months use a light gel texture. In winter, switch to a richer cream. An aloe-based gel can also soothe skin after sun exposure.</p>
<h2>Step 4: Wear sunscreen every day</h2><p>Sunscreen is the most useful step for long-term skin health. Use a broad-spectrum SPF 30 or higher, apply it as the last step of your morning routine, and reapply every two to three hours when outdoors.</p>
<h2>Patch test first</h2><p>Before using any new product, apply a small amount on your inner forearm and wait 24 hours. If you see redness, itching or swelling, do not use it. Persistent skin concerns such as severe acne, rashes or pigmentation should be seen by a dermatologist.</p>
<div class="callout"><strong>Note.</strong> This guide is general information, not medical advice. Cosmetic products are not intended to treat or cure any condition.</div>
<p>Explore our <a href="../shop.html?cat=Cosmetics">skincare range</a> to build a routine, and read the ingredient list on each page before you buy.</p>'''),
 ("choosing-kurta-fit-and-fabric", "How to Choose a Kurta: Fit, Fabric and Care",
  "Learn how to pick a kurta that fits, what cotton weight and weave mean, and how to wash cotton clothing so it stays soft and keeps its shape.",
  "Read the label, measure yourself and keep cotton soft for years.", f'''
<p>A good kurta should feel comfortable from the first wear and stay that way after months of washing. Fit and fabric decide both.</p>
<h2>Start with fabric</h2><p>Cotton is breathable and absorbs sweat, which makes it the practical choice for Indian summers. Look at the label for the fibre content. A garment marked 100% cotton behaves differently from a cotton blend: it breathes better but may shrink and crease more.</p>
<p>For tees and casual kurtas, weight is expressed in GSM (grams per square metre). Around 140 to 180 GSM feels light and airy, while 220 to 260 GSM feels structured and holds its shape.</p>
<h2>Choose the fit you actually want</h2><p>Relaxed fits are cut wider through the body and sleeves, so they sit away from the skin and suit warm weather. Tailored fits follow the body more closely. If you are between sizes, a relaxed cut usually allows you to size down, while a tailored cut is safer one size up.</p>
<h2>Measure before you buy</h2><p>Measure your chest and compare it with the garment chest in the <a href="../size-guide.html">size guide</a>. Also check length: a kurta that falls to mid-thigh suits most body types and is easy to wear with trousers or pyjamas.</p>
<h2>Care so it lasts</h2>
<ul><li>Wash dark colours separately in cold water for the first few washes.</li><li>Turn the garment inside out to protect the surface.</li><li>Dry in the shade. Direct sun fades colour and weakens fibres.</li><li>Iron on the cotton setting while slightly damp for a smooth finish.</li></ul>
<p>Browse our <a href="../shop.html?cat=Garments">garments collection</a> and check the fabric and care details listed on each product page.</p>'''),
 ("sneaker-fit-and-care", "Getting the Right Sneaker Fit and Keeping Them Clean",
  "How to measure your foot, test sneaker fit in the store or at home, and clean EVA soles and knit uppers without damaging them.",
  "When to measure, what to check and how to clean EVA soles.", f'''
<p>Sneakers that fit well make long days easier on your feet and knees. A few simple checks help you get the size right the first time.</p>
<h2>Measure in the evening</h2><p>Feet swell slightly through the day. Measure them in the evening, standing, on a sheet of paper. Mark the heel and the longest toe and measure the length in centimetres, then compare it with the chart in our <a href="../size-guide.html">size guide</a>.</p>
<h2>What a good fit feels like</h2>
<ul><li>About one thumb's width of space in front of your longest toe.</li><li>Your heel stays in place when you walk, without rubbing.</li><li>Your toes can spread and wiggle freely.</li><li>The shoe feels comfortable straight away. Good sneakers need little breaking in.</li></ul>
<h2>Wear the right socks</h2><p>Try shoes on with the socks you will actually wear. Thick socks need slightly more room than thin cotton ones.</p>
<h2>Cleaning EVA soles and knit uppers</h2><p>Remove the laces. Brush off dry dirt with a soft brush. Mix a small amount of mild detergent with lukewarm water, clean the upper gently with a cloth, and wipe the sole with a damp sponge. Avoid soaking, hot water and bleach, which can weaken glue and fade colour. Let the shoes air dry away from direct sun.</p>
<h2>Make them last</h2><p>Rotate between two pairs if you can, so cushioning recovers between wears. Replace shoes when the sole is visibly worn, the cushioning feels flat or your feet begin to ache.</p>
<p>See our <a href="../shop.html?cat=Footwear">footwear range</a> and read the care instructions on each product page.</p>'''),
]
for slug, title, desc, blurb, body in guides:
    ld = json.dumps({"@context": "https://schema.org", "@type": "Article", "headline": title, "description": desc,
                     "datePublished": ISO, "dateModified": ISO,
                     "author": {"@type": "Organization", "name": "LUUMIYA"}, "publisher": {"@type": "Organization", "name": "LUUMIYA (Vaani Trading)"},
                     "mainEntityOfPage": f"{SITE}/guides/{slug}.html"})
    write(f"guides/{slug}.html", f"{title} | LUUMIYA Guides", desc,
          f'<section class="page-head"><div class="wrap"><p class="crumbs"><a href="../index.html">Home</a> / <a href="../guides.html">Guides</a></p><h1>{title}</h1><p>Published {TODAY} by the LUUMIYA team.</p></div></section><div class="prose">{body}</div>{AD}',
          nav="guides", extra_head=f'<script type="application/ld+json">{ld}</script>')

write("guides.html", "Guides: Skincare, Fit and Care | LUUMIYA",
      "Practical LUUMIYA guides on skincare routines for Indian weather, choosing kurta fit and fabric, and sneaker fit and care.",
      head("Guides", "Practical advice on skin, fit and care, written for Indian weather and everyday wardrobes.") +
      '<div class="wrap section"><div class="guide-grid">' + "".join(f'<a class="gcard" href="guides/{s}.html"><h3>{t}</h3><p>{b}</p></a>' for s, t, d, b, _ in guides) + '</div></div>' + AD,
      nav="guides")

# ---------------------------------------------------------------- legal pages
legal("pages/privacy-policy.html", "Privacy Policy", "How LUUMIYA (Vaani Trading) collects, uses, stores and protects your personal data, including cookies, Google AdSense and your rights under Indian law.", "Privacy policy", f'''
<p>This policy explains how <strong>Vaani Trading</strong> ("we", "us"), which operates the <strong>LUUMIYA</strong> store at luumiya.com, handles your personal data. We follow the Information Technology Act, 2000, the rules made under it and the Digital Personal Data Protection Act, 2023.</p>
<h2>1. Data we collect</h2>
<ul><li><strong>Order details:</strong> your name, mobile number, email address, delivery address, pincode and, if you provide it, your GSTIN.</li>
<li><strong>Google sign-in:</strong> when you sign in with Google we receive your name, email address and profile picture from Google. We never see your Google password.</li>\n<li><strong>Messages:</strong> the details you submit through our contact form or send by email.</li>
<li><strong>Payment status:</strong> whether a payment succeeded and its reference ID. Card, UPI and bank details are entered on Razorpay's secure page and are never stored by us.</li>
<li><strong>Device data:</strong> basic technical information such as browser type, collected by our hosting provider and by Google if advertising is enabled.</li></ul>
<h2>2. Why we use it</h2>
<ul><li>To confirm, pack, ship, deliver and track your order.</li><li>To issue tax invoices and meet GST and accounting rules.</li><li>To handle returns, refunds and customer support.</li><li>To prevent fraud and keep the website secure.</li><li>To show advertising on content pages, subject to your cookie choice.</li></ul>
<p>We do not sell your personal data.</p>
<h2>3. Who we share it with</h2>
<table><thead><tr><th>Recipient</th><th>Purpose</th></tr></thead><tbody>
<tr><td>Courier and logistics partners</td><td>Delivering your parcel (name, phone, address)</td></tr>
<tr><td>Razorpay</td><td>Processing online payments</td></tr>
<tr><td>Google (Firebase Authentication and Firestore, AdSense)</td><td>Signing you in, storing orders securely and serving advertisements</td></tr>
<tr><td>Authorities</td><td>When required by law or a valid legal order</td></tr></tbody></table>
<h2>4. Cookies and similar storage</h2>
<p>We use browser storage to remember your shopping bag and your cookie choice. If advertising is enabled, Google and its partners may use cookies to serve ads based on your visits to this and other websites. Read our <a href="cookie-policy.html">Cookie Policy</a>. You can manage Google ad personalisation at <a href="https://adssettings.google.com" target="_blank" rel="noopener">adssettings.google.com</a>, and learn how Google uses data at <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">policies.google.com/technologies/partner-sites</a>.</p>
<h2>5. How long we keep data</h2>
<p>We keep order and invoice records for as long as required by GST and income tax laws, usually up to eight years. Contact form messages are kept for up to two years. We delete or anonymise other data when it is no longer needed.</p>
<h2>6. Your rights</h2>
<p>You may ask us to access, correct, update or erase your personal data, to withdraw consent, or to raise a grievance. Email us at <a data-cfg-mail="SUPPORT_EMAIL" href="#"><span data-cfg="SUPPORT_EMAIL"></span></a> with your order ID or registered mobile number. We respond within 30 days. Some records must be kept for legal reasons and cannot be erased earlier.</p>
<h2>7. Security</h2>
<p>We use encrypted connections (HTTPS), restricted admin access and trusted providers to protect your data. No method of transmission over the internet is perfectly secure, so we cannot guarantee absolute security.</p>
<h2>8. Children</h2>
<p>Our store is intended for adults. We do not knowingly collect personal data from anyone under 18 without a parent's or guardian's consent.</p>
<h2>9. Third-party links</h2>
<p>Our site may link to other websites, such as our sister site Luumiya Finance. Their privacy practices are their own, so please read their policies.</p>
<h2>10. Changes and contact</h2>
<p>We may update this policy and will change the date above when we do. Questions or complaints: contact our Grievance Officer through the <a href="contact.html">Contact page</a>.</p>''')

legal("pages/terms.html", "Terms and Conditions", "Terms and conditions for shopping at LUUMIYA (Vaani Trading): orders, pricing, payment, delivery, returns, liability and governing law in India.", "Terms and conditions", f'''
<p>These terms govern your use of luumiya.com and your purchases from <strong>Vaani Trading</strong>, trading as <strong>LUUMIYA</strong> ("we", "us"). By browsing or placing an order you agree to them.</p>
<h2>1. Who can buy</h2><p>You must be at least 18 years old and able to enter a binding contract under Indian law to place an order.</p>
<h2>2. Products and information</h2><p>We try to describe products, sizes and prices accurately. Colours may look slightly different on different screens. See our <a href="disclaimer.html">Disclaimer</a> for details. Each product page shows the MRP, selling price, country of origin and the marketer's details.</p>
<h2>3. Prices and taxes</h2><p>All prices are in Indian rupees and include GST. Shipping charges, if any, are shown before you confirm your order. If a price is listed wrongly because of an obvious error, we may cancel the order and refund any amount paid.</p>
<h2>4. Placing and accepting orders</h2><p>You need to sign in with your Google account to place an order, so that we can link the order, invoice and tracking to you. Your order is an offer to buy. We accept it when we send an order confirmation. We may decline or cancel an order for reasons such as stock unavailability, a pricing error, an unserviceable pincode or suspected fraud, and will refund any payment received.</p>
<h2>5. Payment</h2><p>We accept online payments through Razorpay and, where offered, cash on delivery. Online payments are subject to Razorpay's terms and your bank's rules. For cash on delivery, please keep the exact amount ready.</p>
<h2>6. Shipping and delivery</h2><p>Delivery timelines are estimates and may be affected by courier delays, weather and local restrictions. Risk of loss passes to you when the parcel is delivered. Please read the <a href="shipping-policy.html">Shipping Policy</a>.</p>
<h2>7. Returns, exchanges and refunds</h2><p>Our <a href="refund-policy.html">Refund and Returns Policy</a> forms part of these terms.</p>
<h2>8. Your account and conduct</h2><p>You agree to provide correct information, not to misuse the site, attempt to access admin areas or other users' data, interfere with security, or use automated tools to scrape or overload the site.</p>
<h2>9. Intellectual property</h2><p>The LUUMIYA name, logo, product photographs, text and design belong to Vaani Trading or its licensors. You may not copy or reuse them for commercial purposes without written permission.</p>
<h2>10. Limitation of liability</h2><p>To the extent permitted by law, we are not liable for indirect or consequential loss. Our total liability for any order is limited to the amount you paid for that order. Nothing in these terms limits your rights under the Consumer Protection Act, 2019.</p>
<h2>11. Governing law</h2><p>These terms are governed by the laws of India. Courts in Kolkata, West Bengal have jurisdiction, subject to your rights as a consumer under applicable law.</p>
<h2>12. Grievance redressal</h2><p>If you have a complaint, write to our Grievance Officer, <span data-cfg="GRIEVANCE_OFFICER"></span>, at <a data-cfg-mail="GRIEVANCE_EMAIL" href="#"><span data-cfg="GRIEVANCE_EMAIL"></span></a>. We acknowledge within 48 hours and aim to resolve within one month.</p>
<h2>13. Changes</h2><p>We may update these terms from time to time. The version on this page when you place an order applies to that order.</p>''')

legal("pages/shipping-policy.html", "Shipping Policy", "LUUMIYA shipping policy: dispatch time, delivery estimates across India, shipping charges, free shipping threshold, tracking and undelivered parcels.", "Shipping policy", f'''
<h2>Where we deliver</h2><p>We ship to most pincodes across India through trusted courier partners. If your pincode cannot be served, we will contact you and refund any payment.</p>
<h2>Dispatch and delivery time</h2>
<table><thead><tr><th>Stage</th><th>Typical time</th></tr></thead><tbody><tr><td>Order processing and dispatch</td><td>1 to 3 business days</td></tr><tr><td>Metro cities and major towns</td><td>3 to 5 business days after dispatch</td></tr><tr><td>Other locations and remote areas</td><td>5 to 8 business days after dispatch</td></tr></tbody></table>
<p>These are estimates. Festivals, weather, strikes and other events outside our control can cause delays.</p>
<h2>Shipping charges</h2><ul><li>Orders above ₹999: free shipping.</li><li>Orders of ₹999 or less: flat ₹49.</li><li>Cash on delivery may carry a small handling fee, always shown at checkout before you pay.</li></ul>
<h2>Tracking</h2><p>Once your order is shipped, you can follow it on our <a href="../track.html">Track order</a> page using your order ID and mobile number. The courier name and tracking number appear after dispatch.</p>
<h2>Delivery attempts</h2><p>The courier usually attempts delivery up to three times. Please keep your phone reachable and, for cash on delivery orders, keep the exact amount ready. If a parcel returns to us because of wrong address details or repeated refusal, we will refund prepaid orders after deducting forward and return shipping costs.</p>
<h2>Damaged parcels</h2><p>Please check the parcel on delivery. If the outer packaging is torn or tampered with, do not accept it and tell us. If you find damage after opening, follow the steps in our <a href="refund-policy.html">Refund and Returns Policy</a>.</p>
<h2>Need help?</h2><p>Write to us through the <a href="contact.html">Contact page</a> with your order ID.</p>''')

legal("pages/refund-policy.html", "Refund, Return and Cancellation Policy", "LUUMIYA return, exchange, refund and cancellation policy: 7-day returns on garments and footwear, skincare hygiene rules, damaged items and refund timelines.", "Refund, return and cancellation policy", f'''
<p>We want you to be happy with every purchase from <strong>LUUMIYA (Vaani Trading)</strong>. This policy explains how returns, exchanges, cancellations and refunds work.</p>
<h2>Return window and eligibility</h2>
<table><thead><tr><th>Category</th><th>Policy</th></tr></thead><tbody>
<tr><td>Garments and footwear</td><td>Return or exchange within <strong>7 days of delivery</strong> if the item is unused, unwashed, undamaged and has its original tags and box.</td></tr>
<tr><td>Skincare and personal care</td><td>Not returnable once opened or used, for hygiene and safety. Returnable only if received damaged, defective, expired or incorrect.</td></tr>
<tr><td>Items marked non-returnable</td><td>Not eligible, unless damaged, defective or incorrect.</td></tr></tbody></table>
<h2>Damaged, defective or wrong items</h2><p>Contact us within <strong>48 hours of delivery</strong> through the <a href="contact.html">Contact page</a> with your order ID and clear photos of the product and packaging. An unboxing video helps us resolve the issue quickly. We will arrange a free reverse pickup and send a replacement or refund.</p>
<h2>How to start a return or exchange</h2><ol><li>Write to us within the return window with your order ID, the item and the reason.</li><li>We confirm eligibility and arrange a pickup, or tell you how to send the item back.</li><li>After the item reaches us and passes inspection, we send the replacement or refund.</li></ol>
<p>For change-of-mind returns or size exchanges, any reverse shipping cost is told to you before pickup is booked. Reverse shipping is free when we sent a damaged, defective or wrong item.</p>
<h2>Refunds</h2><ul><li><strong>Prepaid orders:</strong> refunded to the original payment method within 5 to 7 business days after the returned item is approved. Your bank may take a few more days to show it.</li><li><strong>Cash on delivery orders:</strong> refunded by UPI or bank transfer to the details you share, in the same timeframe.</li><li>Shipping fees are refunded only when the return is due to our error.</li></ul>
<h2>Cancellations</h2><p>You can cancel an order for a full refund before it is dispatched. Email us with your order ID as soon as possible. After dispatch, you can refuse delivery, and the refund is processed after the parcel returns to us.</p>
<h2>Items we cannot accept</h2><p>We cannot accept items that are worn, washed, altered, stained, missing tags, or returned after the window has closed. If a return fails inspection, we will tell you why and send the item back to you.</p>
<h2>Questions</h2><p>Reach our support team Monday to Saturday, 10 AM to 6 PM IST, through the <a href="contact.html">Contact page</a>.</p>''')

legal("pages/disclaimer.html", "Disclaimer", "LUUMIYA disclaimer: product information, colour and size variation, skincare results, advertising disclosure, external links and limitation of liability.", "Disclaimer", f'''
<h2>General information</h2><p>The content on luumiya.com, including product pages and <a href="../guides.html">guides</a>, is provided for general information only. We work to keep it accurate and up to date, but we make no warranty that it is complete or error-free.</p>
<h2>Product information and appearance</h2><p>Product photographs and illustrations are for reference. Actual colours, textures and packaging may differ slightly because of screen settings, lighting and manufacturing batches. Garment measurements may vary by a small tolerance.</p>
<h2>Skincare and cosmetic products</h2>
<ul><li>Cosmetic products are intended for external use only and are not medicines. They do not diagnose, treat, cure or prevent any disease or medical condition.</li><li>Results vary from person to person and depend on skin type, usage and lifestyle.</li><li>Read the ingredient list and instructions before use. Do a patch test first. Stop using a product and consult a doctor if you experience irritation, allergy or discomfort.</li><li>Keep out of reach of children and away from eyes. Store in a cool, dry place.</li></ul>
<h2>No professional advice</h2><p>Guides and articles on this site are educational. They are not medical, dermatological or other professional advice. Speak to a qualified professional about your specific situation.</p>
<h2>Pricing and availability</h2><p>Prices and stock can change without notice. If a product is listed at a clearly wrong price, we may cancel the order and refund your payment. See our <a href="terms.html">Terms</a>.</p>
<h2>Advertising disclosure</h2><p>We may display advertisements, including ads served by Google AdSense, on some content pages. Advertisers are independent, and we do not endorse the products or services in third-party ads. Ads are never shown in your bag, checkout or order pages. See our <a href="cookie-policy.html">Cookie Policy</a>.</p>
<h2>External links</h2><p>We may link to external websites for your convenience. We do not control them and are not responsible for their content or privacy practices.</p>
<h2>Limitation of liability</h2><p>To the extent permitted by law, Vaani Trading is not responsible for loss or damage arising from use of this website or reliance on its content. This does not affect your statutory rights as a consumer in India.</p>
<h2>Contact</h2><p>Questions about this disclaimer? <a href="contact.html">Contact us</a>.</p>''')

legal("pages/cookie-policy.html", "Cookie Policy", "LUUMIYA cookie policy: what browser storage and cookies we use, how Google AdSense uses cookies and how to change your choice.", "Cookie policy", f'''
<p>This page explains the cookies and browser storage used on luumiya.com. You can change your choice at any time with the <strong>Cookie settings</strong> link in the footer.</p>
<h2>What we use</h2>
<table><thead><tr><th>Name</th><th>Type</th><th>Purpose</th><th>Duration</th></tr></thead><tbody>
<tr><td>luumiya_cart_v2</td><td>Essential (local storage)</td><td>Remembers items in your bag</td><td>Until you clear it</td></tr>
<tr><td>luumiya_consent</td><td>Essential (local storage)</td><td>Remembers your cookie choice</td><td>Until you clear it</td></tr>
<tr><td>Firebase Authentication</td><td>Essential</td><td>Keeps you signed in after Google sign-in so you can place and view orders</td><td>Until you sign out</td></tr>
<tr><td>Google AdSense cookies</td><td>Advertising</td><td>Serve and measure ads on content pages</td><td>Set by Google, varies</td></tr>
<tr><td>Razorpay</td><td>Essential (when paying online)</td><td>Fraud prevention and payment processing</td><td>Set by Razorpay, varies</td></tr></tbody></table>
<h2>Advertising cookies</h2><p>When advertising is enabled, third-party vendors including Google use cookies to serve ads based on your prior visits to this and other websites. Google's use of advertising cookies enables it and its partners to serve ads to you based on your visit to our site and other sites on the internet.</p>
<ul><li>Choose <strong>Essential only</strong> and we ask Google to show non-personalised ads.</li><li>You can opt out of personalised advertising at <a href="https://adssettings.google.com" target="_blank" rel="noopener">Google Ads Settings</a>.</li><li>You can learn more at <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">How Google uses information from sites that use its services</a>.</li></ul>
<h2>Managing cookies</h2><p>You can block or delete cookies in your browser settings. If you clear local storage, your bag will be emptied. Blocking essential storage may stop the bag and checkout from working.</p>
<h2>More information</h2><p>See our <a href="privacy-policy.html">Privacy Policy</a> or <a href="contact.html">contact us</a>.</p>''')

# ---------------------------------------------------------------- 404
write("404.html", "Page not found | LUUMIYA", "The page you are looking for could not be found.",
      '<div class="wrap" style="padding:80px 20px;text-align:center"><h1>This page moved or never existed</h1><p class="muted">Check the address, or head back to the shop.</p><p><a class="btn" href="/index.html">Go to the homepage</a> <a class="btn ghost" href="/shop.html">Browse products</a></p></div>',
      robots="noindex", nav="")
# ---------------------------------------------------------------- sitemap, robots, favicon
urls = [("index.html", "1.0"), ("shop.html", "0.9")] + [(p, w) for p, w in pages_written if p not in ("index.html", "shop.html", "product.html")]
sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
for path, pr in dict(urls).items():
    loc = SITE + "/" if path == "index.html" else f"{SITE}/{path}"
    sm += f"  <url><loc>{loc}</loc><lastmod>{ISO}</lastmod><priority>{pr}</priority></url>\n"
sm += "</urlset>\n"
open(os.path.join(ROOT, "sitemap.xml"), "w").write(sm)
open(os.path.join(ROOT, "robots.txt"), "w").write(f"User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /cart.html\nDisallow: /checkout.html\nDisallow: /track.html\nDisallow: /account.html\n\nSitemap: {SITE}/sitemap.xml\n")
open(os.path.join(ROOT, "favicon.svg"), "w").write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 48"><rect width="40" height="48" rx="8" fill="#2A1634"/><path d="M8 40V21C8 13 13 8 20 8s12 5 12 13v19" fill="none" stroke="#C7A46A" stroke-width="3"/><circle cx="20" cy="27" r="4.5" fill="#fff"/></svg>')
print("Wrote", len(pages_written), "pages + sitemap.xml, robots.txt, favicon.svg")
