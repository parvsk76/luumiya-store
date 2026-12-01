/* Dummy catalogue for testing. HSN and GST rates should be verified with your CA before going live. */
const SEED_PRODUCTS = [
  { id:'LM-AV150', title:'Luumiya Pure Aloe Vera Soothing Gel (150g)', category:'Cosmetics', sku:'LM-COS-001', hsn:'3304', gst:18, mrp:499, price:349, shipping:49, stock:40,
    desc:'Cooling, lightweight aloe gel for face and body.', variants:['Net Weight: 150g','Skin Type: All','Key Ingredients: Aloe Barbadensis Leaf Juice, Glycerin','Shelf Life: 24 months'], images:[] },
  { id:'LM-VC30', title:'Luumiya Vitamin C + Niacinamide Brightening Serum (30ml)', category:'Cosmetics', sku:'LM-COS-002', hsn:'3304', gst:18, mrp:899, price:649, shipping:0, stock:25,
    desc:'Brightens uneven tone and supports a clearer, even-looking complexion.', variants:['Volume: 30ml','Skin Type: Normal to oily','Key Ingredients: Vitamin C, Niacinamide','Shelf Life: 18 months'], images:[] },
  { id:'LM-GLOW', title:'Luumiya Daily Glow Skincare Combo', category:'Cosmetics', sku:'LM-COS-003', hsn:'3304', gst:18, mrp:1499, price:1099, shipping:0, stock:15,
    desc:'Gel, serum and moisturiser in one routine-ready pack.', variants:['Pack: Gel + Serum + Moisturiser','Skin Type: All','Shelf Life: 18 months'], images:[] },
  { id:'LM-KURTA', title:'Luumiya Cotton Relaxed Kurta Set', category:'Garments', sku:'LM-GAR-001', hsn:'6204', gst:5, mrp:1999, price:1299, shipping:0, stock:30,
    desc:'Breathable everyday kurta set with a relaxed silhouette.', variants:['Sizes: S, M, L, XL','Colors: Ivory, Espresso','Fabric: 100% Cotton','Fit: Relaxed','Wash Care: Machine wash cold'], images:[] },
  { id:'LM-TEE', title:'Luumiya Heavyweight Oversized Tee', category:'Garments', sku:'LM-GAR-002', hsn:'6109', gst:5, mrp:1199, price:799, shipping:49, stock:50,
    desc:'Structured 240 GSM cotton tee with a drop-shoulder fit.', variants:['Sizes: S, M, L, XL','Colors: Plum, Champagne, White','Fabric: 240 GSM Cotton','Fit: Oversized','Wash Care: Cold wash, line dry'], images:[] },
  { id:'LM-CLOUD', title:'Luumiya CloudWalk Daily Sneakers', category:'Footwear', sku:'LM-FOO-001', hsn:'6404', gst:18, mrp:2499, price:1699, shipping:0, stock:20,
    desc:'Cushioned all-day sneakers with a lightweight sole.', variants:['UK/India Sizes: 6, 7, 8, 9, 10','Colors: Espresso, Ivory','Sole Material: EVA foam'], images:[] },
  { id:'LM-SLIDE', title:'Luumiya Comfort Slides', category:'Footwear', sku:'LM-FOO-002', hsn:'6402', gst:5, mrp:899, price:599, shipping:49, stock:35,
    desc:'Soft-footbed slides for home and short outings.', variants:['UK/India Sizes: 6, 7, 8, 9, 10','Colors: Plum, Black','Sole Material: Rubber'], images:[] }
];
