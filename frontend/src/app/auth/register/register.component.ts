import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="auth-container">
      <div class="auth-card">
        <div class="auth-header">
          <span class="chess-icon">♚</span>
          <h1>Chess Arena</h1>
          <p>Créez votre compte pour commencer</p>
        </div>
        <form (ngSubmit)="onRegister()" class="auth-form">
          <div class="form-group">
            <label for="username">Nom d'utilisateur</label>
            <input id="username" type="text" [(ngModel)]="username" name="username"
                   placeholder="Choisissez un nom d'utilisateur" required>
          </div>
          <div class="form-group">
            <label for="password">Mot de passe</label>
            <input id="password" type="password" [(ngModel)]="password" name="password"
                   placeholder="Choisissez un mot de passe" required>
          </div>
          <div class="form-group">
            <label for="confirmPassword">Confirmer le mot de passe</label>
            <input id="confirmPassword" type="password" [(ngModel)]="confirmPassword" name="confirmPassword"
                   placeholder="Confirmez votre mot de passe" required>
          </div>
          <div class="error" *ngIf="error">{{ error }}</div>
          <button type="submit" class="btn-primary" [disabled]="loading">
            {{ loading ? 'Création...' : 'Créer mon compte' }}
          </button>
        </form>
        <p class="auth-link">
          Déjà un compte ? <a routerLink="/login">Se connecter</a>
        </p>
      </div>
    </div>
  `,
  styles: [`
    .auth-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #0f0c29, #302b63, #24243e);
      padding: 20px;
    }
    .auth-card {
      background: rgba(255, 255, 255, 0.05);
      backdrop-filter: blur(20px);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 20px;
      padding: 40px;
      width: 100%;
      max-width: 420px;
      box-shadow: 0 25px 50px rgba(0, 0, 0, 0.3);
    }
    .auth-header {
      text-align: center;
      margin-bottom: 32px;
    }
    .chess-icon {
      font-size: 48px;
      display: block;
      margin-bottom: 12px;
      filter: drop-shadow(0 0 20px rgba(255, 215, 0, 0.5));
    }
    .auth-header h1 {
      color: #fff;
      font-size: 28px;
      margin: 0 0 8px;
      font-weight: 700;
    }
    .auth-header p {
      color: rgba(255, 255, 255, 0.6);
      font-size: 14px;
      margin: 0;
    }
    .form-group {
      margin-bottom: 20px;
    }
    .form-group label {
      display: block;
      color: rgba(255, 255, 255, 0.8);
      font-size: 13px;
      font-weight: 500;
      margin-bottom: 6px;
    }
    .form-group input {
      width: 100%;
      padding: 12px 16px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 12px;
      color: #fff;
      font-size: 15px;
      transition: all 0.3s;
      box-sizing: border-box;
    }
    .form-group input:focus {
      outline: none;
      border-color: #7c5cbf;
      background: rgba(255, 255, 255, 0.12);
      box-shadow: 0 0 0 3px rgba(124, 92, 191, 0.2);
    }
    .form-group input::placeholder {
      color: rgba(255, 255, 255, 0.3);
    }
    .btn-primary {
      width: 100%;
      padding: 14px;
      background: linear-gradient(135deg, #7c5cbf, #5a3e9e);
      color: #fff;
      border: none;
      border-radius: 12px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s;
      margin-top: 8px;
    }
    .btn-primary:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 8px 25px rgba(124, 92, 191, 0.4);
    }
    .btn-primary:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    .error {
      color: #ff6b6b;
      font-size: 13px;
      text-align: center;
      margin-bottom: 12px;
      padding: 8px;
      background: rgba(255, 107, 107, 0.1);
      border-radius: 8px;
    }
    .auth-link {
      text-align: center;
      margin-top: 24px;
      color: rgba(255, 255, 255, 0.5);
      font-size: 14px;
    }
    .auth-link a {
      color: #9b7cd8;
      text-decoration: none;
      font-weight: 500;
    }
    .auth-link a:hover {
      color: #b79ae5;
    }
  `]
})
export class RegisterComponent {
  username = '';
  password = '';
  confirmPassword = '';
  error = '';
  loading = false;

  constructor(private authService: AuthService, private router: Router) { }

  onRegister(): void {
    if (!this.username || !this.password || !this.confirmPassword) return;
    if (this.password !== this.confirmPassword) {
      this.error = 'Les mots de passe ne correspondent pas';
      return;
    }
    if (this.password.length < 3) {
      this.error = 'Le mot de passe doit contenir au moins 3 caractères';
      return;
    }
    this.loading = true;
    this.error = '';

    this.authService.register(this.username, this.password).subscribe({
      next: () => {
        this.router.navigate(['/lobby']);
      },
      error: () => {
        this.error = 'Ce nom d\'utilisateur est déjà pris';
        this.loading = false;
      }
    });
  }
}
