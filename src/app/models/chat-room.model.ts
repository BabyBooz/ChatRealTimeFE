export interface ChatRoom {
  id?: number;
  roomName: string;
  description?: string;
  type: RoomType;
  createdBy: string;
  members?: string[];
  createdAt?: Date;
  isActive?: boolean;
}

export enum RoomType {
  PUBLIC = 'PUBLIC',
  PRIVATE = 'PRIVATE'
}
