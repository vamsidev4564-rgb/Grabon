const { createCategorySchema, updateCategorySchema, categoryIdSchema, listCategoriesSchema } = require('./admin-category.schema');
const { createAdminCategory, updateAdminCategory, deleteAdminCategory, listAdminCategories, CategoryConflictError, InvalidCategoryParentError, CategoryInUseError } = require('./admin-category.service');

async function createCategory(req, res, next) {
  const parsed = createCategorySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Invalid category details.' });
  try {
    const category = await createAdminCategory(parsed.data, req.admin.id);
    return res.status(201).json({ success: true, data: { category } });
  } catch (error) {
    if (error instanceof CategoryConflictError) {
      return res.status(409).json({ success: false, message: 'A category with this slug already exists.' });
    }
    if (error instanceof InvalidCategoryParentError) {
      return res.status(400).json({ success: false, message: 'Parent must be an active, non-deleted root category.' });
    }
    return next(new Error('Category creation failed.'));
  }
}

async function listCategories(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const parsed = listCategoriesSchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Invalid category listing filters.' });
  try {
    const data = await listAdminCategories(parsed.data);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(new Error('Category listing failed.'));
  }
}

async function updateCategory(req, res, next) {
  const id = categoryIdSchema.safeParse(req.params.id);
  const parsed = updateCategorySchema.safeParse(req.body);
  if (!id.success || !parsed.success) {
    return res.status(400).json({ success: false, message: 'Invalid category update details.' });
  }
  try {
    const category = await updateAdminCategory(id.data, parsed.data, req.admin.id);
    if (!category) return res.status(404).json({ success: false, message: 'Category not found.' });
    return res.status(200).json({ success: true, data: { category } });
  } catch (error) {
    if (error instanceof CategoryConflictError) {
      return res.status(409).json({ success: false, message: 'A category with this slug already exists.' });
    }
    if (error instanceof InvalidCategoryParentError) {
      return res.status(400).json({ success: false, message: 'Invalid category hierarchy. Parents must be active root categories, and categories with children cannot be moved.' });
    }
    return next(new Error('Category update failed.'));
  }
}

async function deleteCategory(req, res, next) {
  const id = categoryIdSchema.safeParse(req.params.id);
  if (!id.success) return res.status(400).json({ success: false, message: 'Invalid category ID.' });
  try {
    const category = await deleteAdminCategory(id.data, req.admin.id);
    if (!category) return res.status(404).json({ success: false, message: 'Category not found.' });
    return res.status(200).json({ success: true, message: 'Category deleted successfully.' });
  } catch (error) {
    if (error instanceof CategoryInUseError) {
      return res.status(409).json({ success: false, message: error.reason });
    }
    return next(new Error('Category deletion failed.'));
  }
}

module.exports = { createCategory, listCategories, updateCategory, deleteCategory };
