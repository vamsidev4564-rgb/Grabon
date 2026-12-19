const Category = require('./category.model');

async function categoryTransaction(work) {
  const session = await Category.startSession();
  try {
    return await session.withTransaction(() => work(session));
  } finally {
    await session.endSession();
  }
}

async function lockCategoryReferences(ids, session, requireActive = false) {
  // Reference writers and category deletion must write the same category
  // documents so concurrent transactions cannot create dangling references.
  const filter = { _id: { $in: ids }, isDeleted: false };
  if (requireActive) filter.status = 'active';
  const result = await Category.updateMany(
    filter, { $inc: { __v: 1 } }, { session, timestamps: false },
  );
  return result.matchedCount === ids.length;
}

module.exports = { categoryTransaction, lockCategoryReferences };
