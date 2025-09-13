// scripts/createUser2.js
// Creates/updates a demo user with email user@example.com and password userpass

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');

const config = require(path.join(__dirname, '..', 'config'));
const User = require(path.join(__dirname, '..', 'models', 'User'));

async function run(){
  await mongoose.connect(config.mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to MongoDB for user creation');

  const email = 'user@example.com';
  const name = 'Test User';
  const plain = 'userpass'; // password to use
  const role = 'User';

  const existing = await User.findOne({ email });
  if (existing) {
    console.log('User exists — updating password and role...');
    existing.passwordHash = await bcrypt.hash(plain, 10);
    existing.name = name;
    existing.role = role;
    await existing.save();
    console.log('Updated existing user:', email);
  } else {
    const hash = await bcrypt.hash(plain, 10);
    await User.create({ name, email, passwordHash: hash, role });
    console.log('Created user:', email);
  }

  await mongoose.disconnect();
  console.log('Done');
}

run().catch(err => { console.error('Error:', err); process.exit(1); });
