const { publicStoreListSchema, publicStoreIdSchema } = require('./public-store.schema');
const { listPublicStores, getPublicStore } = require('./public-store.service');

async function listStores(req, res, next) {
  const parsed = publicStoreListSchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Invalid store listing filters.' });
  try {
    const data = await listPublicStores(parsed.data);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(new Error('Public store listing failed.'));
  }
}

async function getStore(req, res, next) {
  const id = publicStoreIdSchema.safeParse(req.params.id);
  if (!id.success) return res.status(404).json({ success: false, message: 'Store not found.' });
  try {
    const store = await getPublicStore(id.data);
    if (!store) return res.status(404).json({ success: false, message: 'Store not found.' });
    return res.status(200).json({ success: true, data: { store } });
  } catch (error) {
    return next(new Error('Public store lookup failed.'));
  }
}

module.exports = { listStores, getStore };
