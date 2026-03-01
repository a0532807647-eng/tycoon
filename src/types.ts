export interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
  media?: {
    type: 'image' | 'video';
    url: string;
  };
}

export interface Contact {
  id: string;
  name: string;
  personality: string;
  role: string;
  avatar: string;
  lastMessage?: string;
  lastMessageTime?: Date;
  unreadCount: number;
}

export interface ChatState {
  [contactId: string]: Message[];
}

export interface GameStats {
  balance: number;
  employees: number;
  production: number;
  morale: number;
  hourlyIncome: number;
  hourlyExpenses: number;
}

export interface Upgrade {
  id: string;
  name: string;
  description: string;
  cost: number;
  impact: {
    production?: number;
    revenue?: number;
    morale?: number;
    employees?: number;
  };
  icon: string;
}
