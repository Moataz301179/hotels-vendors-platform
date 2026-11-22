/** Exact-name photo matches for reviewed specifications, never supplier inventory.
 * Unknown items have no generic category-cover fallback. */
const SPECIFICATION_IMAGES: Readonly<Record<string, string>> = {
  'Long-grain white rice': '/catalog/rice.jpg',
  'Wheat flour, all purpose': '/catalog/flour.jpg',
  'Sunflower cooking oil': '/catalog/oil.jpg',
  'Dry durum pasta': '/catalog/pasta.jpg',
  'Fresh shell eggs': '/catalog/eggs.jpg',
  'Frozen beef cubes': '/catalog/beef.jpg',
  'Frozen chicken breast': '/catalog/chicken.jpg',
  'Frozen white fish fillet': '/catalog/fish.jpg',
  'Black tea leaves': '/catalog/tea.jpg',
  'Roasted coffee beans': '/catalog/coffee.jpg',
  'Still mineral water, 330 ml': '/catalog/water.jpg',
  'Orange juice': '/catalog/juice.jpg',
  'Sliced white bread': '/catalog/bread.jpg',
  'White bath towel, 70 × 140 cm': '/catalog/bath-towel.jpg',
  'White fitted bed sheet, king size': '/catalog/bed-linen.jpg',
  'Stainless gastronorm food pan': '/catalog/gastronorm-pan.jpg',
  'Stainless steel gastronorm food pan': '/catalog/gastronorm-pan.jpg',
  'Tempered water tumbler': '/catalog/water-tumbler.jpg',
  'Commercial food storage container': '/catalog/food-storage.jpg',
  'Guest sewing kit': '/catalog/guest-sewing-kit.jpg',
  'Guest-room LED lamp': '/catalog/led-lamp.jpg',
  'Lobby armchair': '/catalog/lobby-armchair.jpg',
  'Hotel mattress, king size': '/catalog/hotel-mattress.jpg',
  'Laundry detergent for hotel linen': '/catalog/laundry-detergent.jpg',
  'Portable fire extinguisher': '/catalog/fire-extinguisher.jpg',
  'Guest-room smoke detector': '/catalog/smoke-detector.jpg',
  'Guest-room television': '/catalog/guest-tv.jpg',
  'Kitchen chef jacket': '/catalog/chef-uniform.jpg',
  'Housekeeping staff tunic': '/catalog/housekeeping-uniform.jpg',
};

export function specificationImage(name: string): string | null {
  return Object.prototype.hasOwnProperty.call(SPECIFICATION_IMAGES, name) ? SPECIFICATION_IMAGES[name] : null;
}
