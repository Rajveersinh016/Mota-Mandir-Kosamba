const FirestoreModel = require('../config/firestoreModel');
const bcrypt = require('bcryptjs');

const schema = {
  name: { type: String },
  email: { type: String },
  password: { type: String },
  role: { type: String, default: 'admin' },
  createdAt: { type: Date, default: () => new Date() }
};

const preHooks = {
  save: [
    async function (next) {
      if (!this.isModified('password')) {
        return next();
      }
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(this.password, salt);
      next();
    }
  ]
};

const methods = {
  matchPassword: async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
  }
};

const Admin = new FirestoreModel('admins', schema, { preHooks, methods });

module.exports = Admin;
