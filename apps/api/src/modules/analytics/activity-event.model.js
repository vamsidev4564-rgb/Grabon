const crypto = require('node:crypto');
const mongoose = require('mongoose');

const { Schema } = mongoose;

function removeSessionId(doc, result) {
  delete result.sessionId;
  return result;
}

const activityEventSchema = new Schema({
  couponId: { type: Schema.Types.ObjectId, ref: 'Coupon', required: true },
  storeId: { type: Schema.Types.ObjectId, ref: 'Store', required: true, index: true },
  // Store a SHA-256 hash of the anonymous session ID.
  sessionId: { type: String, required: true, select: false, match: /^[a-f0-9]{64}$/ },
  eventType: { type: String, enum: ['coupon_reveal', 'merchant_click'], required: true },
}, {
  collection: 'activityEvents',
  timestamps: { createdAt: true, updatedAt: false },
  toJSON: { transform: removeSessionId },
  toObject: { transform: removeSessionId },
});

activityEventSchema.index({ couponId: 1, eventType: 1, sessionId: 1, createdAt: 1 });
activityEventSchema.index({ createdAt: 1 });

activityEventSchema.statics.hashSessionId = function hashSessionId(sessionId) {
  if (typeof sessionId !== 'string' || !sessionId.length) throw new Error('An anonymous session ID is required.');
  return crypto.createHash('sha256').update(sessionId, 'utf8').digest('hex');
};

module.exports = mongoose.model('ActivityEvent', activityEventSchema);
