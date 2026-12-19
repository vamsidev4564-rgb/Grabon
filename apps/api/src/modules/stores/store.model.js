const mongoose = require('mongoose');
const { isHttpUrl } = require('../../utils/http-url');

const { Schema } = mongoose;

const storeSchema = new Schema({
  name: { type: String, required: true, trim: true },
  slug: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    unique: true,
  },
  description: { type: String, trim: true },
  logoUrl: {
    type: String,
    trim: true,
    validate: { validator: isHttpUrl, message: 'Logo URL must be an HTTP or HTTPS URL.' },
  },
  websiteUrl: {
    type: String,
    required: true,
    trim: true,
    validate: { validator: isHttpUrl, message: 'Website URL must be an HTTP or HTTPS URL.' },
  },
  categoryIds: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
  status: { type: String, enum: ['active', 'inactive'], default: 'active', required: true },
  isDeleted: { type: Boolean, default: false, required: true },
  deletedAt: { type: Date },
  deletedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
  createdBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
}, { collection: 'stores', timestamps: true });

storeSchema.index({ status: 1, isDeleted: 1 });
storeSchema.index({ categoryIds: 1 });

module.exports = mongoose.model('Store', storeSchema);
