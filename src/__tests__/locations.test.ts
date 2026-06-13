import { describe, it, expect, vi, beforeEach } from 'vitest';
import { prisma } from '../lib/prisma';
import { logAdminAudit } from '../features/admin/api/service';
import {
  getActiveGyms,
  getActiveFoodProviders,
  createGym,
  updateGym,
  deleteGym,
  createFoodProvider
} from '../features/locations/api/service';

// Mock prisma client and admin audit logging
vi.mock('../lib/prisma', () => ({
  prisma: {
    gym: {
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn()
    },
    foodProvider: {
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn()
    }
  }
}));

vi.mock('../features/admin/api/service', () => ({
  logAdminAudit: vi.fn()
}));

describe('Locations Services & Filtering', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getActiveGyms', () => {
    it('should query active gyms and filter by search query if provided', async () => {
      const mockGyms = [
        { id: '1', name: 'Iron Paradise', isActive: true },
        { id: '2', name: 'Pulse Fitness', isActive: true }
      ];
      vi.mocked(prisma.gym.findMany).mockResolvedValueOnce(mockGyms as any);

      const result = await getActiveGyms('Iron');

      expect(prisma.gym.findMany).toHaveBeenCalledWith({
        where: {
          isActive: true,
          OR: [
            { name: { contains: 'Iron', mode: 'insensitive' } },
            { address: { contains: 'Iron', mode: 'insensitive' } },
            { description: { contains: 'Iron', mode: 'insensitive' } },
            { amenities: { hasSome: ['Iron'] } }
          ]
        },
        orderBy: { name: 'asc' }
      });
      expect(result).toEqual(mockGyms);
    });
  });

  describe('getActiveFoodProviders', () => {
    it('should query active cafes/restaurants and filter by search and type', async () => {
      const mockFoods = [{ id: '1', name: 'Green Leaf Cafe', type: 'CAFE', isActive: true }];
      vi.mocked(prisma.foodProvider.findMany).mockResolvedValueOnce(mockFoods as any);

      const result = await getActiveFoodProviders('Green', 'CAFE');

      expect(prisma.foodProvider.findMany).toHaveBeenCalledWith({
        where: {
          isActive: true,
          type: 'CAFE',
          OR: [
            { name: { contains: 'Green', mode: 'insensitive' } },
            { address: { contains: 'Green', mode: 'insensitive' } },
            { description: { contains: 'Green', mode: 'insensitive' } }
          ]
        },
        orderBy: { name: 'asc' }
      });
      expect(result).toEqual(mockFoods);
    });
  });

  describe('Admin Operations & Audit Logging', () => {
    it('should log CREATE_GYM to AdminAuditLog when a gym is created', async () => {
      const mockGym = {
        id: 'gym_123',
        name: 'Alpha Gym',
        address: 'Bole Road, Addis Ababa',
        latitude: 9.03,
        longitude: 38.74,
        amenities: ['Showers'],
        isActive: true
      };

      vi.mocked(prisma.gym.create).mockResolvedValueOnce(mockGym as any);

      const result = await createGym('admin_user_id', {
        name: 'Alpha Gym',
        address: 'Bole Road, Addis Ababa',
        latitude: 9.03,
        longitude: 38.74,
        amenities: ['Showers']
      });

      expect(prisma.gym.create).toHaveBeenCalled();
      expect(logAdminAudit).toHaveBeenCalledWith({
        adminUserId: 'admin_user_id',
        action: 'CREATE_GYM',
        targetType: 'Gym',
        targetId: 'gym_123',
        details: { name: 'Alpha Gym', address: 'Bole Road, Addis Ababa' }
      });
      expect(result).toEqual(mockGym);
    });

    it('should log UPDATE_GYM to AdminAuditLog when a gym is modified', async () => {
      const mockGym = {
        id: 'gym_123',
        name: 'Alpha Gym Redux',
        address: 'Bole Road, Addis Ababa',
        latitude: 9.03,
        longitude: 38.74,
        amenities: ['Showers'],
        isActive: true
      };

      vi.mocked(prisma.gym.update).mockResolvedValueOnce(mockGym as any);

      const result = await updateGym('admin_user_id', 'gym_123', {
        name: 'Alpha Gym Redux'
      });

      expect(prisma.gym.update).toHaveBeenCalledWith({
        where: { id: 'gym_123' },
        data: { name: 'Alpha Gym Redux' }
      });
      expect(logAdminAudit).toHaveBeenCalledWith({
        adminUserId: 'admin_user_id',
        action: 'UPDATE_GYM',
        targetType: 'Gym',
        targetId: 'gym_123',
        details: { name: 'Alpha Gym Redux', changedFields: ['name'] }
      });
      expect(result).toEqual(mockGym);
    });

    it('should log DELETE_GYM when a gym is deleted by admin', async () => {
      const mockGym = {
        id: 'gym_123',
        name: 'Alpha Gym',
        address: 'Bole Road'
      };

      vi.mocked(prisma.gym.delete).mockResolvedValueOnce(mockGym as any);

      await deleteGym('admin_user_id', 'gym_123');

      expect(prisma.gym.delete).toHaveBeenCalledWith({ where: { id: 'gym_123' } });
      expect(logAdminAudit).toHaveBeenCalledWith({
        adminUserId: 'admin_user_id',
        action: 'DELETE_GYM',
        targetType: 'Gym',
        targetId: 'gym_123',
        details: { name: 'Alpha Gym' }
      });
    });

    it('should log CREATE_FOOD_PROVIDER to AdminAuditLog on creation', async () => {
      const mockFood = {
        id: 'fp_123',
        name: 'Juice Bar',
        address: 'Sarbet',
        latitude: 9.01,
        longitude: 38.72,
        type: 'JUICE_BAR',
        deliveryEnabled: true,
        isActive: true
      };

      vi.mocked(prisma.foodProvider.create).mockResolvedValueOnce(mockFood as any);

      const result = await createFoodProvider('admin_user_id', {
        name: 'Juice Bar',
        address: 'Sarbet',
        latitude: 9.01,
        longitude: 38.72,
        type: 'JUICE_BAR',
        deliveryEnabled: true
      });

      expect(prisma.foodProvider.create).toHaveBeenCalled();
      expect(logAdminAudit).toHaveBeenCalledWith({
        adminUserId: 'admin_user_id',
        action: 'CREATE_FOOD_PROVIDER',
        targetType: 'FoodProvider',
        targetId: 'fp_123',
        details: { name: 'Juice Bar', type: 'JUICE_BAR' }
      });
      expect(result).toEqual(mockFood);
    });
  });
});
