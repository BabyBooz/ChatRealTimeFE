import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ChatService } from '../../services/chat.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  username: string = '';
  fullName: string = '';
  loading: boolean = false;
  error: string = '';

  constructor(
    private chatService: ChatService,
    private router: Router
  ) {}

  onLogin(): void {
    if (!this.username.trim() || !this.fullName.trim()) {
      this.error = 'Vui lòng nhập đầy đủ thông tin!';
      return;
    }

    this.loading = true;
    this.error = '';

    this.chatService.loginUser(this.username.trim(), this.fullName.trim()).subscribe({
      next: (user) => {
        console.log('Login successful:', user);
        localStorage.setItem('currentUser', JSON.stringify(user));
        this.router.navigate(['/chat']);
      },
      error: (err) => {
        console.error('Login error:', err);
        this.error = 'Đăng nhập thất bại. Vui lòng thử lại!';
        this.loading = false;
      }
    });
  }

  generateRandomColor(): string {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', 
      '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }
}
