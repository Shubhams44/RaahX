import 'dotenv/config';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { User, InstitutionSettings } from '../models/index.js';

/**
 * Secure interactive CLI bootstrap for creating the initial Admin/TPO user.
 * Never hardcodes admin credentials in source code.
 */
const setupAdmin = async () => {
  const rl = readline.createInterface({ input, output });

  try {
    await connectDB();

    const name = (process.env.ADMIN_NAME || (await rl.question('Admin Full Name: '))).trim();
    const email = (process.env.ADMIN_EMAIL || (await rl.question('Admin Email: ')))
      .trim()
      .toLowerCase();
    const password = (
      process.env.ADMIN_PASSWORD || (await rl.question('Admin Password (min 10 chars, upper/lower/number): '))
    ).trim();
    const institutionName = (
      process.env.INSTITUTION_NAME ||
      (await rl.question('Institution Name (blank for "Institution Placement Cell"): '))
    ).trim();

    if (name.length < 2) {
      throw new Error('Admin name must be at least 2 characters.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Valid email address is required.');
    }
    if (
      password.length < 10 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      throw new Error(
        'Password must be at least 10 characters and include uppercase, lowercase, and numeric characters.'
      );
    }

    const existing = await User.findOne({ email });
    if (existing) {
      throw new Error(`A user with email "${email}" already exists (role: ${existing.role}).`);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const adminUser = await User.create({
      name,
      email,
      passwordHash,
      role: 'admin',
      isActive: true,
      isVerified: true
    });

    const updateDoc = {
      $setOnInsert: {
        singletonKey: 'PRIMARY_INSTITUTION'
      },
      $set: {
        updatedBy: adminUser._id,
        ...(institutionName ? { institutionName } : {})
      }
    };

    if (!institutionName) {
      updateDoc.$setOnInsert.institutionName = 'Institution Placement Cell';
    }

    await InstitutionSettings.findOneAndUpdate(
      { singletonKey: 'PRIMARY_INSTITUTION' },
      updateDoc,
      { upsert: true, new: true }
    );

    console.log(`[Setup Admin] Created Admin/TPO user "${adminUser.email}" (id: ${adminUser._id}).`);
  } finally {
    rl.close();
    await disconnectDB();
  }
};

setupAdmin().catch((err) => {
  console.error(`[Setup Admin Failed] ${err.message}`);
  process.exit(1);
});

