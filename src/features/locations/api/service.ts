import { prisma } from '@/lib/prisma';
import { logAdminAudit } from '@/features/admin/api/service';

// ─────────────────────────────────────────────────────────
// Client / Public Services
// ─────────────────────────────────────────────────────────

export async function getActiveGyms(search?: string) {
  return prisma.gym.findMany({
    where: {
      isActive: true,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { address: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
              { amenities: { hasSome: [search] } }
            ]
          }
        : {})
    },
    orderBy: { name: 'asc' }
  });
}

export async function getActiveFoodProviders(search?: string, type?: string) {
  return prisma.foodProvider.findMany({
    where: {
      isActive: true,
      ...(type && type !== 'ALL' ? { type } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { address: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } }
            ]
          }
        : {})
    },
    orderBy: { name: 'asc' }
  });
}

// ─────────────────────────────────────────────────────────
// Admin Services
// ─────────────────────────────────────────────────────────

export async function getAllGymsAdmin() {
  const gyms = await prisma.gym.findMany({
    include: {
      reviews: {
        select: { rating: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  return gyms.map((g) => {
    const totalReviews = g.reviews.length;
    const averageRating =
      totalReviews > 0
        ? parseFloat((g.reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1))
        : 5.0;
    return {
      ...g,
      averageRating,
      totalReviews
    };
  });
}

export async function getAllFoodProvidersAdmin() {
  const providers = await prisma.foodProvider.findMany({
    include: {
      reviews: {
        select: { rating: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  return providers.map((p) => {
    const totalReviews = p.reviews.length;
    const averageRating =
      totalReviews > 0
        ? parseFloat((p.reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1))
        : 5.0;
    return {
      ...p,
      averageRating,
      totalReviews
    };
  });
}

export async function createGym(
  adminUserId: string,
  data: {
    name: string;
    description?: string | null;
    address: string;
    latitude: number;
    longitude: number;
    contactNumber?: string | null;
    website?: string | null;
    imageUrl?: string | null;
    amenities: string[];
    pricing?: any;
    openingHours?: any;
    isActive?: boolean;
  }
) {
  const gym = await prisma.gym.create({
    data: {
      name: data.name,
      description: data.description,
      address: data.address,
      latitude: data.latitude,
      longitude: data.longitude,
      contactNumber: data.contactNumber,
      website: data.website,
      imageUrl: data.imageUrl,
      amenities: data.amenities,
      pricing: data.pricing ?? undefined,
      openingHours: data.openingHours ?? undefined,
      isActive: data.isActive ?? true
    }
  });

  await logAdminAudit({
    adminUserId,
    action: 'CREATE_GYM',
    targetType: 'Gym',
    targetId: gym.id,
    details: { name: gym.name, address: gym.address }
  });

  return gym;
}

export async function updateGym(
  adminUserId: string,
  id: string,
  data: {
    name?: string;
    description?: string | null;
    address?: string;
    latitude?: number;
    longitude?: number;
    contactNumber?: string | null;
    website?: string | null;
    imageUrl?: string | null;
    amenities?: string[];
    pricing?: any;
    openingHours?: any;
    isActive?: boolean;
  }
) {
  const gym = await prisma.gym.update({
    where: { id },
    data: {
      name: data.name,
      description: data.description,
      address: data.address,
      latitude: data.latitude,
      longitude: data.longitude,
      contactNumber: data.contactNumber,
      website: data.website,
      imageUrl: data.imageUrl,
      amenities: data.amenities,
      pricing: data.pricing ?? undefined,
      openingHours: data.openingHours ?? undefined,
      isActive: data.isActive
    }
  });

  await logAdminAudit({
    adminUserId,
    action: 'UPDATE_GYM',
    targetType: 'Gym',
    targetId: gym.id,
    details: { name: gym.name, changedFields: Object.keys(data) }
  });

  return gym;
}

export async function deleteGym(adminUserId: string, id: string) {
  const gym = await prisma.gym.delete({
    where: { id }
  });

  await logAdminAudit({
    adminUserId,
    action: 'DELETE_GYM',
    targetType: 'Gym',
    targetId: id,
    details: { name: gym.name }
  });

  return gym;
}

export async function createFoodProvider(
  adminUserId: string,
  data: {
    name: string;
    description?: string | null;
    address: string;
    latitude: number;
    longitude: number;
    contactNumber?: string | null;
    website?: string | null;
    imageUrl?: string | null;
    type: string;
    deliveryEnabled?: boolean;
    deliveryDetails?: string | null;
    menuHighlights?: any;
    openingHours?: any;
    isActive?: boolean;
  }
) {
  const provider = await prisma.foodProvider.create({
    data: {
      name: data.name,
      description: data.description,
      address: data.address,
      latitude: data.latitude,
      longitude: data.longitude,
      contactNumber: data.contactNumber,
      website: data.website,
      imageUrl: data.imageUrl,
      type: data.type,
      deliveryEnabled: data.deliveryEnabled ?? false,
      deliveryDetails: data.deliveryDetails,
      menuHighlights: data.menuHighlights ?? undefined,
      openingHours: data.openingHours ?? undefined,
      isActive: data.isActive ?? true
    }
  });

  await logAdminAudit({
    adminUserId,
    action: 'CREATE_FOOD_PROVIDER',
    targetType: 'FoodProvider',
    targetId: provider.id,
    details: { name: provider.name, type: provider.type }
  });

  return provider;
}

export async function updateFoodProvider(
  adminUserId: string,
  id: string,
  data: {
    name?: string;
    description?: string | null;
    address?: string;
    latitude?: number;
    longitude?: number;
    contactNumber?: string | null;
    website?: string | null;
    imageUrl?: string | null;
    type?: string;
    deliveryEnabled?: boolean;
    deliveryDetails?: string | null;
    menuHighlights?: any;
    openingHours?: any;
    isActive?: boolean;
  }
) {
  const provider = await prisma.foodProvider.update({
    where: { id },
    data: {
      name: data.name,
      description: data.description,
      address: data.address,
      latitude: data.latitude,
      longitude: data.longitude,
      contactNumber: data.contactNumber,
      website: data.website,
      imageUrl: data.imageUrl,
      type: data.type,
      deliveryEnabled: data.deliveryEnabled,
      deliveryDetails: data.deliveryDetails,
      menuHighlights: data.menuHighlights ?? undefined,
      openingHours: data.openingHours ?? undefined,
      isActive: data.isActive
    }
  });

  await logAdminAudit({
    adminUserId,
    action: 'UPDATE_FOOD_PROVIDER',
    targetType: 'FoodProvider',
    targetId: provider.id,
    details: { name: provider.name, changedFields: Object.keys(data) }
  });

  return provider;
}

export async function deleteFoodProvider(adminUserId: string, id: string) {
  const provider = await prisma.foodProvider.delete({
    where: { id }
  });

  await logAdminAudit({
    adminUserId,
    action: 'DELETE_FOOD_PROVIDER',
    targetType: 'FoodProvider',
    targetId: id,
    details: { name: provider.name }
  });

  return provider;
}
