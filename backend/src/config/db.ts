import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod: MongoMemoryServer | null = null;

export const connectDB = async (): Promise<void> => {
  const mongoUri = process.env.MONGODB_URI;

  if (mongoUri) {
    try {
      console.log(`Attempting connection to MongoDB URI: ${mongoUri}`);
      // Set a short connection timeout for fallback recovery
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 4000,
      });
      console.log('Successfully connected to MongoDB.');
      return;
    } catch (error) {
      console.warn('WARNING: Failed to connect to MONGODB_URI. Falling back to local in-memory database...');
    }
  }

  try {
    console.log('Spinning up local In-Memory MongoDB server...');
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    console.log(`In-Memory MongoDB Server running at: ${uri}`);
    await mongoose.connect(uri);
    console.log('Successfully connected to In-Memory MongoDB database.');
  } catch (error) {
    console.error('CRITICAL: Failed to initialize in-memory database:', error);
    process.exit(1);
  }
};

// Cleanup on shutdown
process.on('SIGINT', async () => {
  if (mongod) {
    await mongoose.disconnect();
    await mongod.stop();
  }
  process.exit(0);
});
