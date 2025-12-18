import { Injectable } from '@angular/core';
import { Client, IMessage } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { BehaviorSubject, Observable } from 'rxjs';
import { ChatMessage } from '../models/chat-message.model';
import { TypingNotification } from '../models/typing-notification.model';

@Injectable({
  providedIn: 'root'
})
export class WebSocketService {
  private stompClient: Client | null = null;
  private connected$ = new BehaviorSubject<boolean>(false);

  constructor() {}

  connect(username: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const socket = new SockJS('http://localhost:8080/ws');
      
      this.stompClient = new Client({
        webSocketFactory: () => socket as any,
        debug: (str) => console.log('STOMP: ' + str),
        reconnectDelay: 5000,
        heartbeatIncoming: 4000,
        heartbeatOutgoing: 4000,
      });

      this.stompClient.onConnect = () => {
        console.log('WebSocket Connected!');
        this.connected$.next(true);
        resolve();
      };

      this.stompClient.onStompError = (frame) => {
        console.error('STOMP error:', frame);
        this.connected$.next(false);
        reject(frame);
      };

      this.stompClient.activate();
    });
  }

  disconnect(): void {
    if (this.stompClient) {
      this.stompClient.deactivate();
      this.connected$.next(false);
      console.log('WebSocket Disconnected!');
    }
  }

  isConnected(): Observable<boolean> {
    return this.connected$.asObservable();
  }

  // Subscribe to room messages
  subscribeToRoom(roomName: string): Observable<ChatMessage> {
    const subject = new BehaviorSubject<ChatMessage | null>(null);
    
    if (this.stompClient && this.stompClient.connected) {
      this.stompClient.subscribe(`/topic/room.${roomName}`, (message: IMessage) => {
        const chatMessage = JSON.parse(message.body) as ChatMessage;
        subject.next(chatMessage);
      });
    }
    
    return subject.asObservable() as Observable<ChatMessage>;
  }

  // Subscribe to private messages
  subscribeToPrivateMessages(username: string): Observable<ChatMessage> {
    const subject = new BehaviorSubject<ChatMessage | null>(null);
    
    if (this.stompClient && this.stompClient.connected) {
      console.log('✅ Subscribing to /topic/private.' + username);
      this.stompClient.subscribe(`/topic/private.${username}`, (message: IMessage) => {
        console.log('📨 Received private message via WebSocket:', message.body);
        const chatMessage = JSON.parse(message.body) as ChatMessage;
        subject.next(chatMessage);
      });
    } else {
      console.error('❌ Cannot subscribe - WebSocket not connected');
    }
    
    return subject.asObservable() as Observable<ChatMessage>;
  }

  // Subscribe to typing notifications
  subscribeToTyping(roomName: string): Observable<TypingNotification> {
    const subject = new BehaviorSubject<TypingNotification | null>(null);
    
    if (this.stompClient && this.stompClient.connected) {
      console.log('✅ Subscribing to typing: /topic/typing.' + roomName);
      this.stompClient.subscribe(`/topic/typing.${roomName}`, (message: IMessage) => {
        console.log('⌨️ Received typing notification:', message.body);
        const notification = JSON.parse(message.body) as TypingNotification;
        subject.next(notification);
      });
    } else {
      console.error('❌ Cannot subscribe to typing - WebSocket not connected');
    }
    
    return subject.asObservable() as Observable<TypingNotification>;
  }

  // Send message to room
  sendMessage(message: ChatMessage): void {
    if (this.stompClient && this.stompClient.connected) {
      this.stompClient.publish({
        destination: '/app/chat.sendMessage',
        body: JSON.stringify(message)
      });
    }
  }

  // Send private message
  sendPrivateMessage(message: ChatMessage): void {
    if (this.stompClient && this.stompClient.connected) {
      console.log('Sending private message:', message);
      this.stompClient.publish({
        destination: '/app/chat.sendPrivateMessage',
        body: JSON.stringify(message)
      });
    } else {
      console.error('Cannot send - WebSocket not connected');
    }
  }

  // Send join notification
  sendJoinNotification(message: ChatMessage): void {
    if (this.stompClient && this.stompClient.connected) {
      this.stompClient.publish({
        destination: '/app/chat.addUser',
        body: JSON.stringify(message)
      });
    }
  }

  // Send typing notification
  sendTypingNotification(notification: TypingNotification): void {
    if (this.stompClient && this.stompClient.connected) {
      console.log('⌨️ Sending typing notification:', notification);
      this.stompClient.publish({
        destination: '/app/chat.typing',
        body: JSON.stringify(notification)
      });
    } else {
      console.error('❌ Cannot send typing - WebSocket not connected');
    }
  }
}
