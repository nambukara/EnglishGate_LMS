import { database } from '../config/database';
import { config } from '../config/env';
import { UserModel } from '../modules/users/users.model';
import { hashPassword } from '../utils/password';
import { auditLogService } from '../modules/audit-logs/audit-logs.service';

export async function bootstrapAdmin(): Promise<void> {
  try {
    await database.connect();

    const existingAdmin = await UserModel.findOne({ role: 'ADMIN' });
    if (existingAdmin) {
      if (!existingAdmin.userCode || existingAdmin.userCode.startsWith('EG-')) {
        existingAdmin.userCode = 'ADM-0001';
        await existingAdmin.save();
      }
      console.log(`ℹ️ Admin user already exists: ${existingAdmin.userCode} - ${existingAdmin.email} (${existingAdmin.id})`);
      return;
    }

    const adminEmail = config.ADMIN_INITIAL_EMAIL || 'admin@englishgate.lk';
    const adminPassword = config.ADMIN_INITIAL_PASSWORD || 'Admin@EG2026!';
    const passwordHash = await hashPassword(adminPassword);

    const newAdmin = await UserModel.create({
      userCode: 'ADM-0001',
      firstName: 'EnglishGate',
      lastName: 'Administrator',
      email: adminEmail,
      phoneNumber: '+94770000001',
      passwordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
    });

    await auditLogService.log({
      actorId: newAdmin.id,
      action: 'ADMIN_ACTION',
      targetUserId: newAdmin.id,
      metadata: { description: 'Initial system administrator bootstrapped' },
    });

    console.log('====================================================');
    console.log('🎉 Initial System Administrator Created Successfully!');
    console.log(`🆔 User ID:  ${newAdmin.userCode}`);
    console.log(`🔑 Password: ${adminPassword}`);
    console.log(`👤 Role:     ${newAdmin.role}`);
    console.log(`📧 Email:    ${newAdmin.email}`);
    console.log('👉 Use User ID (ADM-0001) to log in.');
    console.log('====================================================');
  } catch (error) {
    console.error('❌ Failed to bootstrap admin:', error);
    process.exit(1);
  } finally {
    await database.disconnect();
  }
}

if (require.main === module) {
  bootstrapAdmin().then(() => process.exit(0));
}

