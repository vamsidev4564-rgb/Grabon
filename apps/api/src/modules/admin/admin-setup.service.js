const AdminUser = require('./admin-user.model');
const AdminSetupState = require('./admin-setup-state.model');

const SETUP_STATE_ID = 'initial-admin';

class SetupUnavailableError extends Error {
  constructor() {
    super('Initial administrator setup is no longer available.');
    this.name = 'SetupUnavailableError';
  }
}

async function createInitialAdmin({ name, email, password }) {
  if (await AdminUser.exists({})) throw new SetupUnavailableError();

  const admin = new AdminUser({ name, email, role: 'admin', status: 'active' });
  await admin.setPassword(password);

  // A unique _id makes concurrent setup attempts mutually exclusive. Keep the
  // record even if saving the administrator fails, so setup fails closed.
  try {
    await AdminSetupState.create({ _id: SETUP_STATE_ID, createdAt: new Date() });
  } catch (error) {
    if (error.code === 11000) throw new SetupUnavailableError();
    throw error;
  }

  await admin.save();
  return { id: admin._id.toString(), name: admin.name, email: admin.email, role: admin.role };
}

module.exports = { createInitialAdmin, SetupUnavailableError };
