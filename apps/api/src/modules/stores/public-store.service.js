const Store = require('./store.model');
const { escapeRegex } = require('../../utils/escape-regex');

const SORTS = {
  name_asc: { name: 1, _id: 1 },
  name_desc: { name: -1, _id: -1 },
  latest: { createdAt: -1, _id: -1 },
};
const PUBLIC_FIELDS = 'name slug description logoUrl websiteUrl categoryIds';

function publicStore(store) {
  return {
    id: store._id.toString(),
    name: store.name,
    slug: store.slug,
    description: store.description,
    logoUrl: store.logoUrl,
    websiteUrl: store.websiteUrl,
    categoryIds: (store.categoryIds || []).map(String),
  };
}

async function listPublicStores({ search, categoryId, page, limit, sort }) {
  const filter = { status: 'active', isDeleted: false };
  if (categoryId) filter.categoryIds = categoryId;
  if (search) {
    const match = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: match }, { slug: match }];
  }
  const [stores, total] = await Promise.all([
    Store.find(filter).select(PUBLIC_FIELDS).sort(SORTS[sort]).skip((page - 1) * limit).limit(limit).lean(),
    Store.countDocuments(filter),
  ]);
  return {
    stores: stores.map(publicStore),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

async function getPublicStore(id) {
  const store = await Store.findOne({ _id: id, status: 'active', isDeleted: false }).select(PUBLIC_FIELDS).lean();
  return store ? publicStore(store) : null;
}

module.exports = { listPublicStores, getPublicStore, publicStore };
