const bcrypt = require('bcrypt');
const mongoose = require('mongoose');

const { Schema } = mongoose;
const BCRYPT_ROUNDS = 12;
const BCRYPT_HASH = /^\$2[ab]\$(?:0[4-9]|[12]\d|3[01])\$[./A-Za-z0-9]{53}$/;

function validPassword(password) {
  return typeof password === 'string' && password.length > 0 && Buffer.byteLength(password, 'utf8') <= 72;
}

function removePasswordHash(doc, result) {
  delete result.passwordHash;
  return result;
}

const adminUserSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    unique: true,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  },
  passwordHash: {
    type: String,
    required: true,
    select: false,
    validate: { validator: (value) => BCRYPT_HASH.test(value), message: 'A bcrypt password hash is required.' },
  },
  role: { type: String, enum: ['admin'], default: 'admin', required: true },
  status: { type: String, enum: ['active', 'inactive'], default: 'active', required: true },
  authVersion: { type: Number, default: 0, min: 0, required: true },
  lastLoginAt: { type: Date, default: null },
}, {
  collection: 'adminUsers',
  timestamps: true,
  toJSON: { transform: removePasswordHash },
  toObject: { transform: removePasswordHash },
});

adminUserSchema.index({ status: 1 });

adminUserSchema.methods.setPassword = async function setPassword(password) {
  if (!validPassword(password)) {
    throw new Error('Password must contain between 1 and 72 UTF-8 bytes.');
  }
  this.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
};

adminUserSchema.methods.comparePassword = async function comparePassword(password) {
  if (!this.passwordHash) throw new Error('Password hash must be explicitly selected.');
  if (!validPassword(password)) return false;
  return bcrypt.compare(password, this.passwordHash);
};

module.exports = mongoose.model('AdminUser', adminUserSchema);
