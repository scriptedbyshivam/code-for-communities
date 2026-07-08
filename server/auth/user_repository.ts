import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { UserModel, UserRole, UserPermission } from '../../src/types';

export interface UserRecord {
  user: UserModel;
  passwordHash?: string;
  salt?: string;
}

export function getPermissionsForRole(role: UserRole): UserPermission {
  const defaults = {
    canReadOwnFarm: false,
    canReadOwnDisease: false,
    canReadOwnRecommendations: false,
    canViewOtherFarmers: false,
    canDeleteReports: false,
    canAccessOfficerDashboard: false,
    canViewAssignedFarmers: false,
    canViewAssignedVillages: false,
    canReviewCases: false,
    canUploadAdvice: false,
    canViewEntireDistrict: false,
    canAssignOfficers: false,
    canGenerateReports: false,
    canModifySuperAdmin: false,
    canManageSystem: false,
  };

  switch (role) {
    case 'farmer':
      return {
        ...defaults,
        canReadOwnFarm: true,
        canReadOwnDisease: true,
        canReadOwnRecommendations: true,
      };
    case 'officer':
      return {
        ...defaults,
        canViewOtherFarmers: true,
        canAccessOfficerDashboard: true,
        canViewAssignedFarmers: true,
        canViewAssignedVillages: true,
        canGenerateReports: true,
      };
    case 'expert':
      return {
        ...defaults,
        canViewOtherFarmers: true,
        canReviewCases: true,
        canUploadAdvice: true,
      };
    case 'district_admin':
      return {
        ...defaults,
        canViewOtherFarmers: true,
        canDeleteReports: true,
        canAccessOfficerDashboard: true,
        canViewAssignedFarmers: true,
        canViewAssignedVillages: true,
        canReviewCases: true,
        canUploadAdvice: true,
        canViewEntireDistrict: true,
        canAssignOfficers: true,
        canGenerateReports: true,
        canManageSystem: true,
      };
    case 'super_admin':
      return {
        canReadOwnFarm: true,
        canReadOwnDisease: true,
        canReadOwnRecommendations: true,
        canViewOtherFarmers: true,
        canDeleteReports: true,
        canAccessOfficerDashboard: true,
        canViewAssignedFarmers: true,
        canViewAssignedVillages: true,
        canReviewCases: true,
        canUploadAdvice: true,
        canViewEntireDistrict: true,
        canAssignOfficers: true,
        canGenerateReports: true,
        canModifySuperAdmin: true,
        canManageSystem: true,
      };
  }
}

export class UserRepository {
  private filePath: string;
  private users: Record<string, UserRecord> = {};

  constructor() {
    this.filePath = path.join(process.cwd(), 'users_store.json');
    this.loadUsers();
  }

  private loadUsers(): void {
    try {
      if (fs.existsSync(this.filePath)) {
        const data = fs.readFileSync(this.filePath, 'utf-8');
        this.users = JSON.parse(data);
      } else {
        this.users = {};
        this.seedDemoUsers();
      }
    } catch (err) {
      console.error('Failed to load user store from disk:', err);
      this.users = {};
      this.seedDemoUsers();
    }
  }

  private saveUsers(): void {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.users, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to save user store to disk:', err);
    }
  }

  private seedDemoUsers(): void {
    const roles: UserRole[] = ['farmer', 'officer', 'expert', 'district_admin', 'super_admin'];
    const now = new Date().toISOString();

    const details: Record<UserRole, { name: string; email: string; phone: string }> = {
      farmer: { name: 'Rajesh Kumar', email: 'rajesh.kumar@farmer.com', phone: '9876543210' },
      officer: { name: 'Officer Vikram Singh', email: 'vikram.singh@government.in', phone: '8888888888' },
      expert: { name: 'Dr. Ananya Iyer', email: 'ananya.iyer@agriuniversity.edu', phone: '7777777777' },
      district_admin: { name: 'District Magistrate S. Patil', email: 'patil.dm@nic.in', phone: '9999999999' },
      super_admin: { name: 'KrishiSaarthi Super Admin', email: 'admin@krishisaarthi.org', phone: '9999900000' }
    };

    roles.forEach(role => {
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = this.hashPasswordWithSalt('123456', salt);
      const uid = `demo_${role}_uid`;

      this.users[uid] = {
        user: {
          uid,
          fullName: details[role].name,
          phone: details[role].phone,
          email: details[role].email,
          language: 'en',
          photo: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=120',
          gender: 'Male',
          dateOfBirth: '1984-08-15',
          state: 'Maharashtra',
          district: 'Nashik',
          village: 'Vadalibhoi',
          pincode: '422306',
          role,
          status: 'active',
          permissions: getPermissionsForRole(role),
          createdAt: now,
          updatedAt: now,
          lastLogin: now,
          deviceToken: `fcm_token_${role}`,
          profileCompleted: true
        },
        passwordHash: hash,
        salt
      };
    });

    this.saveUsers();
  }

  public hashPasswordWithSalt(password: string, salt: string): string {
    return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  }

  public createUser(userDetails: UserModel, password?: string): UserRecord {
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = password ? this.hashPasswordWithSalt(password, salt) : undefined;
    
    const record: UserRecord = {
      user: userDetails,
      passwordHash,
      salt
    };

    this.users[userDetails.uid] = record;
    this.saveUsers();
    return record;
  }

  public getUser(uid: string): UserModel | null {
    const record = this.users[uid];
    return record ? record.user : null;
  }

  public getUserRecord(uid: string): UserRecord | null {
    return this.users[uid] || null;
  }

  public getUserByEmail(email: string): UserRecord | null {
    const normEmail = email.toLowerCase().trim();
    for (const uid in this.users) {
      if (this.users[uid].user.email.toLowerCase().trim() === normEmail) {
        return this.users[uid];
      }
    }
    return null;
  }

  public getUserByPhone(phone: string): UserRecord | null {
    const normPhone = phone.replace(/\D/g, '');
    for (const uid in this.users) {
      const userPhone = this.users[uid].user.phone.replace(/\D/g, '');
      if (userPhone === normPhone || userPhone.endsWith(normPhone) || normPhone.endsWith(userPhone)) {
        return this.users[uid];
      }
    }
    return null;
  }

  public updateUser(uid: string, details: Partial<UserModel>): UserModel | null {
    const record = this.users[uid];
    if (!record) return null;

    record.user = {
      ...record.user,
      ...details,
      updatedAt: new Date().toISOString()
    };

    this.saveUsers();
    return record.user;
  }

  public verifyPassword(password: string, record: UserRecord): boolean {
    if (!record.passwordHash || !record.salt) return false;
    const computedHash = this.hashPasswordWithSalt(password, record.salt);
    return computedHash === record.passwordHash;
  }
}

export const userRepositoryInstance = new UserRepository();
