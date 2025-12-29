
export enum AppTab {
  CHAT = 'CHAT',
  HISTORY = 'HISTORY',
  PROFILE = 'PROFILE'
}

export interface User {
  id: string;
  name: string;
  email: string;
  photoURL?: string;
  isGuest: boolean;
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: number;
  image?: string;
  videoUrl?: string;
  isAnimating?: boolean;
  audio?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  lastUpdated: number;
}

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  timestamp: number;
  type: 'static' | 'animated';
  videoUrl?: string;
}
