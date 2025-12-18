# WebSocket Chat Application - Frontend

## 🚀 Tính năng

- ✅ Real-time messaging với WebSocket + STOMP
- ✅ Multiple chat rooms (Public/Private)
- ✅ Private messaging 1-1
- ✅ Typing indicators
- ✅ Online users list
- ✅ Message history
- ✅ Beautiful gradient UI với animations
- ✅ Responsive design

## 📋 Yêu cầu

- Node.js 18+
- Angular CLI 17
- Backend đang chạy tại http://localhost:8080

## 🛠️ Cài đặt

```bash
# Cài đặt dependencies
npm install

# Chạy development server
npm start

# Hoặc
ng serve
```

Mở trình duyệt tại: http://localhost:4200

## 🏗️ Cấu trúc dự án

```
src/app/
├── models/              # Data models
│   ├── user.model.ts
│   ├── chat-room.model.ts
│   ├── chat-message.model.ts
│   └── typing-notification.model.ts
├── services/            # Services
│   ├── websocket.service.ts    # WebSocket/STOMP client
│   └── chat.service.ts         # HTTP API client
└── pages/               # Components
    ├── login/           # Login page
    └── chat/            # Main chat page
```

## 🔌 WebSocket Endpoints

- **Connect**: `ws://localhost:8080/ws`
- **Send Message**: `/app/chat.sendMessage`
- **Private Message**: `/app/chat.sendPrivateMessage`
- **Join Room**: `/app/chat.addUser`
- **Typing**: `/app/chat.typing`

## 📡 Subscriptions

- **Room Messages**: `/topic/room.{roomName}`
- **Private Messages**: `/user/{username}/queue/messages`
- **Typing Notifications**: `/topic/typing.{roomName}`

## 🎨 UI Features

- Gradient backgrounds
- Smooth animations
- Avatar colors
- Typing indicators với bouncing dots
- Message bubbles
- Responsive sidebar
- Modal dialogs

## 🔧 Configuration

Backend URL có thể thay đổi trong:
- `src/app/services/chat.service.ts` (HTTP API)
- `src/app/services/websocket.service.ts` (WebSocket)

## 📝 Hướng dẫn sử dụng

1. Đăng nhập với username và tên hiển thị
2. Tạo phòng chat mới hoặc chọn phòng có sẵn
3. Gửi tin nhắn trong phòng
4. Chuyển sang tab "Users" để chat riêng 1-1
5. Xem typing indicators khi người khác đang gõ

## 🐛 Troubleshooting

**WebSocket không kết nối được:**
- Kiểm tra backend đang chạy tại port 8080
- Kiểm tra CORS configuration trong backend
- Xem console log để debug

**Messages không hiển thị:**
- Kiểm tra WebSocket connection status
- Verify subscription topics
- Check browser console for errors

## 📦 Dependencies

- `@angular/core`: ^17.0.0
- `@stomp/stompjs`: ^7.0.0
- `sockjs-client`: ^1.6.1
- `rxjs`: ^7.8.0

## 🎯 Next Steps

- [ ] Add file upload
- [ ] Add emoji picker
- [ ] Add message reactions
- [ ] Add user profiles
- [ ] Add notifications
- [ ] Add dark mode
