const express = require('express');
const { requireAdmin } = require('../admin/admin-auth.middleware');
const { createCategory, listCategories, updateCategory, deleteCategory } = require('./admin-category.controller');

const router = express.Router();
router.post('/', requireAdmin, createCategory);
router.get('/', requireAdmin, listCategories);
router.put('/:id', requireAdmin, updateCategory);
router.delete('/:id', requireAdmin, deleteCategory);

module.exports = router;
