const productService = require('../services/product.service');
const prisma = require('../db/prisma');

async function verify() {
  console.log('--- Starting Pagination Correctness Verification ---');
  
  // 1. Ensure database has some products
  const count = await prisma.product.count();
  if (count < 100) {
    console.log(`Database only has ${count} products. Please run seeding first: npm run seed`);
    process.exit(1);
  }
  
  console.log(`Initial product count in DB: ${count}`);

  // 2. Fetch page 1 (size 20)
  console.log('\nStep 1: Fetching page 1 (limit=20)...');
  const page1 = await productService.getProducts({ limit: 20 });
  const p1Ids = page1.products.map(p => p.id);
  console.log(`Page 1 fetched. Product IDs: ${p1Ids.join(', ')}`);
  
  const lastItem = page1.products[page1.products.length - 1];
  console.log(`Cursor from last item of Page 1:`);
  console.log(`  - updatedAt: ${lastItem.updatedAt.toISOString()}`);
  console.log(`  - id: ${lastItem.id}`);

  // 3. Before fetching page 2, we fetch what the NEXT 20 products should be (control group)
  // to compare after the insertions.
  const expectedPage2 = await productService.getProducts({
    limit: 20,
    cursorUpdatedAt: lastItem.updatedAt.toISOString(),
    cursorId: lastItem.id
  });
  const expectedP2Ids = expectedPage2.products.map(p => p.id);
  console.log(`Control group (Expected Page 2 IDs): ${expectedP2Ids.join(', ')}`);

  // 4. Simulate inserting 50 new products
  console.log(`\nStep 2: Simulating 50 new product inserts...`);
  const insertedProducts = await productService.createSimulatedProducts(50);
  const insertedIds = insertedProducts.map(p => p.id);
  console.log(`Inserted 50 products. Top IDs: ${insertedIds.slice(0, 5).join(', ')}...`);

  // 5. Fetch page 2 using the cursor from Step 2
  console.log('\nStep 3: Fetching page 2 using the cursor from Page 1...');
  const page2 = await productService.getProducts({
    limit: 20,
    cursorUpdatedAt: lastItem.updatedAt.toISOString(),
    cursorId: lastItem.id
  });
  const p2Ids = page2.products.map(p => p.id);
  console.log(`Actual Page 2 fetched. Product IDs: ${p2Ids.join(', ')}`);

  // 6. Assertions
  console.log('\nStep 4: Running assertions...');
  
  // Assert A: None of the newly inserted items should show up on Page 2
  const overlap = p2Ids.filter(id => insertedIds.includes(id));
  if (overlap.length > 0) {
    console.error(`❌ ASSERTION FAILED: Newly inserted items appeared in page 2! IDs: ${overlap.join(', ')}`);
    process.exit(1);
  } else {
    console.log('✅ Assert A Passed: No newly inserted items appeared in Page 2.');
  }

  // Assert B: Actual Page 2 should match the Control Group (Expected Page 2)
  const isMatch = p2Ids.length === expectedP2Ids.length && p2Ids.every((val, idx) => val === expectedP2Ids[idx]);
  if (!isMatch) {
    console.error('❌ ASSERTION FAILED: Page 2 did not match the expected control group. Pagination order was disrupted!');
    console.error(`Expected: ${expectedP2Ids.join(', ')}`);
    console.error(`Actual:   ${p2Ids.join(', ')}`);
    process.exit(1);
  } else {
    console.log('✅ Assert B Passed: Actual Page 2 matches expected page 2 exactly. No duplicates or skips occurred.');
  }

  console.log('\n✨ PAGINATION CORRECTNESS VERIFICATION PASSED SUCCESSFULLY! ✨');
}

verify()
  .catch(err => {
    console.error('Error during verification:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
