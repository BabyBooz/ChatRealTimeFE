export interface ChatMessage {
  id?: number;
  type: MessageType;
  content: string;
  sender: string;
  senderName?: string;
  senderColor?: string;
  roomName?: string;
  recipient?: string;
  timestamp?: Date;
  isRead?: boolean;
}

export enum MessageType {
  CHAT = 'CHAT',
  JOIN = 'JOIN',
  LEAVE = 'LEAVE',
  TYPING = 'TYPING'
}
