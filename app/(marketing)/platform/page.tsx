import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { publicPageMetadata } from '@/lib/seo';
import { publicMarketplaceDirectoryProfileWhere } from '@/lib/directory/public-marketplace';
import { publicDirectoryFields } from '@/lib/directory/public-directory-profile';
import { firstDirectoryImage } from '@/lib/directory/listing-visual';
import { operatingCategory } from '@/lib/directory/operating-category';
import { supplierVisualsWithImages, supplierVisualOperatingGroup } from '@/lib/registry/supplier-visuals';
import { PlatformOperatingIndex, type PlatformDirectoryRecord, type PlatformOperatingArea } from '@/components/marketing/platform-operating-index';
import '../home.css';

export const metadata = publicPageMetadata(
  'Hospitality Procurement Platform',
  'Trace hotel requirements through seven operating areas, reviewed DirectoryProfile records, supplier media and accountable procurement handoffs.',
  '/platform',
);

export const dynamic = 'force-dynamic';

const OPERATING_AREA_DEFINITIONS = [
  {
    id: 'food-beverage',
    index: '01',
    title: 'Food & beverage',
    description: 'Ingredients, beverages, kitchen lines and table-service specifications.',
    groups: ['Restaurants & bars'],
  },
  {
    id: 'housekeeping',
    index: '02',
    title: 'Housekeeping & laundry',
    description: 'Cleaning inputs, linen, textile care and room-turnover supplies.',
    groups: ['Housekeeping & laundry'],
  },
  {
    id: 'guest-rooms',
    index: '03',
    title: 'Guest rooms & amenities',
    description: 'In-room amenities, replenishment and guest-facing operating supplies.',
    groups: ['Guest rooms & amenities'],
  },
  {
    id: 'engineering',
    index: '04',
    title: 'Engineering & maintenance',
    description: 'Building systems, replacement parts and planned maintenance inputs.',
    groups: ['Engineering & maintenance'],
  },
  {
    id: 'ffe-outdoor',
    index: '05',
    title: 'FF&E & outdoor',
    description: 'Guestroom, lobby, pool and outdoor furniture requirements.',
    groups: ['Furniture, fixtures & outdoor'],
  },
  {
    id: 'systems-compliance',
    index: '06',
    title: 'Systems & compliance',
    description: 'Hotel technology, safety controls and inspection requirements.',
    groups: ['Hotel technology', 'Safety & compliance'],
  },
  {
    id: 'services-uniforms',
    index: '07',
    title: 'Services & uniforms',
    description: 'Specialist operating services and role-specific workwear.',
    groups: ['Hotel services', 'Uniforms & workwear'],
  },
] as const;

type AreaDefinition = (typeof OPERATING_AREA_DEFINITIONS)[number];

function areaForGroup(group: string): AreaDefinition | null {
  return OPERATING_AREA_DEFINITIONS.find((area) => (area.groups as readonly string[]).includes(group)) ?? null;
}

export default async function Platform() {
  const directoryProfiles = await prisma.directoryProfile.findMany({
    where: publicMarketplaceDirectoryProfileWhere,
    select: {
      id: true,
      itemType: true,
      name: true,
      nameAr: true,
      category: true,
      subcategory: true,
      unitOfMeasure: true,
      purchaseUnit: true,
      description: true,
      images: true,
      attributes: true,
    },
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
    take: 1200,
  }).catch(() => null);

  const grouped = new Map<string, PlatformDirectoryRecord[]>(
    OPERATING_AREA_DEFINITIONS.map((area) => [area.id, []]),
  );
  for (const profile of directoryProfiles ?? []) {
    const fields = publicDirectoryFields(profile);
    if (!fields) continue;
    const operatingArea = operatingCategory(fields.category, fields.name);
    const destination = areaForGroup(operatingArea.group);
    if (!destination) continue;

    const directoryImage = firstDirectoryImage(profile.images, profile.attributes);
    grouped.get(destination.id)?.push({
      id: profile.id,
      name: fields.name,
      itemType: profile.itemType,
      category: fields.category,
      subcategory: fields.subcategory,
      unitOfMeasure: fields.unitOfMeasure ?? profile.purchaseUnit,
      image: directoryImage,
      imageSource: directoryImage ? 'directory' : 'specification',
    });
  }

  const supplierVisuals = supplierVisualsWithImages();

  const areas: PlatformOperatingArea[] = OPERATING_AREA_DEFINITIONS.map((definition) => {
    const records = grouped.get(definition.id) ?? [];
    const visuals = supplierVisuals
      .filter((visual) => (definition.groups as readonly string[]).includes(supplierVisualOperatingGroup(visual)))
      .slice(0, 32);
    const orderedRecords = [...records].sort((left, right) => {
      const mediaDifference = Number(Boolean(right.image)) - Number(Boolean(left.image));
      return mediaDifference || left.name.localeCompare(right.name);
    });
    return {
      id: definition.id,
      index: definition.index,
      title: definition.title,
      description: definition.description,
      count: records.length,
      records: orderedRecords.slice(0, 8),
      visuals,
    };
  });

  return <main className="hv-public-page hv-platform-architecture">
    <PlatformOperatingIndex
      areas={areas}
      totalRecords={areas.reduce((total, area) => total + area.count, 0)}
      databaseAvailable={directoryProfiles !== null}
    />

    <section className="hv-arch-close">
      <div className="shell">
        <div>
          <span>CONTROLLED HANDOFF</span>
          <h2>Start with the property. Keep authority with the organization.</h2>
        </div>
        <Link href="/register" className="btn btn-blue">Create your workspace <ArrowRight size={15} aria-hidden="true" /></Link>
      </div>
    </section>
  </main>;
}
