const crypto = require('node:crypto');
const mongoose = require('mongoose');

const { Schema } = mongoose;

function removeTokenHash(doc, result) {
  delete result.sessionTokenHash;
  return result;
}

const adminSessionSchema = new Schema({
  adminId: { type: Schema.Types.ObjectId, ref: 'AdminUser', required: true, index: true },
  sessionTokenHash: {
    type: String,
    required: true,
    unique: true,
    select: false,
    match: /^[a-f0-9]{64}$/,
  },
  expiresAt: { type: Date, required: true },
  authVersion: { type: Number, default: 0, min: 0, required: true },
  lastActivityAt: { type: Date, required: true, default: Date.now },
  revokedAt: { type: Date, default: null },
}, {
  collection: 'adminSessions',
  timestamps: { createdAt: true, updatedAt: false },
  toJSON: { transform: removeTokenHash },
  toObject: { transform: removeTokenHash },
});

adminSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

adminSessionSchema.statics.hashToken = function hashToken(token) {
  if (typeof token !== 'string' || !token.length) throw new Error('A session token is required.');
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
};

module.exports = mongoose.model('AdminSession', adminSessionSchema);
