import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { User } from '../models/user.model';
import { ChatRoom } from '../models/chat-room.model';
import { ChatMessage } from '../models/chat-message.model';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private apiUrl = 'http://localhost:8080/api';

  constructor(private http: HttpClient) {}

  // User APIs
  loginUser(username: string, fullName: string): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/users/login`, {
      username,
      fullName
    });
  }

  getOnlineUsers(): Observable<User[]> {
    return this.http.get<User[]>(`${this.apiUrl}/users/online`);
  }

  getAllUsers(): Observable<User[]> {
    return this.http.get<User[]>(`${this.apiUrl}/users`);
  }

  getUserByUsername(username: string): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/users/${username}`);
  }

  // Room APIs
  createRoom(roomName: string, description: string, createdBy: string, type: string = 'PUBLIC'): Observable<ChatRoom> {
    return this.http.post<ChatRoom>(`${this.apiUrl}/rooms`, {
      roomName,
      description,
      createdBy,
      type
    });
  }

  joinRoom(roomName: string, username: string): Observable<ChatRoom> {
    return this.http.post<ChatRoom>(`${this.apiUrl}/rooms/${roomName}/join`, {
      username
    });
  }

  leaveRoom(roomName: string, username: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/rooms/${roomName}/leave`, {
      username
    });
  }

  getPublicRooms(): Observable<ChatRoom[]> {
    return this.http.get<ChatRoom[]>(`${this.apiUrl}/rooms/public`);
  }

  getUserRooms(username: string): Observable<ChatRoom[]> {
    return this.http.get<ChatRoom[]>(`${this.apiUrl}/rooms/user/${username}`);
  }

  getAllRooms(): Observable<ChatRoom[]> {
    return this.http.get<ChatRoom[]>(`${this.apiUrl}/rooms`);
  }

  createPrivateRoom(user1: string, user2: string): Observable<ChatRoom> {
    return this.http.post<ChatRoom>(`${this.apiUrl}/rooms/private`, {
      user1,
      user2
    });
  }

  // Message APIs
  getRoomMessages(roomName: string): Observable<ChatMessage[]> {
    return this.http.get<ChatMessage[]>(`${this.apiUrl}/messages/room/${roomName}`);
  }

  getPrivateMessages(user1: string, user2: string): Observable<ChatMessage[]> {
    return this.http.get<ChatMessage[]>(`${this.apiUrl}/messages/private/${user1}/${user2}`);
  }
}
