const { publicCategoryListSchema, publicCategoryIdSchema } = require('./public-category.schema');
const { listPublicCategories, getPublicCategory } = require('./public-category.service');

async function listCategories(req, res, next) {
  const parsed = publicCategoryListSchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Invalid category listing filters.' });
  try {
    const data = await listPublicCategories(parsed.data);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(new Error('Public category listing failed.'));
  }
}

async function getCategory(req, res, next) {
  const id = publicCategoryIdSchema.safeParse(req.params.id);
  if (!id.success) return res.status(404).json({ success: false, message: 'Category not found.' });
  try {
    const category = await getPublicCategory(id.data);
    if (!category) return res.status(404).json({ success: false, message: 'Category not found.' });
    return res.status(200).json({ success: true, data: { category } });
  } catch (error) {
    return next(new Error('Public category lookup failed.'));
  }
}

module.exports = { listCategories, getCategory };
