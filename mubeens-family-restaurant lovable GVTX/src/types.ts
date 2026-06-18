export type Language = 'uz' | 'ru' | 'en';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  telegram?: string;
  isBlocked: boolean;
  isDeleted: boolean;
  createdAt: string;
}

export interface Booking {
  id: string;
  code: string; // 6-character code
  userId?: string; // If customer reserve. Optional if Admin creates manually
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  telegram?: string;
  roomId: string;
  date: string; // YYYY-MM-DD
  timeRange: string; // "18:00 - 20:00" etc
  guests: number;
  hasBirthday: boolean;
  birthdayMusic?: string; // name of uploaded/selected song
  birthdayCelebration?: string; // up to 1000 chars instruction
  facePhoto?: string; // mime photo data URL
  status: 'pending' | 'confirmed' | 'cancelled' | 'expired';
  createdAt: string;
}


export interface Room {
  id: string;
  name: string;
  capacity: string;
  price: number;
  bgImage?: string;
  /** Gallery of cabin photos (data URLs or http URLs). Mijoz birinchi rasmni varaqlab ko'ra oladi. */
  images?: string[];
  /** Free-form description shown in the user-facing detail modal. */
  description?: string;
  isActive?: boolean;
}

export interface PromoCoupon {
  code: string;
  discount: number;
  isActive: boolean;
}

export interface MenuItem {
  id: string;
  name: { uz: string; ru: string; en: string };
  description: { uz: string; ru: string; en: string };
  price: number;
  category: string;
  image?: string;
  /** Multiple images for the dish (galereya). */
  images?: string[];
  visible?: boolean;
}

export interface SystemLog {
  id: string;
  timestamp: string;
  action: string;
  description: string;
  details?: string;
}

export interface AdminConfig {
  aiInstructions: string;
  telegramToken: string;
  telegramChatId: string;
  roomPricing: Record<string, number>;
  animationsEnabled?: boolean;
  themeIntensity?: 'soft' | 'radiant' | 'hyper';
  bMusicEnabled?: boolean;
  notificationsEnabled?: boolean;
  seasonalPricing?: string;
}

export interface LeaderboardUser {
  fullName: string;
  email?: string;
  bookingCount: number;
}
