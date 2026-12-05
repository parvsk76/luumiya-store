/* Starter catalogue. Admin panel se apne asli products + photos daalkar inhe delete kar dein.
   GST (Sept 2025 reform ke baad): apparel/footwear ≤ ₹2,500 per piece = 5%, uske upar 18%; cosmetics (HSN 3304) = 18%.
   Apne CA se HSN aur rate zaroor verify karwayein. */
window.SEED_PRODUCTS = [];
  { id:'LM-AV150', title:'Pure Aloe Vera Soothing Gel, 150 g', category:'Cosmetics', sku:'LM-COS-001', hsn:'3304', gst:18, mrp:499, price:349, stock:40, weight:180, featured:true, active:true,
    desc:'A cooling, lightweight gel for face and body. Aloe leaf juice and glycerin hydrate skin after sun, shaving or a long day outdoors. Absorbs without a sticky film, so it works under sunscreen or alone.',
    specs:['Net quantity: 150 g','Skin type: All','Key ingredients: Aloe barbadensis leaf juice, glycerin','Shelf life: 24 months from manufacture','Patch test before first use'],
    sizes:[], colors:[], origin:'India', maker:'Marketed by Vaani Trading, Kolkata, West Bengal, India', returnable:false, images:['/images/products/LM-AV150-1.jpg','/images/products/LM-AV150-2.jpg'] },
  { id:'LM-VC30', title:'Vitamin C + Niacinamide Brightening Serum, 30 ml', category:'Cosmetics', sku:'LM-COS-002', hsn:'3304', gst:18, mrp:899, price:649, stock:25, weight:90, featured:true, active:true,
    desc:'A daily serum that supports an even-looking tone and a fresh complexion. Use two to three drops on clean skin, morning or night, and follow with moisturiser. Always wear sunscreen during the day.',
    specs:['Net quantity: 30 ml','Skin type: Normal to oily','Key ingredients: Vitamin C, niacinamide','Shelf life: 18 months from manufacture','Cosmetic use only. Results vary by skin type.'],
    sizes:[], colors:[], origin:'India', maker:'Marketed by Vaani Trading, Kolkata, West Bengal, India', returnable:false, images:['/images/products/LM-VC30-1.jpg','/images/products/LM-VC30-2.jpg'] },
  { id:'LM-GLOW', title:'Daily Glow Skincare Combo', category:'Cosmetics', sku:'LM-COS-003', hsn:'3304', gst:18, mrp:1499, price:1099, stock:15, weight:350, featured:false, active:true,
    desc:'Soothing gel, brightening serum and a daily moisturiser packed together as a simple three-step routine.',
    specs:['Pack: Gel + Serum + Moisturiser','Skin type: All','Shelf life: 18 months from manufacture'],
    sizes:[], colors:[], origin:'India', maker:'Marketed by Vaani Trading, Kolkata, West Bengal, India', returnable:false, images:['/images/products/LM-GLOW-1.jpg','/images/products/LM-GLOW-2.jpg'] },
  { id:'LM-KURTA', title:'Cotton Relaxed Kurta Set', category:'Garments', sku:'LM-GAR-001', hsn:'6204', gst:5, mrp:1999, price:1299, stock:30, weight:420, featured:true, active:true,
    desc:'A breathable everyday kurta set in 100% cotton with a relaxed, tailored line. Soft against the skin and easy to wear through long Indian summers.',
    specs:['Fabric: 100% cotton','Fit: Relaxed','Wash care: Machine wash cold, dry in shade','Set includes: Kurta and pyjama'],
    sizes:['S','M','L','XL'], colors:['Ivory','Espresso'], origin:'India', maker:'Marketed by Vaani Trading, Kolkata, West Bengal, India', returnable:true, images:['/images/products/LM-KURTA-1.jpg','/images/products/LM-KURTA-2.jpg'] },
  { id:'LM-TEE', title:'Heavyweight Oversized Tee', category:'Garments', sku:'LM-GAR-002', hsn:'6109', gst:5, mrp:1199, price:799, stock:50, weight:280, featured:true, active:true,
    desc:'A structured 240 GSM combed-cotton tee with a drop shoulder. Holds its shape after washing and layers well.',
    specs:['Fabric: 240 GSM combed cotton','Fit: Oversized','Wash care: Cold wash, line dry'],
    sizes:['S','M','L','XL'], colors:['Plum','Champagne','White'], origin:'India', maker:'Marketed by Vaani Trading, Kolkata, West Bengal, India', returnable:true, images:['/images/products/LM-TEE-1.jpg','/images/products/LM-TEE-2.jpg'] },
  { id:'LM-CLOUD', title:'CloudWalk Daily Sneakers', category:'Footwear', sku:'LM-FOO-001', hsn:'6404', gst:5, mrp:2499, price:1699, stock:20, weight:750, featured:true, active:true,
    desc:'Cushioned all-day sneakers with a lightweight EVA sole and a breathable knit upper, made for walking and commuting.',
    specs:['Sole: EVA foam','Upper: Breathable knit','Closure: Lace-up','Care: Wipe with a damp cloth'],
    sizes:['6','7','8','9','10'], colors:['Espresso','Ivory'], origin:'India', maker:'Marketed by Vaani Trading, Kolkata, West Bengal, India', returnable:true, images:['/images/products/LM-CLOUD-1.jpg','/images/products/LM-CLOUD-2.jpg'] },
  { id:'LM-SLIDE', title:'Comfort Slides', category:'Footwear', sku:'LM-FOO-002', hsn:'6402', gst:5, mrp:899, price:599, stock:35, weight:400, featured:false, active:true,
    desc:'Soft-footbed ergonomic slides for home and quick outings. Quick-drying and easy to clean.',
    specs:['Sole: Rubber','Footbed: Contoured, cushioned','Care: Rinse and air dry'],
    sizes:['6','7','8','9','10'], colors:['Plum','Black'], origin:'India', maker:'Marketed by Vaani Trading, Kolkata, West Bengal, India', returnable:true, images:['/images/products/LM-SLIDE-1.jpg','/images/products/LM-SLIDE-2.jpg'] }
];
