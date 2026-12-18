import { getProductImage } from './lib/marketplace/product-images.ts';

const PRODUCTS = [
  // F&B
  {name:'Heinz Classic Mayonnaise 3kg', category:'fb'},
  {name:'Knorr Chicken Bouillon Cubes (6x120)', category:'fb'},
  {name:'Sheraton Natural Ghee 2kg', category:'fb'},
  {name:'Osterberg Crushed Passionfruit 1L', category:'fb'},
  {name:'Osterberg Caramel Syrup 1L', category:'fb'},
  {name:'Nescafe Gold 200gm', category:'fb'},
  {name:'Sunflower Cooking Oil 10L', category:'fb'},
  {name:'Pasta Penne Rigate 5kg', category:'fb'},
  {name:'Fine 2-Ply Napkins (150 pcs)', category:'fb'},
  {name:"Hellmann's Ketchup 5kg x4", category:'fb'},
  {name:'Mainz Classic Cheese Sauce 1kg', category:'fb'},
  {name:'Mineral Water 1.5L (Case of 12)', category:'fb'},
  {name:'Canola Cooking Oil 5L', category:'fb'},
  {name:'Long Grain Rice 25kg', category:'fb'},
  {name:'Canned Tomatoes (24x400g)', category:'fb'},
  {name:'Mixed Fruit Jam 1kg', category:'fb'},
  {name:'Tea Bags (1000 pcs)', category:'fb'},
  {name:'White Sugar 25kg', category:'fb'},
  {name:'Canned Tuna in Oil 1.88kg', category:'fb'},
  {name:'Plain Flour 25kg', category:'fb'},
  // Linens
  {name:'100% Cotton Bed Sheet - Twin', category:'lin'},
  {name:'100% Cotton Bed Sheet - Queen', category:'lin'},
  {name:'100% Cotton Bed Sheet - King', category:'lin'},
  {name:'Bath Towel 500 GSM (70x140cm)', category:'lin'},
  {name:'Hand Towel 400 GSM (50x90cm)', category:'lin'},
  {name:'Face Towel 350 GSM (30x50cm)', category:'lin'},
  {name:'Bath Mat (50x80cm)', category:'lin'},
  {name:'Terry Bathrobe (Luxury)', category:'lin'},
  {name:'Pillow Case (50x70cm)', category:'lin'},
  {name:'Duvet Cover - Queen', category:'lin'},
  {name:'Duvet Cover - King', category:'lin'},
  {name:'Mattress Protector - Queen', category:'lin'},
  {name:'Hotel Pillow - Premium Down', category:'lin'},
  {name:'Tablecloth - Banquet 180x180cm', category:'lin'},
  {name:'Tablecloth - Banquet 240x240cm', category:'lin'},
  {name:'Napkin - Polyester 50x50cm', category:'lin'},
  // Guest amenities
  {name:'Shampoo 30ml - Premium', category:'gra'},
  {name:'Shower Gel 30ml - Premium', category:'gra'},
  {name:'Conditioner 30ml - Premium', category:'gra'},
  {name:'Body Lotion 30ml - Premium', category:'gra'},
  {name:'Facial Soap 20g - Wrapped', category:'gra'},
  {name:'Hotel Slippers - Non-woven White', category:'gra'},
  {name:'Hotel Slippers - Terry Plush', category:'gra'},
  {name:'Dental Kit', category:'gra'},
  {name:'Shaving Kit', category:'gra'},
  {name:'Sewing Kit', category:'gra'},
  {name:'Shower Cap', category:'gra'},
  {name:'Shoe Mitt / Shoe Shine Cloth', category:'gra'},
  {name:'Vanity Kit (Cotton Buds + Pads)', category:'gra'},
  {name:'Premium Amenity Dispenser 400ml', category:'gra'},
  {name:'Liquid Hand Soap Refill 1L', category:'gra'},
  // Housekeeping
  {name:'All-Purpose Cleaner 1L', category:'hk'},
  {name:'Toilet Cleaner 1L', category:'hk'},
  {name:'Glass Cleaner 1L', category:'hk'},
  {name:'Floor Cleaner 1L', category:'hk'},
  {name:'Laundry Detergent 5kg', category:'hk'},
  {name:'Fabric Softener 5L', category:'hk'},
  {name:'Dishwashing Liquid 1L', category:'hk'},
  {name:'Industrial Trash Bags 50-Gallon', category:'hk'},
  {name:'Toilet Paper Jumbo Roll 2-Ply', category:'hk'},
  {name:'Paper Towel Roll - Commercial', category:'hk'},
  // FFE
  {name:'Porcelain Dinner Plate 10 inch', category:'ffe'},
  {name:'Porcelain Salad Plate 8 inch', category:'ffe'},
  {name:'Glass Tumbler 300ml', category:'ffe'},
  {name:'Wine Glass - Stemmed 250ml', category:'ffe'},
  {name:'Coffee Cup & Saucer Set', category:'ffe'},
  {name:'Stainless Steel Flatware Set', category:'ffe'},
  {name:'Buffet Chafing Dish - Full Size', category:'ffe'},
  {name:'Polycarbonate Plate 10 inch', category:'ffe'},
  {name:'LED Bulb 12W - Warm White', category:'ffe'},
  {name:'LED Downlight 15W - Panel', category:'ffe'},
  {name:'Hotel Bedside Table (50x40cm)', category:'ffe'},
  {name:'Hotel Desk (120x60cm)', category:'ffe'},
  {name:'Hotel Luggage Rack', category:'ffe'},
  {name:'Mini Bar Fridge 40L', category:'ffe'},
  {name:'Hair Dryer 1800W - Wall Mounted', category:'ffe'},
];

let mismatches = 0;
let fallbacks = 0;

for (const p of PRODUCTS) {
  const r = getProductImage({name: p.name, category: p.category});
  if (r.type === 'url') {
    console.log(`URL | ${p.category} | ${p.name} | ${r.src}`);
    // Check for known wrong-subject patterns
    const wrong = [
      ['roll', 'bread'], ['smart', 'lock'], ['panel', 'switch'], 
      ['sheet', 'bed'], ['oil', 'olive'], ['bath', 'skincare'],
      ['cotton', 'fabric'], ['shower', 'toiletry'], ['card', 'lock'],
      ['led', 'workbench'], ['kitchen_roll', 'bread'], ['container', 'glass'],
      ['towel', 'toiletry'], ['paint', 'roller'], ['spray', 'bottle'],
    ];
    let isWrong = false;
    for (const [kw, wrongSubject] of wrong) {
      if (p.name.toLowerCase().includes(kw) && r.src.includes(wrongSubject)) {
        console.log(`  >>> WRONG: ${kw} matched ${p.name} -> shows ${wrongSubject}`);
        isWrong = true;
        mismatches++;
      }
    }
    if (!isWrong) {
      console.log(`  OK: ${p.name} -> ${r.src.substring(0,80)}`);
    }
  } else {
    console.log(`GRADIENT | ${p.category} | ${p.name}`);
    fallbacks++;
  }
}
console.log(`\nTotal: ${PRODUCTS.length} products, ${mismatches} mismatches, ${fallbacks} fallbacks to gradient`);
