import mongoose from 'mongoose';
import { config } from './env';

interface DatabaseHealth {
  status: 'connected' | 'disconnected' | 'connecting' | 'disconnecting' | 'uninitialized';
  readyState: number;
  host?: string;
  name?: string;
  pingMs?: number;
}

export class Database {
  private static instance: Database;
  private isConnected = false;
  private listenersAttached = false;

  private constructor() {}

  public static getInstance(): Database {
    if (!Database.instance) {
      Database.instance = new Database();
    }
    return Database.instance;
  }

  private attachListeners(): void {
    if (this.listenersAttached) return;
    this.listenersAttached = true;

    mongoose.connection.on('connected', () => {
      this.isConnected = true;
      console.log(`✅ MongoDB successfully connected to: ${mongoose.connection.name}`);
    });

    mongoose.connection.on('error', (err) => {
      this.isConnected = false;
      console.error('❌ MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      this.isConnected = false;
      console.warn('⚠️ MongoDB disconnected.');
    });
  }

  public async connect(): Promise<void> {
    if (this.isConnected || mongoose.connection.readyState === 1) {
      console.log('MongoDB is already connected.');
      return;
    }

    try {
      mongoose.set('strictQuery', true);
      this.attachListeners();

      const options: mongoose.ConnectOptions = {
        autoIndex: config.NODE_ENV !== 'production',
        maxPoolSize: config.NODE_ENV === 'production' ? 50 : 10,
        minPoolSize: config.NODE_ENV === 'production' ? 10 : 2,
        serverSelectionTimeoutMS: 8000,
        socketTimeoutMS: 30000,
        connectTimeoutMS: 15000,
        wtimeoutMS: 10000,
      };

      await mongoose.connect(config.MONGODB_URI, options);
    } catch (error) {
      this.isConnected = false;
      console.error('❌ Failed to connect to MongoDB:', error);
      throw error;
    }
  }

  public async disconnect(): Promise<void> {
    if (!this.isConnected && mongoose.connection.readyState === 0) {
      return;
    }

    try {
      await mongoose.connection.close();
      this.isConnected = false;
      console.log('🛑 MongoDB connection closed cleanly.');
    } catch (error) {
      console.error('❌ Error during MongoDB disconnection:', error);
      throw error;
    }
  }

  public async getHealth(): Promise<DatabaseHealth> {
    const stateMap: Record<number, DatabaseHealth['status']> = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };

    const readyState = mongoose.connection.readyState;
    const status = stateMap[readyState] || 'uninitialized';

    let pingMs: number | undefined;

    if (readyState === 1 && mongoose.connection.db) {
      try {
        const start = Date.now();
        await mongoose.connection.db.admin().ping();
        pingMs = Date.now() - start;
      } catch (err) {
        console.error('MongoDB ping failed:', err);
      }
    }

    return {
      status,
      readyState,
      ...(config.NODE_ENV !== 'production' && {
        host: mongoose.connection.host,
        name: mongoose.connection.name,
      }),
      pingMs,
    };
  }
}

export const database = Database.getInstance();

