const Category = require('./category.model');
const { escapeRegex } = require('../../utils/escape-regex');

const PUBLIC_FIELDS = 'name slug description icon imageUrl parentCategoryId displayOrder';

function publicCategory(category) {
  return {
    id: category._id.toString(),
    name: category.name,
    slug: category.slug,
    description: category.description,
    icon: category.icon,
    imageUrl: category.imageUrl,
    parentCategoryId: category.parentCategoryId?.toString() || null,
    displayOrder: category.displayOrder,
  };
}

async function listPublicCategories({ parentCategoryId, includeSubcategories, search, page, limit }) {
  const filter = { status: 'active', isDeleted: false };
  const empty = () => ({ categories: [], pagination: { page, limit, total: 0, totalPages: 0 } });
  if (parentCategoryId) {
    const parent = await Category.exists({
      _id: parentCategoryId, status: 'active', isDeleted: false, parentCategoryId: null,
    });
    if (!parent) return empty();
    filter.parentCategoryId = parentCategoryId;
  } else if (includeSubcategories) {
    const roots = await Category.find({ status: 'active', isDeleted: false, parentCategoryId: null })
      .select('_id').lean();
    filter.$or = [{ parentCategoryId: null }, { parentCategoryId: { $in: roots.map((root) => root._id) } }];
  } else {
    filter.parentCategoryId = null;
  }
  if (search) {
    const match = new RegExp(escapeRegex(search), 'i');
    const searchFilter = { $or: [{ name: match }, { slug: match }] };
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, searchFilter];
      delete filter.$or;
    } else {
      Object.assign(filter, searchFilter);
    }
  }
  const [categories, total] = await Promise.all([
    Category.find(filter).select(PUBLIC_FIELDS).sort({ displayOrder: 1, name: 1, _id: 1 })
      .skip((page - 1) * limit).limit(limit).lean(),
    Category.countDocuments(filter),
  ]);
  return { categories: categories.map(publicCategory), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

async function getPublicCategory(id) {
  const category = await Category.findOne({ _id: id, status: 'active', isDeleted: false })
    .select(PUBLIC_FIELDS).lean();
  if (!category) return null;
  if (category.parentCategoryId) {
    const parent = await Category.exists({
      _id: category.parentCategoryId, status: 'active', isDeleted: false, parentCategoryId: null,
    });
    if (!parent) return null;
  }
  return publicCategory(category);
}

module.exports = { listPublicCategories, getPublicCategory, publicCategory };
