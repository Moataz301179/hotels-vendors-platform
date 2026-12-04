import { prisma } from '@/lib/prisma';
import { publicPageMetadata } from '@/lib/seo';
import { publicMarketplaceDirectoryProfileWhere } from '@/lib/directory/public-marketplace';
import { publicDirectoryFields, publicDirectoryText } from '@/lib/directory/public-directory-profile';
import { firstDirectoryImage } from '@/lib/directory/listing-visual';
import { MarketplaceDirectory } from '@/components/marketing/marketplace-directory';
import { getRealSupplierProducts, getRealSupplierProductsByIds } from '@/lib/catalog/real-supplier-catalog';

export const metadata = publicPageMetadata(
  'Hospitality Vendor Sourcing',
  'Discover hospitality products and submit a sourcing requirement through the HOTELSVENDORS procurement network.',
  '/marketplace',
);

// Public listings must reflect verified live records at request time, not build-time database access.
export const dynamic = 'force-dynamic';

export default async function MarketplacePage({ searchParams }: { searchParams: Promise<{ category?: string | string[]; productId?: string | string[] }> }) {
  const query = await searchParams;
  const selectedCategory = typeof query.category === 'string' ? query.category : undefined;
  const selectedProductId = typeof query.productId === 'string' ? query.productId : undefined;
  const directoryProfiles = await prisma.directoryProfile.findMany({
    where: publicMarketplaceDirectoryProfileWhere,
    select: { id: true, itemType: true, name: true, nameAr: true, category: true, subcategory: true, unitOfMeasure: true, purchaseUnit: true, images: true, description: true, attributes: true },
    orderBy: [{ category: 'asc' }, { name: 'asc' }], take: 1000,
  }).catch(() => null);
  const entries = directoryProfiles?.flatMap((profile) => {
    const category = profile.category ?? null;
    const fields = publicDirectoryFields(profile);
    const image = firstDirectoryImage(profile.images, profile.attributes);
    return fields ? [{ id: profile.id, itemType: profile.itemType, ...fields, category, image, description: publicDirectoryText(profile.description) }] : [];
  }) ?? [];
  const unavailable = directoryProfiles === null;
  const selectedProduct = selectedProductId ? getRealSupplierProductsByIds([selectedProductId]) : [];
  const refreshedProducts = selectedProduct.length
    ? selectedProduct
    : getRealSupplierProductsByIds([
        '9b062488ecac2fa415fd8aab222250ee', '34167b5886de2bd5fd18f78218cf56b1',
        'b894957acf012a5d45bbbfc33c966c96', '04014845e926d7a3e499cba3ebaaca41',
        '6228b9ff227126d918e3948daad04420', 'c7236d7d95534097e17489fecae45adb',
        '9048caddf1ee323343ad6573680016e3',
      ]);
  const featuredIds = new Set(refreshedProducts.map(product => product.id));
  const realSupplierProducts = [...refreshedProducts, ...getRealSupplierProducts(36, 3).filter(product => !featuredIds.has(product.id))];
  return <main className="hv-public-page hv-marketplace">
    <MarketplaceDirectory entries={entries} products={realSupplierProducts} initialCategory={selectedCategory} unavailable={unavailable} />
  </main>;
}
