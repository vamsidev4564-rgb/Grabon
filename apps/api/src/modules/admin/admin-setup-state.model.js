const mongoose = require('mongoose');

// The permanent record survives removal of the initial administrator.
const schema = new mongoose.Schema({
  _id: { type: String, required: true },
  createdAt: { type: Date, required: true },
}, { collection: 'adminSetupState', versionKey: false });

module.exports = mongoose.model('AdminSetupState', schema);
