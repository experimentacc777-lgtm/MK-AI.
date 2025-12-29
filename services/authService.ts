
import { User } from '../types';

const STORAGE_KEY = 'mk_ai_user';

export const authService = {
  getCurrentUser: (): User | null => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  },

  loginWithGoogle: async (): Promise<User> => {
    // In a real production app, you would use Firebase Auth here
    // Example: const result = await signInWithPopup(auth, provider);
    const mockUser: User = {
      id: 'google_' + Math.random().toString(36).substr(2, 9),
      name: 'Mohtashim Khan (Dev)',
      email: 'mohtashim@example.com',
      photoURL: 'https://picsum.photos/seed/mk/200',
      isGuest: false,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mockUser));
    return mockUser;
  },

  continueAsGuest: (): User => {
    const guestUser: User = {
      id: 'guest_' + Math.random().toString(36).substr(2, 9),
      name: 'Guest Explorer',
      email: 'guest@mk-ai.local',
      isGuest: true,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(guestUser));
    return guestUser;
  },

  logout: () => {
    localStorage.removeItem(STORAGE_KEY);
  }
};
