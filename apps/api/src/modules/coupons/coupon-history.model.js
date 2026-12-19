const mongoose = require('mongoose');

const { Schema } = mongoose;
const appendOnlyError = () => new Error('Coupon history is append-only.');

function redactCouponCode(doc, result) {
  if (result.changedField === 'couponCode') {
    delete result.oldValue;
    delete result.newValue;
  }
  return result;
}

const couponHistorySchema = new Schema({
  couponId: { type: Schema.Types.ObjectId, ref: 'Coupon', required: true, index: true },
  changedField: { type: String, required: true, trim: true },
  oldValue: { type: Schema.Types.Mixed, select: false },
  newValue: { type: Schema.Types.Mixed, select: false },
  changedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser', required: true, index: true },
  changedAt: { type: Date, required: true, default: Date.now, index: true },
}, {
  collection: 'couponHistory',
  toJSON: { transform: redactCouponCode },
  toObject: { transform: redactCouponCode },
});

couponHistorySchema.index({ couponId: 1, changedAt: -1 });

couponHistorySchema.pre('save', function preventExistingSave() {
  if (!this.isNew) throw appendOnlyError();
});

couponHistorySchema.pre(
  ['updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne', 'findOneAndReplace',
    'deleteOne', 'deleteMany', 'findOneAndDelete'],
  function preventHistoryMutation() { throw appendOnlyError(); },
);

couponHistorySchema.pre('bulkWrite', function preventBulkMutation(operations) {
  if (operations.some((operation) => !operation.insertOne)) throw appendOnlyError();
});

module.exports = mongoose.model('CouponHistory', couponHistorySchema);
