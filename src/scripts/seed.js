const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Checking database status...');
  const count = await prisma.product.count();
  if (count >= 200000) {
    console.log(`Database already has ${count} products. Skipping seeding.`);
    return;
  }

  console.log(`Current product count: ${count}. Starting seeding of 200,000 products...`);
  
  const categories = ['Electronics', 'Clothing', 'Books', 'Home', 'Sports', 'Beauty'];
  const baseTime = new Date('2026-01-01T00:00:00.000Z');
  
  const batchSize = 5000;
  const totalCount = 200000;
  
  const start = Date.now();
  
  for (let i = 0; i < totalCount; i += batchSize) {
    const products = [];
    for (let j = 0; j < batchSize; j++) {
      const idx = i + j + 1;
      // Spacing timestamps by 1 second to ensure uniqueness and natural sorting
      const timestamp = new Date(baseTime.getTime() + idx * 1000);
      
      products.push({
        name: `Product ${idx}`,
        category: categories[Math.floor(Math.random() * categories.length)],
        price: Number((Math.random() * 1000 + 5).toFixed(2)),
        createdAt: timestamp,
        updatedAt: timestamp,
      });
    }
    
    await prisma.product.createMany({
      data: products,
    });
    
    const progress = (((i + batchSize) / totalCount) * 100).toFixed(0);
    console.log(`Seeded ${i + batchSize}/${totalCount} products (${progress}%)`);
  }
  
  const duration = ((Date.now() - start) / 1000).toFixed(2);
  console.log(`Seeding completed in ${duration} seconds!`);
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
