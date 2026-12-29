import nextEnv from '@next/env';

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

import mongoose from 'mongoose';

try {
  console.log('Testing MongoDB Atlas connection...');

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 15000,
  });

  console.log('MongoDB connected successfully!');
  console.log('Database:', mongoose.connection.name);
  console.log('Host:', mongoose.connection.host);

} catch (error) {
  console.error('MongoDB connection failed:');
  console.error(error.message);
} finally {
  await mongoose.disconnect().catch(() => {});
}