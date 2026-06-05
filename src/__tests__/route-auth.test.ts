import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  requireUser,
  requireAdmin,
  requirePartnerOrAdmin,
  withApiHandler,
  jsonError
} from '../lib/api-helpers';
import { auth } from '../lib/auth';
import { NextRequest, NextResponse } from 'next/server';

// Mock auth helper
vi.mock('../lib/auth', () => ({
  auth: vi.fn()
}));

describe('API Route Auth Guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ─────────────────────────────────────────────────────────────
  // requireUser
  // ─────────────────────────────────────────────────────────────
  describe('requireUser', () => {
    it('should return authed user if session is valid', async () => {
      const mockUser = {
        id: 'usr_1',
        role: 'CLIENT',
        plan: 'FREE',
        email: 'test@fitness.gnexuset.com',
        name: 'Test User'
      };
      vi.mocked(auth as any).mockResolvedValueOnce({ user: mockUser, expires: '' });

      const result = await requireUser();
      expect(result).toEqual(mockUser);
    });

    it('should throw 401 NextResponse if no session exists', async () => {
      vi.mocked(auth as any).mockResolvedValueOnce(null);

      await expect(requireUser()).rejects.toBeInstanceOf(NextResponse);

      try {
        await requireUser();
      } catch (err: any) {
        expect(err.status).toBe(401);
        const body = await err.json();
        expect(body.success).toBe(false);
        expect(body.error).toContain('Authentication required');
      }
    });
  });

  // ─────────────────────────────────────────────────────────────
  // requireAdmin
  // ─────────────────────────────────────────────────────────────
  describe('requireAdmin', () => {
    it('should return user if user has ADMIN role', async () => {
      const mockAdmin = {
        id: 'adm_1',
        role: 'ADMIN',
        plan: 'PRO',
        email: 'admin@fitness.gnexuset.com'
      };
      vi.mocked(auth as any).mockResolvedValueOnce({ user: mockAdmin, expires: '' });

      const result = await requireAdmin();
      expect(result).toEqual(mockAdmin);
    });

    it('should throw 403 NextResponse if user is not an ADMIN', async () => {
      const mockClient = {
        id: 'usr_1',
        role: 'CLIENT',
        plan: 'FREE',
        email: 'client@fitness.gnexuset.com'
      };
      vi.mocked(auth as any).mockResolvedValue({ user: mockClient, expires: '' });

      await expect(requireAdmin()).rejects.toBeInstanceOf(NextResponse);

      try {
        await requireAdmin();
      } catch (err: any) {
        expect(err.status).toBe(403);
        const body = await err.json();
        expect(body.success).toBe(false);
        expect(body.error).toContain('Admin access required');
      }
    });
  });

  // ─────────────────────────────────────────────────────────────
  // requirePartnerOrAdmin
  // ─────────────────────────────────────────────────────────────
  describe('requirePartnerOrAdmin', () => {
    it('should return user if user has PARTNER role', async () => {
      const mockPartner = {
        id: 'part_1',
        role: 'PARTNER',
        plan: 'FREE',
        email: 'partner@fitness.gnexuset.com'
      };
      vi.mocked(auth as any).mockResolvedValueOnce({ user: mockPartner, expires: '' });

      const result = await requirePartnerOrAdmin();
      expect(result).toEqual(mockPartner);
    });

    it('should return user if user has ADMIN role', async () => {
      const mockAdmin = {
        id: 'adm_1',
        role: 'ADMIN',
        plan: 'PRO',
        email: 'admin@fitness.gnexuset.com'
      };
      vi.mocked(auth as any).mockResolvedValueOnce({ user: mockAdmin, expires: '' });

      const result = await requirePartnerOrAdmin();
      expect(result).toEqual(mockAdmin);
    });

    it('should throw 403 if user is not PARTNER or ADMIN', async () => {
      const mockClient = {
        id: 'usr_1',
        role: 'CLIENT',
        plan: 'FREE',
        email: 'client@fitness.gnexuset.com'
      };
      vi.mocked(auth as any).mockResolvedValue({ user: mockClient, expires: '' });

      await expect(requirePartnerOrAdmin()).rejects.toBeInstanceOf(NextResponse);

      try {
        await requirePartnerOrAdmin();
      } catch (err: any) {
        expect(err.status).toBe(403);
        const body = await err.json();
        expect(body.success).toBe(false);
        expect(body.error).toContain('Partner or admin access required');
      }
    });
  });

  // ─────────────────────────────────────────────────────────────
  // withApiHandler wrapper
  // ─────────────────────────────────────────────────────────────
  describe('withApiHandler', () => {
    it('should catch thrown NextResponses and return them directly', async () => {
      const responseToThrow = jsonError(401, 'Unauthorized throw');
      const handler = withApiHandler(async () => {
        throw responseToThrow;
      });

      const mockReq = new NextRequest('https://fitness.gnexuset.com/api/test');
      const res = await handler(mockReq);

      expect(res).toBe(responseToThrow);
      expect(res.status).toBe(401);
    });

    it('should return a 500 error response for unexpected thrown errors', async () => {
      const handler = withApiHandler(async () => {
        throw new Error('Database crash!');
      });

      const mockReq = new NextRequest('https://fitness.gnexuset.com/api/test');
      const res = await handler(mockReq);

      expect(res.status).toBe(500);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error).toBe('Internal server error');
    });
  });
});
