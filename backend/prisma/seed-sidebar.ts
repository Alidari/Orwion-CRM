/**
 * Seed script: populate bar slugs and create default departments for all companies.
 * Run: npx ts-node prisma/seed-sidebar.ts
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ı/g, 'i')
    .replace(/ğ/g, 'g').replace(/ş/g, 's').replace(/ç/g, 'c')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const DEFAULT_DEPARTMENTS = [
  { name: 'Ön Büro',      slug: 'on-buro',      icon: 'Hotel',    color: 'bg-green-500',  order: 0 },
  { name: 'F&B',           slug: 'fb',            icon: 'Utensils', color: 'bg-orange-500', order: 1 },
  { name: 'Teknik Servis', slug: 'teknik',        icon: 'Wrench',   color: 'bg-blue-500',   order: 2 },
  { name: 'Housekeeping',  slug: 'housekeeping',  icon: 'Sparkles', color: 'bg-purple-500', order: 3 },
  { name: 'Bilgi İşlem',   slug: 'bilgi-islem',   icon: 'Laptop',   color: 'bg-slate-600',  order: 4 },
];

const BAR_ICON_MAP: Record<string, string> = {
  lobby: 'Coffee',
  servis: 'Utensils',
  vitamin: 'Wine',
  havuz: 'Waves',
  plaj: 'Umbrella',
  amfi: 'Music',
  teras: 'Building',
};

async function main() {
  // 1. Populate bar slugs
  const bars = await prisma.bar.findMany();
  console.log(`Found ${bars.length} bars to process...`);
  
  for (const bar of bars) {
    if (bar.slug && bar.slug !== '') continue; // already has slug
    
    const slug = slugify(bar.name);
    const icon = BAR_ICON_MAP[slug] || 'Wine';
    
    await prisma.bar.update({
      where: { id: bar.id },
      data: { slug, icon, order: bars.filter(b => b.companyId === bar.companyId).indexOf(bar) },
    });
    console.log(`  Bar "${bar.name}" → slug: "${slug}", icon: "${icon}"`);
  }

  // 2. Create default departments for all companies
  const companies = await prisma.company.findMany();
  console.log(`\nFound ${companies.length} companies. Creating default departments...`);

  for (const company of companies) {
    const existing = await prisma.department.count({ where: { companyId: company.id } });
    if (existing > 0) {
      console.log(`  ${company.name}: already has ${existing} departments, skipping.`);
      continue;
    }

    for (const dept of DEFAULT_DEPARTMENTS) {
      await prisma.department.create({
        data: {
          companyId: company.id,
          ...dept,
        },
      });
    }
    console.log(`  ${company.name}: created ${DEFAULT_DEPARTMENTS.length} departments.`);
  }

  console.log('\n✅ Seed completed.');
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
