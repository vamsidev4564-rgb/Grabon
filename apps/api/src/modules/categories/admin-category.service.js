const Category = require('./category.model');
const Store = require('../stores/store.model');
const Coupon = require('../coupons/coupon.model');
const { categoryTransaction } = require('./category-transaction');
const { escapeRegex } = require('../../utils/escape-regex');

class CategoryConflictError extends Error {}
class InvalidCategoryParentError extends Error {}
class CategoryInUseError extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

async function lockActiveRoot(id, session) {
  // The write serializes child creation and moves with parent deactivation.
  const parent = await Category.findOneAndUpdate(
    { _id: id, status: 'active', isDeleted: false, parentCategoryId: null },
    { $inc: { __v: 1 } },
    { new: true, session, timestamps: false },
  );
  if (!parent) throw new InvalidCategoryParentError();
}

function handleCategoryWriteError(error) {
  if (error.code === 11000 && error.keyPattern?.slug) throw new CategoryConflictError();
  throw error;
}

async function createAdminCategory(data, adminId) {
  try {
    const category = { ...data, createdBy: adminId, updatedBy: adminId };
    if (!data.parentCategoryId) return await Category.create(category);
    return await categoryTransaction(async (session) => {
      await lockActiveRoot(data.parentCategoryId, session);
      const [created] = await Category.create([category], { session });
      return created;
    });
  } catch (error) {
    return handleCategoryWriteError(error);
  }
}

async function updateAdminCategory(id, data, adminId) {
  try {
    return await categoryTransaction(async (session) => {
      const current = await Category.findOne({ _id: id, isDeleted: false }).session(session).lean();
      if (!current) return null;

      const parentId = data.parentCategoryId === undefined
        ? current.parentCategoryId?.toString() || null : data.parentCategoryId;
      if (parentId === id) throw new InvalidCategoryParentError();
      if (data.parentCategoryId) {
        const children = await Category.exists({ parentCategoryId: id, isDeleted: false }).session(session);
        if (children) throw new InvalidCategoryParentError();
      }
      if (parentId && (data.parentCategoryId !== undefined || data.status === 'active')) {
        await lockActiveRoot(parentId, session);
      }

      const changes = { ...data, updatedBy: adminId };
      const unset = {};
      for (const field of ['description', 'icon', 'imageUrl']) {
        if (changes[field] === null) {
          delete changes[field];
          unset[field] = 1;
        }
      }
      const update = { $set: changes };
      if (Object.keys(unset).length) update.$unset = unset;
      const category = await Category.findOneAndUpdate(
        { _id: id, isDeleted: false }, update, { new: true, runValidators: true, session },
      );
      if (category && !parentId && data.status === 'inactive') {
        await Category.updateMany(
          { parentCategoryId: id, isDeleted: false, status: 'active' },
          { $set: { status: 'inactive', updatedBy: adminId } }, { session },
        );
      }
      return category;
    });
  } catch (error) {
    return handleCategoryWriteError(error);
  }
}

async function deleteAdminCategory(id, adminId) {
  return categoryTransaction(async (session) => {
    // Mark first inside the transaction to serialize with hierarchy and
    // reference writers. Any failed check rolls this change back.
    const category = await Category.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { $set: { isDeleted: true, deletedAt: new Date(), deletedBy: adminId, updatedBy: adminId } },
      { new: true, session },
    );
    if (!category) return null;

    if (await Category.exists({ parentCategoryId: id, isDeleted: false }).session(session)) {
      throw new CategoryInUseError('Category has subcategories.');
    }
    if (await Store.exists({ categoryIds: id }).session(session)) {
      throw new CategoryInUseError('Category is referenced by stores.');
    }
    if (await Coupon.exists({ categoryIds: id }).session(session)) {
      throw new CategoryInUseError('Category is referenced by coupons.');
    }
    return category;
  });
}

async function listAdminCategories({ search, status, parentCategoryId, includeDeleted, page, limit }) {
  const filter = {};
  if (!includeDeleted) filter.isDeleted = false;
  if (status) filter.status = status;
  if (parentCategoryId !== undefined) filter.parentCategoryId = parentCategoryId;
  if (search) {
    const match = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: match }, { slug: match }];
  }
  const [categories, total] = await Promise.all([
    Category.find(filter).sort({ displayOrder: 1, name: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    Category.countDocuments(filter),
  ]);
  return { categories, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

module.exports = {
  createAdminCategory, updateAdminCategory, deleteAdminCategory, listAdminCategories,
  CategoryConflictError, InvalidCategoryParentError, CategoryInUseError,
};
