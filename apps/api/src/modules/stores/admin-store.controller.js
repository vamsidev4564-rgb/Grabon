const { createStoreSchema, updateStoreSchema, listStoresSchema, storeIdSchema } = require('./admin-store.schema');
const { createAdminStore, updateAdminStore, deleteAdminStore, listAdminStores, StoreConflictError, InvalidStoreCategoriesError } = require('./admin-store.service');

async function createStore(req, res, next) {
  const parsed = createStoreSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Invalid store details.' });
  try {
    const store = await createAdminStore(parsed.data, req.admin.id);
    return res.status(201).json({ success: true, data: { store } });
  } catch (error) {
    if (error instanceof StoreConflictError) {
      return res.status(409).json({ success: false, message: 'A store with this slug already exists.' });
    }
    if (error instanceof InvalidStoreCategoriesError) {
      return res.status(400).json({ success: false, message: 'One or more categories do not exist or are deleted.' });
    }
    return next(new Error('Store creation failed.'));
  }
}

async function listStores(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const parsed = listStoresSchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Invalid store listing filters.' });
  try {
    const data = await listAdminStores(parsed.data);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(new Error('Store listing failed.'));
  }
}

async function updateStore(req, res, next) {
  const id = storeIdSchema.safeParse(req.params.id);
  const parsed = updateStoreSchema.safeParse(req.body);
  if (!id.success || !parsed.success) {
    return res.status(400).json({ success: false, message: 'Invalid store update details.' });
  }
  try {
    const store = await updateAdminStore(id.data, parsed.data, req.admin.id);
    if (!store) return res.status(404).json({ success: false, message: 'Store not found.' });
    return res.status(200).json({ success: true, data: { store } });
  } catch (error) {
    if (error instanceof StoreConflictError) {
      return res.status(409).json({ success: false, message: 'A store with this slug already exists.' });
    }
    if (error instanceof InvalidStoreCategoriesError) {
      return res.status(400).json({ success: false, message: 'One or more categories do not exist or are deleted.' });
    }
    return next(new Error('Store update failed.'));
  }
}

async function deleteStore(req, res, next) {
  const id = storeIdSchema.safeParse(req.params.id);
  if (!id.success) return res.status(400).json({ success: false, message: 'Invalid store ID.' });
  try {
    const store = await deleteAdminStore(id.data, req.admin.id);
    if (!store) return res.status(404).json({ success: false, message: 'Store not found.' });
    return res.status(200).json({ success: true, message: 'Store deleted successfully.' });
  } catch (error) {
    return next(new Error('Store deletion failed.'));
  }
}

module.exports = { createStore, listStores, updateStore, deleteStore };
