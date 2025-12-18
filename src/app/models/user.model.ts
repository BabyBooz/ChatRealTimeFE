export interface User {
  id?: number;
  username: string;
  fullName: string;
  avatarColor: string;
  status: UserStatus;
  sessionId?: string;
  lastSeen?: Date;
  createdAt?: Date;
}

export enum UserStatus {
  ONLINE = 'ONLINE',
  OFFLINE = 'OFFLINE',
  AWAY = 'AWAY'
}
