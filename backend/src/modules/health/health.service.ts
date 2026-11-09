import { database } from '../../config/database';
import { config } from '../../config/env';

export class HealthService {
  public getSystemHealth() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      environment: config.NODE_ENV,
      version: '1.0.0',
      service: 'EnglishGate LMS API',
    };
  }

  public async getDatabaseHealth() {
    const dbHealth = await database.getHealth();
    return {
      database: 'mongodb',
      ...dbHealth,
      timestamp: new Date().toISOString(),
    };
  }
}

export const healthService = new HealthService();

