const mongoose = require('mongoose');
const { isHttpUrl } = require('../../utils/http-url');

const { Schema } = mongoose;

const categorySchema = new Schema({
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
  icon: { type: String, trim: true },
  imageUrl: {
    type: String,
    trim: true,
    validate: { validator: isHttpUrl, message: 'Image URL must be an HTTP or HTTPS URL.' },
  },
  parentCategoryId: {
    type: Schema.Types.ObjectId,
    ref: 'Category',
    default: null,
    validate: {
      validator(value) {
        return !value || !this._id || !value.equals(this._id);
      },
      message: 'A category cannot be its own parent.',
    },
  },
  status: { type: String, enum: ['active', 'inactive'], default: 'active', required: true },
  isDeleted: { type: Boolean, default: false, required: true },
  displayOrder: { type: Number, default: 0, required: true, validate: Number.isFinite },
  deletedAt: { type: Date },
  deletedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
  createdBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
}, { collection: 'categories', timestamps: true });

categorySchema.index({ parentCategoryId: 1 });
categorySchema.index({ status: 1, isDeleted: 1 });
categorySchema.index({ displayOrder: 1 });

module.exports = mongoose.model('Category', categorySchema);
