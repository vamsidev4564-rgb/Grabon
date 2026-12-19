const { nodeEnv, mongodbUri, mongodbDnsServers } = require('../apps/api/src/config/env');

if (nodeEnv === 'production') {
  throw new Error('Refusing to seed the production database. Use a development environment.');
}

if (mongodbUri.startsWith('mongodb+srv://')) {
  require('../apps/api/src/config/mongo-dns').configureMongoDns(mongodbDnsServers);
}

const { connectDatabase, disconnectDatabase } = require('../apps/api/src/config/database');
const Category = require('../apps/api/src/modules/categories/category.model');
const Store = require('../apps/api/src/modules/stores/store.model');

const categories = [
  { name: 'Electronics', slug: 'electronics', description: 'Offers on phones, computers, appliances, and other electronics.' },
  { name: 'Fashion', slug: 'fashion', description: 'Deals on clothing, footwear, accessories, and fashion brands.' },
  { name: 'Food & Dining', slug: 'food-and-dining', description: 'Offers from food delivery, dining, and restaurant brands.' },
  { name: 'Grocery', slug: 'grocery', description: 'Savings on groceries and everyday essentials.' },
  { name: 'Beauty', slug: 'beauty', description: 'Offers on beauty, skincare, and personal care.' },
  { name: 'Travel', slug: 'travel', description: 'Deals on flights, hotels, and travel bookings.' },
  { name: 'Entertainment', slug: 'entertainment', description: 'Offers on entertainment, streaming, and events.' },
  { name: 'Home & Kitchen', slug: 'home-and-kitchen', description: 'Savings on home, kitchen, and household items.' },
];

const stores = [
  { name: 'Amazon', slug: 'amazon', websiteUrl: 'https://www.amazon.in/', categories: ['electronics', 'grocery', 'home-and-kitchen'] },
  { name: 'Flipkart', slug: 'flipkart', websiteUrl: 'https://www.flipkart.com/', categories: ['electronics', 'home-and-kitchen'] },
  { name: 'Myntra', slug: 'myntra', websiteUrl: 'https://www.myntra.com/', categories: ['fashion'] },
  { name: 'AJIO', slug: 'ajio', websiteUrl: 'https://www.ajio.com/', categories: ['fashion'] },
  { name: 'Swiggy', slug: 'swiggy', websiteUrl: 'https://www.swiggy.com/', categories: ['food-and-dining', 'grocery'] },
  { name: 'Zomato', slug: 'zomato', websiteUrl: 'https://www.zomato.com/', categories: ['food-and-dining'] },
  { name: 'Nykaa', slug: 'nykaa', websiteUrl: 'https://www.nykaa.com/', categories: ['beauty'] },
  { name: 'MakeMyTrip', slug: 'makemytrip', websiteUrl: 'https://www.makemytrip.com/', categories: ['travel'] },
];

async function createIfMissing(Model, record) {
  const existing = await Model.findOne({ slug: record.slug });
  if (existing) return false;
  try {
    await Model.create(record);
    return true;
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.slug) return false;
    throw error;
  }
}

async function seedCatalogue() {
  await connectDatabase(mongodbUri);
  const categoryIds = new Map();
  let categoriesCreated = 0;
  let storesCreated = 0;

  try {
    for (const [index, category] of categories.entries()) {
      categoriesCreated += Number(await createIfMissing(Category, {
        ...category,
        icon: category.slug,
        displayOrder: (index + 1) * 10,
        status: 'active',
      }));
      const savedCategory = await Category.findOne({ slug: category.slug }).select('_id');
      categoryIds.set(category.slug, savedCategory._id);
    }

    for (const store of stores) {
      const { categories: storeCategories, ...fields } = store;
      const categoryReferences = storeCategories.map((slug) => categoryIds.get(slug));
      storesCreated += Number(await createIfMissing(Store, {
        ...fields,
        categoryIds: categoryReferences,
        status: 'active',
      }));
    }

    console.log(`Catalogue ready: ${categoriesCreated} categories and ${storesCreated} stores added; existing records were preserved.`);
    console.log('No coupons were created. Add current offer details through the admin tools before publishing live deals.');
  } finally {
    await disconnectDatabase();
  }
}

seedCatalogue().catch((error) => {
  console.error(error.message || 'Catalogue setup failed.');
  process.exitCode = 1;
});
