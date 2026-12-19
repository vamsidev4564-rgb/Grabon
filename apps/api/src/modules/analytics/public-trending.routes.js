const express = require('express');
const { getPublicTrending } = require('./public-trending.controller');

const router = express.Router();
router.get('/', getPublicTrending);

module.exports = router;
