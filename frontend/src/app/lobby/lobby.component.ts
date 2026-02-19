import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { WebSocketService } from '../services/websocket.service';
import { GameService, PlayerResponse, GameResponse } from '../services/game.service';

@Component({
  selector: 'app-lobby',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="lobby-container">
      <header class="lobby-header">
        <div class="logo-section">
          <span class="chess-icon">♔</span>
          <h1>Chess Arena</h1>
        </div>
        <div class="user-section">
          <span class="user-badge">
            <span class="status-dot"></span>
            {{ authService.username }}
          </span>
          <button class="btn-logout" (click)="logout()">Déconnexion</button>
        </div>
      </header>

      <main class="lobby-content">
        <!-- Connection status -->
        <div class="connection-status" [class.connected]="wsConnected">
          <span class="pulse"></span>
          {{ wsConnected ? 'Connecté au serveur' : 'Connexion en cours...' }}
        </div>

        <!-- Invitation notification -->
        <div class="invitation-overlay" *ngIf="pendingInvitation">
          <div class="invitation-card">
            <div class="invitation-icon">⚔️</div>
            <h2>Défi reçu !</h2>
            <p><strong>{{ pendingInvitation.fromUsername }}</strong> vous invite à jouer</p>
            <div class="invitation-actions">
              <button class="btn-accept" (click)="respondInvitation(true)">Accepter</button>
              <button class="btn-refuse" (click)="respondInvitation(false)">Refuser</button>
            </div>
          </div>
        </div>

        <div class="lobby-grid">
          <!-- Online Players -->
          <div class="panel players-panel">
            <div class="panel-header">
              <h2>Joueurs en ligne</h2>
              <span class="badge">{{ onlinePlayers.length }}</span>
            </div>
            <div class="players-list">
              <div class="player-item" *ngFor="let player of onlinePlayers"
                   [class.self]="player.username === authService.username">
                <div class="player-info">
                  <span class="player-avatar">{{ player.username.charAt(0).toUpperCase() }}</span>
                  <span class="player-name">{{ player.username }}</span>
                  <span class="self-tag" *ngIf="player.username === authService.username">(vous)</span>
                </div>
                <button class="btn-invite" *ngIf="player.username !== authService.username"
                        (click)="invitePlayer(player.username)"
                        [disabled]="inviteSent === player.username">
                  {{ inviteSent === player.username ? 'Invitation envoyée' : 'Défier' }}
                </button>
              </div>
              <div class="empty-state" *ngIf="onlinePlayers.length <= 1">
                <span class="empty-icon">👤</span>
                <p>Aucun autre joueur en ligne</p>
                <p class="empty-hint">Attendez qu'un autre joueur se connecte</p>
              </div>
            </div>
          </div>

          <!-- Past Games -->
          <div class="panel games-panel">
            <div class="panel-header">
              <h2>Parties terminées</h2>
            </div>
            <div class="games-list">
              <div class="game-item" *ngFor="let game of finishedGames" (click)="viewReplay(game)">
                <div class="game-players">
                  <span>{{ game.whitePlayer }} ♔</span>
                  <span class="vs">vs</span>
                  <span>♚ {{ game.blackPlayer }}</span>
                </div>
                <div class="game-result">
                  <span class="winner-badge" *ngIf="game.winner">
                    🏆 {{ game.winner }}
                  </span>
                  <span class="replay-btn">▶ Revoir</span>
                </div>
              </div>
              <div class="empty-state" *ngIf="finishedGames.length === 0">
                <span class="empty-icon">♟️</span>
                <p>Aucune partie terminée</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .lobby-container {
      min-height: 100vh;
      background: linear-gradient(135deg, #0f0c29, #302b63, #24243e);
      color: #fff;
    }
    .lobby-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 32px;
      background: rgba(0, 0, 0, 0.3);
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }
    .logo-section {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .logo-section .chess-icon {
      font-size: 28px;
      filter: drop-shadow(0 0 10px rgba(255, 215, 0, 0.5));
    }
    .logo-section h1 {
      font-size: 22px;
      font-weight: 700;
      margin: 0;
    }
    .user-section {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .user-badge {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background: rgba(255, 255, 255, 0.08);
      border-radius: 30px;
      font-weight: 500;
      font-size: 14px;
    }
    .status-dot {
      width: 8px;
      height: 8px;
      background: #4ade80;
      border-radius: 50%;
      animation: pulse-dot 2s infinite;
    }
    @keyframes pulse-dot {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
    .btn-logout {
      padding: 8px 16px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: rgba(255, 255, 255, 0.7);
      border-radius: 8px;
      cursor: pointer;
      font-size: 13px;
      transition: all 0.3s;
    }
    .btn-logout:hover {
      background: rgba(255, 100, 100, 0.15);
      border-color: rgba(255, 100, 100, 0.3);
      color: #ff6b6b;
    }
    .lobby-content {
      max-width: 1000px;
      margin: 0 auto;
      padding: 32px;
    }
    .connection-status {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 20px;
      background: rgba(255, 200, 0, 0.1);
      border: 1px solid rgba(255, 200, 0, 0.2);
      border-radius: 12px;
      color: #ffd700;
      font-size: 13px;
      margin-bottom: 24px;
    }
    .connection-status.connected {
      background: rgba(74, 222, 128, 0.1);
      border-color: rgba(74, 222, 128, 0.2);
      color: #4ade80;
    }
    .pulse {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: currentColor;
      animation: pulse-dot 2s infinite;
    }
    .lobby-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
    }
    .panel {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 16px;
      overflow: hidden;
    }
    .panel-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 20px 24px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }
    .panel-header h2 {
      font-size: 16px;
      font-weight: 600;
      margin: 0;
    }
    .badge {
      padding: 2px 10px;
      background: rgba(124, 92, 191, 0.3);
      color: #b79ae5;
      border-radius: 20px;
      font-size: 13px;
      font-weight: 600;
    }
    .players-list, .games-list {
      max-height: 480px;
      overflow-y: auto;
    }
    .player-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 24px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
      transition: background 0.2s;
    }
    .player-item:hover {
      background: rgba(255, 255, 255, 0.03);
    }
    .player-item.self {
      background: rgba(124, 92, 191, 0.08);
    }
    .player-info {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .player-avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: linear-gradient(135deg, #7c5cbf, #5a3e9e);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 14px;
    }
    .player-name {
      font-weight: 500;
      font-size: 14px;
    }
    .self-tag {
      color: rgba(255, 255, 255, 0.4);
      font-size: 12px;
    }
    .btn-invite {
      padding: 8px 16px;
      background: linear-gradient(135deg, #7c5cbf, #5a3e9e);
      color: #fff;
      border: none;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.3s;
    }
    .btn-invite:hover:not(:disabled) {
      transform: translateY(-1px);
      box-shadow: 0 4px 15px rgba(124, 92, 191, 0.4);
    }
    .btn-invite:disabled {
      background: rgba(255, 255, 255, 0.1);
      color: rgba(255, 255, 255, 0.4);
      cursor: not-allowed;
    }
    .game-item {
      padding: 14px 24px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
      cursor: pointer;
      transition: background 0.2s;
    }
    .game-item:hover {
      background: rgba(255, 255, 255, 0.03);
    }
    .game-players {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      margin-bottom: 6px;
    }
    .vs {
      color: rgba(255, 255, 255, 0.3);
      font-size: 12px;
    }
    .game-result {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .winner-badge {
      font-size: 12px;
      color: #ffd700;
    }
    .replay-btn {
      font-size: 12px;
      color: #9b7cd8;
    }
    .empty-state {
      padding: 40px 24px;
      text-align: center;
    }
    .empty-icon {
      font-size: 36px;
      display: block;
      margin-bottom: 12px;
    }
    .empty-state p {
      color: rgba(255, 255, 255, 0.5);
      font-size: 14px;
      margin: 4px 0;
    }
    .empty-hint {
      font-size: 12px !important;
      color: rgba(255, 255, 255, 0.3) !important;
    }
    /* Invitation overlay */
    .invitation-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.6);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 100;
      backdrop-filter: blur(8px);
    }
    .invitation-card {
      background: rgba(30, 20, 60, 0.95);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 20px;
      padding: 40px;
      text-align: center;
      max-width: 360px;
      animation: slideIn 0.3s ease;
    }
    @keyframes slideIn {
      from { transform: scale(0.9); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }
    .invitation-icon {
      font-size: 48px;
      margin-bottom: 16px;
    }
    .invitation-card h2 {
      margin: 0 0 12px;
      font-size: 22px;
    }
    .invitation-card p {
      color: rgba(255, 255, 255, 0.7);
      font-size: 15px;
      margin: 0 0 24px;
    }
    .invitation-actions {
      display: flex;
      gap: 12px;
    }
    .btn-accept {
      flex: 1;
      padding: 12px;
      background: linear-gradient(135deg, #4ade80, #22c55e);
      color: #000;
      border: none;
      border-radius: 12px;
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s;
    }
    .btn-accept:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(74, 222, 128, 0.4);
    }
    .btn-refuse {
      flex: 1;
      padding: 12px;
      background: rgba(255, 255, 255, 0.08);
      color: rgba(255, 255, 255, 0.7);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 12px;
      font-size: 15px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.3s;
    }
    .btn-refuse:hover {
      background: rgba(255, 100, 100, 0.15);
      border-color: rgba(255, 100, 100, 0.3);
      color: #ff6b6b;
    }
    @media (max-width: 768px) {
      .lobby-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class LobbyComponent implements OnInit, OnDestroy {
  onlinePlayers: PlayerResponse[] = [];
  finishedGames: GameResponse[] = [];
  pendingInvitation: any = null;
  inviteSent: string | null = null;
  wsConnected = false;

  private subscriptions: Subscription[] = [];

  constructor(
    public authService: AuthService,
    private wsService: WebSocketService,
    private gameService: GameService,
    private router: Router
  ) { }

  ngOnInit(): void {
    // Check for active game first
    this.gameService.getActiveGame().subscribe({
      next: (game: GameResponse) => {
        if (game) {
          this.router.navigate(['/game', game.id]);
        }
      },
      error: () => { }
    });

    // Connect to WebSocket
    this.wsService.connect();

    // Subscribe to connection status
    this.subscriptions.push(
      this.wsService.connected$.subscribe((connected: boolean) => {
        this.wsConnected = connected;
      })
    );

    // Subscribe to lobby (player list)
    const lobbySubject = this.wsService.subscribe('/topic/lobby');
    this.subscriptions.push(
      lobbySubject.subscribe((players: PlayerResponse[]) => {
        this.onlinePlayers = players;
      })
    );

    // Subscribe to invitations
    const invSubject = this.wsService.subscribe('/user/queue/invitations');
    this.subscriptions.push(
      invSubject.subscribe((invitation: any) => {
        if (invitation.status === 'PENDING') {
          this.pendingInvitation = invitation;
        } else if (invitation.status === 'REFUSED') {
          this.inviteSent = null;
        }
      })
    );

    // Subscribe to game start
    const gameStartSubject = this.wsService.subscribe('/user/queue/game-start');
    this.subscriptions.push(
      gameStartSubject.subscribe((invitation: any) => {
        if (invitation.status === 'ACCEPTED' && invitation.gameId) {
          this.router.navigate(['/game', invitation.gameId]);
        }
      })
    );

    // Load finished games
    this.gameService.getFinishedGames().subscribe({
      next: (games: GameResponse[]) => this.finishedGames = games,
      error: () => { }
    });

    // Fallback: load online players via REST
    this.gameService.getOnlinePlayers().subscribe({
      next: (players: PlayerResponse[]) => {
        if (this.onlinePlayers.length === 0) {
          this.onlinePlayers = players;
        }
      },
      error: () => { }
    });
  }

  invitePlayer(username: string): void {
    this.wsService.send('/app/invite', { toUsername: username });
    this.inviteSent = username;
    setTimeout(() => this.inviteSent = null, 10000);
  }

  respondInvitation(accept: boolean): void {
    const response = {
      fromUsername: this.pendingInvitation.fromUsername,
      toUsername: this.authService.username,
      status: accept ? 'ACCEPTED' : 'REFUSED'
    };
    this.wsService.send('/app/invite/respond', response);
    this.pendingInvitation = null;
  }

  viewReplay(game: GameResponse): void {
    this.router.navigate(['/replay', game.id]);
  }

  logout(): void {
    this.wsService.disconnect();
    this.authService.logout();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(s => s.unsubscribe());
  }
}
