const mongoose = require('mongoose');
const { isHttpUrl } = require('../../utils/http-url');

const { Schema } = mongoose;
const nonnegative = (value) => value == null || (Number.isFinite(value) && value >= 0);
const nonnegativeInteger = (value) => value == null || (Number.isInteger(value) && value >= 0);

const eligibilitySchema = new Schema({
  customerType: { type: String, trim: true },
  paymentMethods: { type: [{ type: String, trim: true }], default: undefined },
  applicableProducts: { type: [{ type: String, trim: true }], default: undefined },
  locations: { type: [{ type: String, trim: true }], default: undefined },
}, { _id: false });

const couponSchema = new Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  couponType: { type: String, enum: ['code', 'deal'], required: true },
  couponCode: {
    type: String,
    trim: true,
    default: null,
    select: false,
    required() { return this.couponType === 'code'; },
    validate: {
      validator(value) { return this.couponType !== 'deal' || value == null; },
      message: 'A deal cannot contain a coupon code.',
    },
  },
  storeId: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
  categoryIds: {
    type: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
    required: true,
    validate: { validator: (value) => value.length > 0, message: 'At least one category is required.' },
  },
  discountType: {
    type: String,
    enum: ['percentage', 'flat', 'buy_get', 'up_to', 'freebie', 'other'],
    required: true,
  },
  discountValue: {
    type: Number,
    default: null,
    required() { return ['percentage', 'flat', 'up_to'].includes(this.discountType); },
    validate: [
      { validator: nonnegative, message: 'Discount value must be non-negative.' },
      {
        validator(value) { return value == null || this.discountType !== 'percentage' || value <= 100; },
        message: 'Percentage discounts cannot exceed 100.',
      },
    ],
  },
  discountText: { type: String, required: true, trim: true },
  currency: { type: String, enum: ['INR'], default: 'INR', required: true },
  minimumOrderValue: { type: Number, default: null, validate: nonnegative },
  maximumDiscount: { type: Number, default: null, validate: nonnegative },
  eligibility: { type: eligibilitySchema, default: undefined },
  termsAndConditions: { type: String, trim: true },
  destinationUrl: {
    type: String,
    required: true,
    trim: true,
    validate: { validator: isHttpUrl, message: 'Destination must be an HTTP or HTTPS URL.' },
  },
  bannerImageUrl: {
    type: String,
    default: null,
    trim: true,
    validate: { validator: isHttpUrl, message: 'Banner must be an HTTP or HTTPS URL.' },
  },
  sourceType: { type: String, trim: true },
  sourceUrl: {
    type: String,
    trim: true,
    validate: { validator: isHttpUrl, message: 'Source must be an HTTP or HTTPS URL.' },
  },
  verificationStatus: { type: String, enum: ['verified', 'unverified'], default: 'unverified', required: true },
  lastVerifiedAt: { type: Date, default: null },
  verifiedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser', default: null },
  startDate: {
    type: Date,
    required: true,
    validate: {
      validator(value) { return !value || !this.expiryDate || value <= this.expiryDate; },
      message: 'Start date cannot be after expiry date.',
    },
  },
  expiryDate: {
    type: Date,
    default: null,
    validate: {
      validator(value) { return !value || !this.startDate || value >= this.startDate; },
      message: 'Expiry date cannot be before start date.',
    },
  },
  status: { type: String, enum: ['draft', 'published', 'rejected', 'archived'], default: 'draft', required: true },
  usageLimit: { type: Number, default: null, validate: nonnegativeInteger },
  usageCount: { type: Number, default: 0, required: true, validate: nonnegativeInteger },
  isFeatured: { type: Boolean, default: false, required: true },
  featuredAt: { type: Date, default: null },
  displayPriority: { type: Number, default: 0, required: true, validate: Number.isFinite },
  isDeleted: { type: Boolean, default: false, required: true },
  deletedAt: { type: Date, default: null },
  deletedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser', default: null },
  createdBy: { type: Schema.Types.ObjectId, ref: 'AdminUser', required: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser', required: true },
}, { collection: 'coupons', timestamps: true });

couponSchema.index({ storeId: 1 });
couponSchema.index({ categoryIds: 1 });
couponSchema.index({ status: 1, isDeleted: 1 });
couponSchema.index({ verificationStatus: 1 });
couponSchema.index({ expiryDate: 1 });
couponSchema.index({ isFeatured: 1, displayPriority: -1 });
couponSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Coupon', couponSchema);
