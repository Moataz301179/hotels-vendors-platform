import { requireActorRole } from '@/lib/v2-auth';
import { ProductBasket } from '@/components/procurement/product-basket';

export default async function RequirementBasketPage() {
  await requireActorRole(['HOTEL']);
  return <ProductBasket />;
}
