/**
 * Refresh only the seven owner-selected products from reviewed first-party
 * originals. Never crawl category icons, invent products, upscale thumbnails,
 * change product IDs, or touch the database.
 *
 * node scripts/harvest-verified-products.mjs          downloads for inspection
 * node scripts/harvest-verified-products.mjs --apply updates the local manifest
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url));
const manifestPath = join(root, 'data/verified-supplier-products.json');
const products = [
  {
    id: '9b062488ecac2fa415fd8aab222250ee', title: 'Classic Tea', packSize: '100 g',
    page: 'https://arabiatea.com/product/100-g-package-classic-tea/',
    image: 'https://arabiatea.com/wp-content/uploads/2026/02/Classic-100g.webp',
  },
  {
    id: '34167b5886de2bd5fd18f78218cf56b1', title: 'Esteem® DRY ALL | Rinse Aid and Dryer for Ecolab Dishwashers',
    page: 'https://alrawdaegypt.com/en/category/cleaning-disinfection-sterilization',
    image: 'https://alrawdaegypt.com/media/alrawda-media/2026/07/2290c668-030b-4ea5-8c1f-2486fed8bfdc-ecolab-esteam-dry-all-3.78--.png',
  },
  {
    id: 'b894957acf012a5d45bbbfc33c966c96', title: 'Elrabeh Juice', packSize: '250 ml',
    page: 'https://elrabehfood.com/',
    image: 'https://elrabehfood.com/wp-content/uploads/2026/03/Artboard-3.png',
  },
  {
    id: '04014845e926d7a3e499cba3ebaaca41', title: 'منظف ومطهر ومعطر أرضيات تكنو فائق التركيز', packSize: '1 L',
    page: 'https://www.rt-entrepreneurs.com/shop/rtiva-multisan-extra-techno-super-concentrated-techno-floor-cleaner-disinfectant-27',
    image: 'https://www.rt-entrepreneurs.com/web/image/product.product/361/image_1920',
  },
  {
    id: '6228b9ff227126d918e3948daad04420', title: 'Turkish coffee Dark Plain', packSize: '250 g',
    page: 'https://globalbeanscairo.com/products/turkish-coffee-dark-plain',
    image: 'https://globalbeanscairo.com/cdn/shop/files/WhatsAppImage2026-11-14at6.19.48PM_87c52dbe-cd6c-4970-8a92-c12305fff749.jpg?v=1794851838',
  },
  {
    id: 'c7236d7d95534097e17489fecae45adb', title: 'Towels',
    // The supplier's existing catalogue resolves to this first-party site host.
    page: 'https://cottonandmore.premiumasp.net/',
    image: 'https://cottonandmore.premiumasp.net/template/images/towels.jpg',
  },
  {
    id: '9048caddf1ee323343ad6573680016e3', title: 'Hotel Furniture',
    page: 'https://gloria-furniture.com/en/product-category/hotel-furniture-en/',
    image: 'https://gloria-furniture.com/wp-content/uploads/2024/02/web-gloria-12.jpg',
  },
];

async function originalImage(url) {
  const host = new URL(url).hostname;
  let response;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: 'error' });
      if (response.status >= 500 && attempt < 2) { await response.body?.cancel(); continue; }
      break;
    } catch (error) { if (attempt === 2) throw error; }
  }
  if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) {
    throw new Error(`${host}: expected an original image, received HTTP ${response.status}`);
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of response.body) {
    length += chunk.length;
    if (length > 20 * 1024 * 1024) throw new Error(`${host}: image exceeds 20 MB`);
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  const { width, height, format } = await sharp(bytes, { limitInputPixels: 40000000 }).metadata();
  if (!width || !height || Math.min(width, height) < 600 || Math.max(width / height, height / width) > 3) {
    throw new Error(`${host}: reject thumbnail/banner (${width} × ${height})`);
  }
  if (!['jpeg', 'png', 'webp'].includes(format)) throw new Error(`${host}: unsupported original format`);
  return { bytes, width, height, extension: format === 'jpeg' ? 'jpg' : format };
}

const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const refreshed = [];
for (const product of products) {
  const record = manifest.items.find((item) => item.id === product.id);
  if (!record) throw new Error(`Missing stable product ID: ${product.id}`);
  const { bytes, width, height, extension } = await originalImage(product.image);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const imageUrl = `/suppliers/products/${record.supplierId}-${sha256.slice(0, 14)}.${extension}`;
  const destination = join(root, 'public', imageUrl);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, bytes); // Preserve the original pixels; never upscale or crop.
  refreshed.push({ id: product.id, productTitle: product.title, imageUrl,
    ...(product.packSize ? { packSize: product.packSize } : {}),
    sourcePage: product.page, sourceImageUrl: product.image,
    imageDimensions: { width, height }, imageSha256: sha256, fetchedAt: new Date().toISOString(),
  });
  console.log(`${product.title}: ${width} × ${height} → ${imageUrl}`);
}

if (process.argv.includes('--apply')) {
  for (const update of refreshed) Object.assign(manifest.items.find((item) => item.id === update.id), update);
  manifest.generatedAt = new Date().toISOString();
  const temporary = `${manifestPath}.tmp`;
  await writeFile(temporary, `${JSON.stringify(manifest, null, 2)}\n`);
  await rename(temporary, manifestPath);
  console.log('Updated seven local product records. All other records and IDs preserved.');
} else {
  console.log('Originals downloaded for visual inspection. Re-run with --apply to update the local manifest.');
}
