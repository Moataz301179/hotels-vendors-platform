import { getProductImage } from './lib/marketplace/product-images.ts';

const cases = [
  {name:'Suez Canal Container Terminal', cat:'ose', expect:'gradient'},
  {name:'Suez Logistics Hub', cat:'ose', expect:'gradient'},
  {name:'Green Apple', cat:'fb', expect:'gradient'},
  {name:'HW4 - Wireless Charging Bluetooth Bedside Stereo Speaker Alarm Clock', cat:'it', expect:'gradient'},
  // regression checks: keys that must KEEP their photos
  {name:'POS Terminal / Payment Terminal', cat:'it', expect:'url'},
  {name:'Ingenico payment terminal', cat:'it', expect:'url'},
  {name:'USB Hub 7-Port', cat:'it', expect:'url'},
  {name:'Apple Juice (1L)', cat:'fb', expect:'gradient'},
  {name:'Red Apples (Fresh)', cat:'fb', expect:'url'},
  {name:'Bluetooth Speaker Portable', cat:'it', expect:'url'},
  {name:'Smart Speaker with Voice Assistant', cat:'it', expect:'url'},
  {name:'Mini Bar Fridge 40L', cat:'ffe', expect:'url'},
  {name:'Exhaust Hood', cat:'eng', expect:'url'},
  {name:'Frozen Salmon', cat:'fb', expect:'url'},
  {name:'Lobster', cat:'fb', expect:'url'},
  {name:'Tea Bags (1000 pcs)', cat:'fb', expect:'url'},
];

let fails = 0;
for (const c of cases) {
  const r = getProductImage({name: c.name, category: c.cat});
  const ok = (c.expect === 'gradient' && r.type !== 'url') || (c.expect === 'url' && r.type === 'url');
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${c.expect} | ${c.name} -> ${r.type}${r.src ? ' ' + r.src.substring(0,70) : ''}`);
  if (!ok) fails++;
}
console.log(fails === 0 ? 'ALL OK' : `${fails} FAILURES`);
