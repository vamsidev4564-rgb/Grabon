const express = require('express');
const { requireAdmin } = require('../admin/admin-auth.middleware');
const { createStore, listStores, updateStore, deleteStore } = require('./admin-store.controller');

const router = express.Router();
router.post('/', requireAdmin, createStore);
router.get('/', requireAdmin, listStores);
router.put('/:id', requireAdmin, updateStore);
router.delete('/:id', requireAdmin, deleteStore);

module.exports = router;
