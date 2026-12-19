const express = require('express');
const { listCategories, getCategory } = require('./public-category.controller');

const router = express.Router();
router.get('/', listCategories);
router.get('/:id', getCategory);

module.exports = router;
