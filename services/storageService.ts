
import { ChatSession, GeneratedImage, User } from '../types';

const SESSIONS_KEY = 'mk_ai_sessions';
const IMAGES_KEY = 'mk_ai_images';

export const storageService = {
  saveSession: (session: ChatSession, user: User) => {
    const sessions = storageService.getSessions(user);
    const index = sessions.findIndex(s => s.id === session.id);
    if (index > -1) {
      sessions[index] = session;
    } else {
      sessions.unshift(session);
    }
    localStorage.setItem(`${SESSIONS_KEY}_${user.id}`, JSON.stringify(sessions));
  },

  getSessions: (user: User): ChatSession[] => {
    const stored = localStorage.getItem(`${SESSIONS_KEY}_${user.id}`);
    return stored ? JSON.parse(stored) : [];
  },

  clearHistory: (user: User) => {
    localStorage.removeItem(`${SESSIONS_KEY}_${user.id}`);
  },

  saveImage: (image: GeneratedImage, user: User) => {
    const images = storageService.getImages(user);
    images.unshift(image);
    localStorage.setItem(`${IMAGES_KEY}_${user.id}`, JSON.stringify(images));
  },

  getImages: (user: User): GeneratedImage[] => {
    const stored = localStorage.getItem(`${IMAGES_KEY}_${user.id}`);
    return stored ? JSON.parse(stored) : [];
  }
};
