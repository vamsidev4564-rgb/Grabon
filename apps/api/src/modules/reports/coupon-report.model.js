const mongoose = require('mongoose');

const { Schema } = mongoose;

function removeSessionId(doc, result) {
  delete result.sessionId;
  return result;
}

const couponReportSchema = new Schema({
  couponId: { type: Schema.Types.ObjectId, ref: 'Coupon', required: true, index: true },
  sessionId: { type: String, required: true, trim: true, select: false, index: true },
  reason: {
    type: String,
    enum: ['code_not_working', 'offer_expired', 'incorrect_terms', 'wrong_discount', 'other'],
    required: true,
  },
  message: { type: String, trim: true },
  status: {
    type: String,
    enum: ['pending', 'reviewed', 'resolved', 'rejected'],
    default: 'pending',
    required: true,
    index: true,
  },
  reviewedAt: { type: Date, default: null },
  reviewedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser', default: null },
}, {
  collection: 'couponReports',
  timestamps: true,
  toJSON: { transform: removeSessionId },
  toObject: { transform: removeSessionId },
});

couponReportSchema.index({ createdAt: -1 });
// Supports the rolling 24-hour duplicate check in the reporting service.
couponReportSchema.index({ couponId: 1, sessionId: 1, createdAt: -1 });

module.exports = mongoose.model('CouponReport', couponReportSchema);
