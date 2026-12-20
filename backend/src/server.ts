import http from 'http';
import { app } from './app';
import { config } from './config/env';
import { database } from './config/database';

let server: http.Server;
let isShuttingDown = false;

const startServer = async () => {
  try {
    // Attempt database connection
    try {
      await database.connect();
    } catch (dbErr) {
      if (config.NODE_ENV === 'production') {
        console.error('❌ Fatal: MongoDB connection failed on production boot. Exiting so orchestrator can restart.', dbErr);
        process.exit(1);
      }
      console.warn('⚠️ Warning: MongoDB connection failed on initial boot. Server starting in degraded development mode.');
      console.warn('Database health check will report disconnected until MongoDB is available.');
    }

    server = http.createServer(app);

    server.listen(config.PORT, () => {
      console.log(`=========================================`);
      console.log(`🚀 EnglishGate LMS API is running`);
      console.log(`📡 Environment: ${config.NODE_ENV}`);
      console.log(`🔗 Port: ${config.PORT}`);
      console.log(`🌐 Base URL: http://localhost:${config.PORT}${config.API_PREFIX}`);
      console.log(`🏥 Health Check: http://localhost:${config.PORT}${config.API_PREFIX}/health`);
      console.log(`🗄️ Database Health: http://localhost:${config.PORT}${config.API_PREFIX}/health/database`);
      console.log(`=========================================`);
    });
  } catch (err) {
    console.error('❌ Fatal error starting server:', err);
    process.exit(1);
  }
};

const handleGracefulShutdown = async (signal: string) => {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  console.log(`\n🛑 Received ${signal}. Initiating graceful shutdown...`);

  if (server) {
    server.close(async () => {
      console.log('HTTP server closed.');
      try {
        await database.disconnect();
        console.log('👋 Process terminating cleanly.');
        process.exit(0);
      } catch (err) {
        console.error('Error during database disconnect:', err);
        process.exit(1);
      }
    });

    // Force close if it takes longer than 10s
    const forceTimer = setTimeout(() => {
      console.error('Could not close connections in time, forcefully shutting down');
      process.exit(1);
    }, 10000);
    forceTimer.unref();
  } else {
    process.exit(0);
  }
};

process.on('SIGTERM', () => handleGracefulShutdown('SIGTERM'));
process.on('SIGINT', () => handleGracefulShutdown('SIGINT'));

process.on('unhandledRejection', (reason: unknown) => {
  console.error('💥 Unhandled Promise Rejection:', reason);
  if (config.NODE_ENV === 'production') {
    handleGracefulShutdown('unhandledRejection');
  }
});

process.on('uncaughtException', (err: Error) => {
  console.error('💥 Uncaught Exception:', err);
  process.exit(1);
});

startServer();

