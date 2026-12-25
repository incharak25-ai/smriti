// backend/dev_server.js
// Launches persistent local MongoDB (WiredTiger) and starts the Express backend

const fs = require('fs');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');

async function runDevServer() {
  console.log('🚀 [DevServer] Initializing local MongoDB storage...');
  const dbPath = path.resolve(__dirname, '.mongo_storage');
  if (!fs.existsSync(dbPath)) {
    fs.mkdirSync(dbPath, { recursive: true });
  }

  let mongod;
  try {
    mongod = await MongoMemoryServer.create({
      instance: {
        port: 27017,
        dbName: 'SIH',
        dbPath: dbPath,
        storageEngine: 'wiredTiger'
      }
    });
    console.log(`✅ [DevServer] MongoDB WiredTiger engine running on 127.0.0.1:27017 (db: SIH)`);
  } catch (err) {
    if (err.message && err.message.includes('Address already in use')) {
      console.log('ℹ️ [DevServer] Port 27017 already active, reusing existing MongoDB instance.');
    } else {
      console.error('❌ [DevServer] Failed to start MongoDB:', err.message);
      process.exit(1);
    }
  }

  // Set environment variables for Express server
  process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/SIH';
  process.env.PORT = process.env.PORT || '5000';
  process.env.HOST = process.env.HOST || '127.0.0.1';
  process.env.NODE_ENV = process.env.NODE_ENV || 'development';

  // Load and start server.js
  console.log(`🚀 [DevServer] Launching Express server on ${process.env.HOST}:${process.env.PORT}...`);
  require('./server.js');

  const shutdown = async () => {
    console.log('\n🛑 [DevServer] Gracefully shutting down...');
    if (mongod) {
      await mongod.stop();
      console.log('✅ [DevServer] MongoDB stopped.');
    }
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

runDevServer();
