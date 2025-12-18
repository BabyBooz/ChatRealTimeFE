import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { WebSocketService } from '../../services/websocket.service';
import { ChatService } from '../../services/chat.service';
import { User } from '../../models/user.model';
import { ChatRoom } from '../../models/chat-room.model';
import { ChatMessage, MessageType } from '../../models/chat-message.model';
import { TypingNotification } from '../../models/typing-notification.model';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.scss']
})
export class ChatComponent implements OnInit, OnDestroy, AfterViewChecked {
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;

  currentUser: User | null = null;
  rooms: ChatRoom[] = [];
  onlineUsers: User[] = [];
  messages: ChatMessage[] = [];
  
  selectedRoom: ChatRoom | null = null;
  selectedPrivateUser: User | null = null;
  
  messageContent: string = '';
  activeTab: 'rooms' | 'users' = 'rooms';
  
  showCreateRoomModal: boolean = false;
  newRoomName: string = '';
  newRoomDescription: string = '';
  
  typingUsers: string[] = [];
  private typingTimeout: any;
  private subscriptions: Subscription[] = [];
  private shouldScrollToBottom = false;
  private roomsRefreshInterval: any;
  private usersRefreshInterval: any;

  constructor(
    private wsService: WebSocketService,
    private chatService: ChatService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const userStr = localStorage.getItem('currentUser');
    if (!userStr) {
      this.router.navigate(['/login']);
      return;
    }

    this.currentUser = JSON.parse(userStr);
    this.initializeWebSocket();
    this.loadRooms();
    this.loadOnlineUsers();
  }

  ngAfterViewChecked(): void {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.wsService.disconnect();
    
    // Clear intervals
    if (this.roomsRefreshInterval) {
      clearInterval(this.roomsRefreshInterval);
    }
    if (this.usersRefreshInterval) {
      clearInterval(this.usersRefreshInterval);
    }
    if (this.typingTimeout) {
      clearTimeout(this.typingTimeout);
    }
  }

  async initializeWebSocket(): Promise<void> {
    try {
      await this.wsService.connect(this.currentUser!.username);
      console.log('WebSocket connected successfully for user:', this.currentUser!.username);
      
      // Wait a bit for connection to stabilize
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Subscribe to private messages - ALWAYS listen
      console.log('Setting up private message subscription for:', this.currentUser!.username);
      const privateSub = this.wsService.subscribeToPrivateMessages(this.currentUser!.username)
        .subscribe(message => {
          if (message) {
            console.log('📨 Received private message:', message);
            
            // Add message if we're in private chat with sender or recipient
            if (this.selectedPrivateUser) {
              const isRelevant = (message.sender === this.selectedPrivateUser.username && message.recipient === this.currentUser!.username) ||
                                (message.recipient === this.selectedPrivateUser.username && message.sender === this.currentUser!.username);
              
              if (isRelevant) {
                console.log('✅ Adding message to UI');
                // Check if message already exists (avoid duplicates)
                const exists = this.messages.some(m => 
                  m.content === message.content && 
                  m.sender === message.sender && 
                  m.timestamp === message.timestamp
                );
                if (!exists) {
                  this.messages.push(message);
                  this.shouldScrollToBottom = true;
                }
              }
            }
          }
        });
      this.subscriptions.push(privateSub);
      console.log('✅ Private message subscription setup complete');
    } catch (error) {
      console.error('WebSocket connection failed:', error);
    }
  }

  loadRooms(): void {
    this.chatService.getAllRooms().subscribe({
      next: (rooms) => {
        this.rooms = rooms;
      },
      error: (err) => console.error('Error loading rooms:', err)
    });
    
    // Auto refresh rooms every 30 seconds - only set once
    if (!this.roomsRefreshInterval) {
      this.roomsRefreshInterval = setInterval(() => {
        this.chatService.getAllRooms().subscribe({
          next: (rooms) => {
            this.rooms = rooms;
          },
          error: (err) => console.error('Error loading rooms:', err)
        });
      }, 30000);
    }
  }

  loadOnlineUsers(): void {
    this.chatService.getOnlineUsers().subscribe({
      next: (users) => {
        this.onlineUsers = users.filter(u => u.username !== this.currentUser?.username);
      },
      error: (err) => console.error('Error loading users:', err)
    });
    
    // Refresh every 10 seconds - only set once
    if (!this.usersRefreshInterval) {
      this.usersRefreshInterval = setInterval(() => {
        this.chatService.getOnlineUsers().subscribe({
          next: (users) => {
            this.onlineUsers = users.filter(u => u.username !== this.currentUser?.username);
          },
          error: (err) => console.error('Error loading users:', err)
        });
      }, 10000);
    }
  }

  selectRoom(room: ChatRoom): void {
    // Unsubscribe from previous room subscriptions
    this.unsubscribeFromRoom();
    
    this.selectedRoom = room;
    this.selectedPrivateUser = null;
    this.messages = [];
    this.typingUsers = [];
    
    // Join room
    this.chatService.joinRoom(room.roomName, this.currentUser!.username).subscribe({
      next: () => {
        // Subscribe to room messages
        const roomSub = this.wsService.subscribeToRoom(room.roomName)
          .subscribe(message => {
            if (message) {
              this.messages.push(message);
              this.shouldScrollToBottom = true;
            }
          });
        this.subscriptions.push(roomSub);

        // Subscribe to typing notifications
        console.log('🔔 Setting up typing subscription for room:', room.roomName);
        const typingSub = this.wsService.subscribeToTyping(room.roomName)
          .subscribe(notification => {
            if (notification) {
              console.log('🔔 Received typing notification in component:', notification);
              this.handleTypingNotification(notification);
            }
          });
        this.subscriptions.push(typingSub);
        console.log('✅ Typing subscription added. Total subscriptions:', this.subscriptions.length);

        // Send join message
        const joinMessage: ChatMessage = {
          type: MessageType.JOIN,
          content: `${this.currentUser!.fullName} đã tham gia phòng`,
          sender: this.currentUser!.username,
          roomName: room.roomName
        };
        this.wsService.sendJoinNotification(joinMessage);

        // Load message history
        this.chatService.getRoomMessages(room.roomName).subscribe({
          next: (messages) => {
            this.messages = messages;
            this.shouldScrollToBottom = true;
          },
          error: (err) => console.error('Error loading messages:', err)
        });
      },
      error: (err) => console.error('Error joining room:', err)
    });
  }

  selectPrivateChat(user: User): void {
    // Unsubscribe from previous room subscriptions
    this.unsubscribeFromRoom();
    
    this.selectedPrivateUser = user;
    this.selectedRoom = null;
    this.messages = [];
    this.typingUsers = [];

    // Load private message history
    this.chatService.getPrivateMessages(this.currentUser!.username, user.username).subscribe({
      next: (messages) => {
        this.messages = messages;
        this.shouldScrollToBottom = true;
      },
      error: (err) => console.error('Error loading private messages:', err)
    });
  }

  sendMessage(): void {
    if (!this.messageContent.trim()) return;

    const message: ChatMessage = {
      type: MessageType.CHAT,
      content: this.messageContent.trim(),
      sender: this.currentUser!.username,
      senderName: this.currentUser!.fullName,
      senderColor: this.currentUser!.avatarColor,
      timestamp: new Date()
    };

    if (this.selectedRoom) {
      message.roomName = this.selectedRoom.roomName;
      this.wsService.sendMessage(message);
    } else if (this.selectedPrivateUser) {
      message.recipient = this.selectedPrivateUser.username;
      console.log('Sending private message to:', this.selectedPrivateUser.username);
      
      // Add message to UI immediately for sender
      this.messages.push(message);
      this.shouldScrollToBottom = true;
      
      // Send via WebSocket
      this.wsService.sendPrivateMessage(message);
    }

    this.messageContent = '';
  }

  onTyping(): void {
    if (!this.selectedRoom) return;

    // If user is typing (has content)
    if (this.messageContent.trim()) {
      const notification: TypingNotification = {
        username: this.currentUser!.username,
        fullName: this.currentUser!.fullName,
        roomName: this.selectedRoom.roomName,
        isTyping: true
      };

      console.log('Sending typing notification:', notification);
      this.wsService.sendTypingNotification(notification);

      // Clear previous timeout
      if (this.typingTimeout) {
        clearTimeout(this.typingTimeout);
      }

      // Stop typing after 1.5 seconds of no typing
      this.typingTimeout = setTimeout(() => {
        const stopNotification: TypingNotification = {
          username: this.currentUser!.username,
          fullName: this.currentUser!.fullName,
          roomName: this.selectedRoom!.roomName,
          isTyping: false
        };
        console.log('Sending stop typing notification:', stopNotification);
        this.wsService.sendTypingNotification(stopNotification);
      }, 1500);
    }
  }

  handleTypingNotification(notification: TypingNotification): void {
    console.log('Typing notification:', notification);
    if (notification.username === this.currentUser?.username) return;

    const displayName = notification.fullName || notification.username;
    
    if (notification.isTyping) {
      if (!this.typingUsers.includes(displayName)) {
        this.typingUsers.push(displayName);
        console.log('User typing:', displayName);
      }
    } else {
      this.typingUsers = this.typingUsers.filter(u => u !== displayName);
      console.log('User stopped typing:', displayName);
    }
  }

  createRoom(): void {
    if (!this.newRoomName.trim()) return;

    this.chatService.createRoom(
      this.newRoomName.trim(),
      this.newRoomDescription.trim(),
      this.currentUser!.username
    ).subscribe({
      next: (room) => {
        this.rooms.push(room);
        this.showCreateRoomModal = false;
        this.newRoomName = '';
        this.newRoomDescription = '';
        this.selectRoom(room);
      },
      error: (err) => console.error('Error creating room:', err)
    });
  }

  logout(): void {
    if (this.selectedRoom) {
      const leaveMessage: ChatMessage = {
        type: MessageType.LEAVE,
        content: `${this.currentUser!.fullName} đã rời phòng`,
        sender: this.currentUser!.username,
        roomName: this.selectedRoom.roomName
      };
      this.wsService.sendMessage(leaveMessage);
    }

    this.wsService.disconnect();
    localStorage.removeItem('currentUser');
    this.router.navigate(['/login']);
  }

  getChatTitle(): string {
    if (this.selectedRoom) {
      return this.selectedRoom.roomName;
    } else if (this.selectedPrivateUser) {
      return this.selectedPrivateUser.fullName;
    }
    return '';
  }

  getChatSubtitle(): string {
    if (this.selectedRoom) {
      return `${this.selectedRoom.members?.length || 0} thành viên`;
    } else if (this.selectedPrivateUser) {
      return 'Online';
    }
    return '';
  }

  getChatAvatar(): { icon: string, color: string } {
    if (this.selectedRoom) {
      return {
        icon: this.selectedRoom.type === 'PRIVATE' ? '🔒' : '🏠',
        color: '#667eea'
      };
    } else if (this.selectedPrivateUser) {
      return {
        icon: this.selectedPrivateUser.fullName.charAt(0),
        color: this.selectedPrivateUser.avatarColor
      };
    }
    return { icon: '💬', color: '#667eea' };
  }

  getTypingText(): string {
    if (this.typingUsers.length === 1) {
      return `${this.typingUsers[0]} đang gõ...`;
    } else if (this.typingUsers.length > 1) {
      return `${this.typingUsers.length} người đang gõ...`;
    }
    return '';
  }

  formatTime(timestamp: Date | undefined): string {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }

  private scrollToBottom(): void {
    try {
      this.messagesContainer.nativeElement.scrollTop = 
        this.messagesContainer.nativeElement.scrollHeight;
    } catch (err) {
      console.error('Error scrolling to bottom:', err);
    }
  }

  private unsubscribeFromRoom(): void {
    // Keep only the private message subscription (first one)
    // Unsubscribe from all room-specific subscriptions
    if (this.subscriptions.length > 1) {
      // Unsubscribe from room subscriptions (all except the first private message subscription)
      for (let i = 1; i < this.subscriptions.length; i++) {
        this.subscriptions[i].unsubscribe();
      }
      // Keep only the private message subscription
      this.subscriptions = [this.subscriptions[0]];
    }
  }
}
