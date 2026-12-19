const Store = require('./store.model');
const { categoryTransaction, lockCategoryReferences } = require('../categories/category-transaction');
const { escapeRegex } = require('../../utils/escape-regex');

class StoreConflictError extends Error {}
class InvalidStoreCategoriesError extends Error {}

async function writeWithCategories(categoryIds, work) {
  if (!categoryIds?.length) return work();
  return categoryTransaction(async (session) => {
    if (!await lockCategoryReferences(categoryIds, session)) throw new InvalidStoreCategoriesError();
    return work(session);
  });
}

function handleStoreWriteError(error) {
  // The unique slug index also handles simultaneous write requests.
  if (error.code === 11000 && error.keyPattern?.slug) throw new StoreConflictError();
  throw error;
}

async function createAdminStore(data, adminId) {
  try {
    return await writeWithCategories(data.categoryIds, async (session) => {
      const store = { ...data, createdBy: adminId, updatedBy: adminId };
      if (!session) return Store.create(store);
      const [created] = await Store.create([store], { session });
      return created;
    });
  } catch (error) {
    return handleStoreWriteError(error);
  }
}

async function updateAdminStore(id, data, adminId) {
  const changes = { ...data, updatedBy: adminId };
  const unset = {};
  for (const field of ['description', 'logoUrl']) {
    if (changes[field] === null) {
      delete changes[field];
      unset[field] = 1;
    }
  }
  const update = { $set: changes };
  if (Object.keys(unset).length) update.$unset = unset;
  try {
    return await writeWithCategories(data.categoryIds, (session) => Store.findOneAndUpdate(
      { _id: id, isDeleted: false }, update, { new: true, runValidators: true, ...(session && { session }) },
    ));
  } catch (error) {
    return handleStoreWriteError(error);
  }
}

async function deleteAdminStore(id, adminId) {
  return Store.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { $set: { isDeleted: true, deletedAt: new Date(), deletedBy: adminId, updatedBy: adminId } },
    { new: true },
  );
}

async function listAdminStores({ search, status, categoryId, includeDeleted, page, limit }) {
  const filter = {};
  if (!includeDeleted) filter.isDeleted = false;
  if (status) filter.status = status;
  if (categoryId) filter.categoryIds = categoryId;
  if (search) {
    const match = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: match }, { slug: match }];
  }

  const [stores, total] = await Promise.all([
    Store.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Store.countDocuments(filter),
  ]);
  return { stores, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

module.exports = { createAdminStore, updateAdminStore, deleteAdminStore, listAdminStores, StoreConflictError, InvalidStoreCategoriesError };
