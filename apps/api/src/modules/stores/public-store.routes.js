const express = require('express');
const { listStores, getStore } = require('./public-store.controller');

const router = express.Router();
router.get('/', listStores);
router.get('/:id', getStore);

module.exports = router;
