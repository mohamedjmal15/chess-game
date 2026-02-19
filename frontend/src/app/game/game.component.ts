import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { Chess, Move as ChessMove } from 'chess.js';
import { AuthService } from '../services/auth.service';
import { WebSocketService } from '../services/websocket.service';
import { GameService, GameResponse, MoveResponse } from '../services/game.service';

interface Square {
  row: number;
  col: number;
  piece: string | null;
  color: 'light' | 'dark';
  notation: string;
  highlight: boolean;
  lastMove: boolean;
  validTarget: boolean;
}

interface ChessPiece {
  type: string;
  color: 'WHITE' | 'BLACK';
  symbol: string;
}

const PIECE_SYMBOLS: { [key: string]: string } = {
  'WHITE_KING': '♔', 'WHITE_QUEEN': '♕', 'WHITE_ROOK': '♖',
  'WHITE_BISHOP': '♗', 'WHITE_KNIGHT': '♘', 'WHITE_PAWN': '♙',
  'BLACK_KING': '♚', 'BLACK_QUEEN': '♛', 'BLACK_ROOK': '♜',
  'BLACK_BISHOP': '♝', 'BLACK_KNIGHT': '♞', 'BLACK_PAWN': '♟'
};

const INITIAL_BOARD: string[][] = [
  ['BLACK_ROOK', 'BLACK_KNIGHT', 'BLACK_BISHOP', 'BLACK_QUEEN', 'BLACK_KING', 'BLACK_BISHOP', 'BLACK_KNIGHT', 'BLACK_ROOK'],
  ['BLACK_PAWN', 'BLACK_PAWN', 'BLACK_PAWN', 'BLACK_PAWN', 'BLACK_PAWN', 'BLACK_PAWN', 'BLACK_PAWN', 'BLACK_PAWN'],
  ['', '', '', '', '', '', '', ''],
  ['', '', '', '', '', '', '', ''],
  ['', '', '', '', '', '', '', ''],
  ['', '', '', '', '', '', '', ''],
  ['WHITE_PAWN', 'WHITE_PAWN', 'WHITE_PAWN', 'WHITE_PAWN', 'WHITE_PAWN', 'WHITE_PAWN', 'WHITE_PAWN', 'WHITE_PAWN'],
  ['WHITE_ROOK', 'WHITE_KNIGHT', 'WHITE_BISHOP', 'WHITE_QUEEN', 'WHITE_KING', 'WHITE_BISHOP', 'WHITE_KNIGHT', 'WHITE_ROOK']
];

@Component({
  selector: 'app-game',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="game-container">
      <header class="game-header">
        <button class="btn-back" (click)="goBack()">← Retour</button>
        <h1>♔ Chess Arena</h1>
        <div class="game-info">
          <span class="turn-indicator" [class.my-turn]="isMyTurn">
            {{ isMyTurn ? 'Votre tour' : 'Tour adverse' }}
          </span>
        </div>
      </header>

      <main class="game-content">
        <!-- Opponent info -->
        <div class="player-bar opponent">
          <span class="player-avatar">{{ opponentName.charAt(0).toUpperCase() }}</span>
          <span class="player-name">{{ opponentName }}</span>
          <span class="color-badge" [class.black]="true">{{ isWhite ? '♚ Noirs' : '♔ Blancs' }}</span>
        </div>

        <!-- Chess Board -->
        <div class="board-wrapper" [class.flipped]="!isWhite">
          <div class="board">
            <div class="row" *ngFor="let row of displayBoard; let r = index">
              <div class="square" *ngFor="let sq of row; let c = index"
                   [class.light]="sq.color === 'light'"
                   [class.dark]="sq.color === 'dark'"
                   [class.selected]="selectedSquare?.notation === sq.notation"
                   [class.highlight]="sq.highlight"
                   [class.last-move]="sq.lastMove"
                   [class.valid-target]="sq.validTarget"
                   (click)="onSquareClick(sq)">
                <span class="coord-label col-label" *ngIf="r === 7">{{ sq.notation[0] }}</span>
                <span class="coord-label row-label" *ngIf="c === 0">{{ sq.notation[1] }}</span>
                <span class="piece" *ngIf="sq.piece" [class.white-piece]="isWhitePiece(sq.piece)"
                      [class.black-piece]="!isWhitePiece(sq.piece)">
                  {{ getPieceSymbol(sq.piece) }}
                </span>
                <span class="valid-dot" *ngIf="sq.validTarget && !sq.piece"></span>
              </div>
            </div>
          </div>
        </div>

        <!-- Current player info -->
        <div class="player-bar self">
          <span class="player-avatar me">{{ authService.username?.charAt(0)?.toUpperCase() }}</span>
          <span class="player-name">{{ authService.username }}</span>
          <span class="color-badge">{{ isWhite ? '♔ Blancs' : '♚ Noirs' }}</span>
        </div>

        <!-- Side Panel -->
        <div class="side-panel">
          <div class="panel-section">
            <h3>Statut</h3>
            <div class="status-info">
              <div class="status-row">
                <span>Partie</span>
                <span class="status-value" [class.active]="gameStatus === 'ACTIVE'">
                  {{ gameStatus === 'ACTIVE' ? 'En cours' : 'Terminée' }}
                </span>
              </div>
              <div class="status-row">
                <span>Tour</span>
                <span class="status-value">{{ currentTurn === 'WHITE' ? 'Blancs' : 'Noirs' }}</span>
              </div>
            </div>
          </div>

          <div class="panel-section">
            <h3>Historique des coups</h3>
            <div class="moves-list">
              <div class="move-row" *ngFor="let move of moves; let i = index"
                   [class.latest]="i === moves.length - 1">
                <span class="move-number">{{ move.moveNumber }}.</span>
                <span class="move-piece">{{ getPieceSymbol(move.piece) }}</span>
                <span class="move-notation">{{ move.from }} → {{ move.to }}</span>
                <span class="move-player">{{ move.playerUsername }}</span>
              </div>
              <div class="empty-moves" *ngIf="moves.length === 0">
                Aucun coup joué
              </div>
            </div>
          </div>

          <div class="panel-actions" *ngIf="gameStatus === 'ACTIVE'">
            <button class="btn-resign" (click)="resign()">🏳️ Abandonner</button>
          </div>

          <div class="game-over" *ngIf="gameStatus === 'FINISHED'">
            <div class="game-over-card">
              <h3>🏆 Partie terminée</h3>
              <p *ngIf="winner">Gagnant : <strong>{{ winner }}</strong></p>
              <button class="btn-primary" (click)="goBack()">Retour au lobby</button>
            </div>
          </div>
        </div>
      </main>

      <!-- Promotion Dialog -->
      <div class="promotion-overlay" *ngIf="showPromotionDialog">
        <div class="promotion-card">
          <h2>Promotion</h2>
          <p>Choisissez votre nouvelle pièce :</p>
          <div class="promotion-options">
            <button (click)="confirmPromotion('q')">♕ Reine</button>
            <button (click)="confirmPromotion('r')">♖ Tour</button>
            <button (click)="confirmPromotion('b')">♗ Fou</button>
            <button (click)="confirmPromotion('n')">♘ Cavalier</button>
          </div>
        </div>
      </div>

      <!-- Check Indicator -->
      <div class="check-indicator" *ngIf="isCheck && gameStatus === 'ACTIVE'">
        ⚠️ ÉCHEC au Roi !
      </div>
    </div>
  `,
  styles: [`
    .game-container {
      min-height: 100vh;
      background: linear-gradient(135deg, #0f0c29, #302b63, #24243e);
      color: #fff;
    }
    .game-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 24px;
      background: rgba(0, 0, 0, 0.3);
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }
    .game-header h1 { font-size: 18px; margin: 0; }
    .btn-back {
      padding: 8px 16px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: rgba(255, 255, 255, 0.7);
      border-radius: 8px;
      cursor: pointer;
      font-size: 13px;
      transition: all 0.3s;
    }
    .btn-back:hover {
      background: rgba(255, 255, 255, 0.12);
    }
    .turn-indicator {
      padding: 6px 16px;
      background: rgba(255, 255, 255, 0.08);
      border-radius: 20px;
      font-size: 13px;
      font-weight: 500;
    }
    .turn-indicator.my-turn {
      background: rgba(74, 222, 128, 0.15);
      color: #4ade80;
      animation: glow-turn 2s infinite;
    }
    @keyframes glow-turn {
      0%, 100% { box-shadow: 0 0 5px rgba(74, 222, 128, 0.2); }
      50% { box-shadow: 0 0 15px rgba(74, 222, 128, 0.4); }
    }
    .game-content {
      display: grid;
      grid-template-columns: auto 280px;
      grid-template-rows: auto auto auto;
      gap: 0 24px;
      max-width: 900px;
      margin: 24px auto;
      padding: 0 24px;
    }
    /* Player bars */
    .player-bar {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 16px;
      background: rgba(255, 255, 255, 0.04);
      border-radius: 12px;
      margin-bottom: 8px;
      grid-column: 1;
    }
    .player-bar.self {
      margin-top: 8px;
      margin-bottom: 0;
    }
    .player-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.1);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 13px;
    }
    .player-avatar.me {
      background: linear-gradient(135deg, #7c5cbf, #5a3e9e);
    }
    .player-name { font-weight: 500; font-size: 14px; }
    .color-badge {
      margin-left: auto;
      font-size: 12px;
      color: rgba(255, 255, 255, 0.5);
    }
    /* Board */
    .board-wrapper {
      grid-column: 1;
      display: flex;
      justify-content: center;
    }
    .board {
      display: grid;
      grid-template-rows: repeat(8, 1fr);
      border: 3px solid rgba(255, 255, 255, 0.15);
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 15px 40px rgba(0, 0, 0, 0.5);
    }
    .row {
      display: grid;
      grid-template-columns: repeat(8, 1fr);
    }
    .square {
      width: 64px;
      height: 64px;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      cursor: pointer;
      transition: all 0.15s;
    }
    .square.light { background: #f0d9b5; }
    .square.dark { background: #b58863; }
    .square.selected { background: #f6f669 !important; }
    .square.last-move { background: rgba(255, 255, 100, 0.4) !important; }
    .square.valid-target.light { background: #cfd7a3; }
    .square.valid-target.dark { background: #a5a445; }
    .square:hover {
      filter: brightness(1.1);
    }
    .piece {
      font-size: 42px;
      line-height: 1;
      user-select: none;
      transition: transform 0.15s;
      cursor: grab;
      text-shadow: 1px 1px 2px rgba(0,0,0,0.3);
    }
    .valid-dot {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: rgba(0, 0, 0, 0.2);
    }
    .coord-label {
      position: absolute;
      font-size: 10px;
      font-weight: 600;
      opacity: 0.6;
    }
    .col-label { bottom: 2px; right: 4px; }
    .row-label { top: 2px; left: 4px; }
    .square.light .coord-label { color: #b58863; }
    .square.dark .coord-label { color: #f0d9b5; }
    /* Side panel */
    .side-panel {
      grid-column: 2;
      grid-row: 1 / 4;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 16px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .panel-section {
      padding: 16px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }
    .panel-section h3 {
      font-size: 13px;
      font-weight: 600;
      color: rgba(255, 255, 255, 0.7);
      margin: 0 0 12px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .status-row {
      display: flex;
      justify-content: space-between;
      font-size: 13px;
      padding: 4px 0;
      color: rgba(255, 255, 255, 0.5);
    }
    .status-value { color: #fff; font-weight: 500; }
    .status-value.active { color: #4ade80; }
    .moves-list {
      max-height: 300px;
      overflow-y: auto;
      flex: 1;
    }
    .move-row {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 8px;
      font-size: 12px;
      border-radius: 6px;
      transition: background 0.2s;
    }
    .move-row:hover { background: rgba(255, 255, 255, 0.04); }
    .move-row.latest { background: rgba(124, 92, 191, 0.15); }
    .move-number { color: rgba(255, 255, 255, 0.3); width: 24px; }
    .move-piece { font-size: 16px; }
    .move-notation { color: rgba(255, 255, 255, 0.8); font-weight: 500; }
    .move-player { margin-left: auto; color: rgba(255, 255, 255, 0.3); font-size: 11px; }
    .empty-moves {
      text-align: center;
      color: rgba(255, 255, 255, 0.3);
      padding: 20px;
      font-size: 13px;
    }
    .panel-actions {
      padding: 16px;
    }
    .btn-resign {
      width: 100%;
      padding: 10px;
      background: rgba(255, 100, 100, 0.1);
      border: 1px solid rgba(255, 100, 100, 0.2);
      color: #ff6b6b;
      border-radius: 10px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 500;
      transition: all 0.3s;
    }
    .btn-resign:hover {
      background: rgba(255, 100, 100, 0.2);
    }
    .game-over {
      padding: 16px;
    }
    .game-over-card {
      text-align: center;
      padding: 20px;
      background: rgba(255, 215, 0, 0.08);
      border-radius: 12px;
    }
    .game-over-card h3 {
      margin: 0 0 8px;
      font-size: 16px;
    }
    .game-over-card p {
      color: rgba(255, 255, 255, 0.7);
      font-size: 14px;
      margin: 0 0 16px;
    }
    .btn-primary {
      padding: 10px 24px;
      background: linear-gradient(135deg, #7c5cbf, #5a3e9e);
      color: #fff;
      border: none;
      border-radius: 10px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 500;
    }
    @media (max-width: 768px) {
      .game-content {
        grid-template-columns: 1fr;
      }
      .side-panel {
        grid-column: 1;
        grid-row: auto;
      }
      .square { width: 44px; height: 44px; }
      .piece { font-size: 30px; }
    }
    
    /* Promotion Dialog */
    .promotion-overlay {
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(0, 0, 0, 0.7);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      backdrop-filter: blur(4px);
    }
    .promotion-card {
      background: rgba(30, 20, 60, 0.95);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 20px;
      padding: 32px;
      text-align: center;
      box-shadow: 0 20px 50px rgba(0,0,0,0.5);
    }
    .promotion-options {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
      margin-top: 20px;
    }
    .promotion-options button {
      padding: 12px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #fff;
      border-radius: 12px;
      cursor: pointer;
      font-size: 14px;
      transition: all 0.2s;
    }
    .promotion-options button:hover {
      background: rgba(124, 92, 191, 0.3);
      border-color: rgba(124, 92, 191, 0.5);
    }
    .check-indicator {
      position: fixed;
      bottom: 24px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(255, 100, 100, 0.9);
      color: #fff;
      padding: 8px 20px;
      border-radius: 20px;
      font-weight: 600;
      font-size: 14px;
      box-shadow: 0 4px 15px rgba(255, 100, 100, 0.3);
      z-index: 100;
      animation: shake 0.5s ease-in-out;
    }
    @keyframes shake {
      0%, 100% { transform: translateX(-50%); }
      25% { transform: translateX(-55%); }
      75% { transform: translateX(-45%); }
    }
  `]
})
export class GameComponent implements OnInit, OnDestroy {
  board: string[][] = [];
  displayBoard: Square[][] = [];
  selectedSquare: Square | null = null;
  moves: MoveResponse[] = [];
  gameId: number = 0;
  isWhite = true;
  currentTurn = 'WHITE';
  gameStatus = 'ACTIVE';
  winner: string | null = null;
  opponentName = '';

  // Chess engine
  gameEngine = new Chess();

  // Promotion state
  showPromotionDialog = false;
  pendingPromotionMove: { from: string, to: string } | null = null;

  // Check state
  isCheck = false;

  private subscriptions: Subscription[] = [];

  constructor(
    public authService: AuthService,
    private wsService: WebSocketService,
    private gameService: GameService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.gameId = Number(this.route.snapshot.paramMap.get('id'));
    this.initBoard();
    this.loadGame();

    // WebSocket
    this.wsService.connect();

    const moveSubject = this.wsService.subscribe(`/topic/game/${this.gameId}`);
    this.subscriptions.push(
      moveSubject.subscribe((move: MoveResponse) => {
        this.applyMove(move);
      })
    );

    const statusSubject = this.wsService.subscribe(`/topic/game/${this.gameId}/status`);
    this.subscriptions.push(
      statusSubject.subscribe((game: GameResponse) => {
        this.gameStatus = game.status;
        this.winner = game.winner;
      })
    );
  }

  initBoard(): void {
    this.board = INITIAL_BOARD.map(row => [...row]);
    this.updateDisplayBoard();
  }

  loadGame(): void {
    this.gameService.getGame(this.gameId).subscribe({
      next: (game: GameResponse) => {
        this.isWhite = game.whitePlayer === this.authService.username;
        this.opponentName = this.isWhite ? game.blackPlayer : game.whitePlayer;

        // Load position into chess.js
        this.gameEngine.reset();
        this.moves = [];
        game.moves.forEach((move: MoveResponse) => {
          this.gameEngine.move({ from: move.from, to: move.to, promotion: move.promotion || 'q' });
          this.moves.push(move);
        });

        this.currentTurn = this.gameEngine.turn() === 'w' ? 'WHITE' : 'BLACK';
        this.gameStatus = game.status;
        this.winner = game.winner;
        this.isCheck = this.gameEngine.inCheck();

        this.syncBoardFromEngine();
        this.highlightLastMove();
      },
      error: () => {
        this.router.navigate(['/lobby']);
      }
    });
  }

  syncBoardFromEngine(): void {
    const engineBoard = this.gameEngine.board();
    this.board = [];
    for (let r = 0; r < 8; r++) {
      const row: string[] = [];
      for (let c = 0; c < 8; c++) {
        const piece = engineBoard[r][c];
        if (piece) {
          const colorPrefix = piece.color === 'w' ? 'WHITE_' : 'BLACK_';
          const typeName = {
            'p': 'PAWN', 'r': 'ROOK', 'n': 'KNIGHT', 'b': 'BISHOP', 'q': 'QUEEN', 'k': 'KING'
          }[piece.type];
          row.push(colorPrefix + typeName);
        } else {
          row.push('');
        }
      }
      this.board.push(row);
    }
    this.updateDisplayBoard();
  }

  get isMyTurn(): boolean {
    const turn = this.gameEngine.turn();
    return (this.isWhite && turn === 'w') || (!this.isWhite && turn === 'b');
  }

  onSquareClick(sq: Square): void {
    if (this.gameStatus !== 'ACTIVE' || !this.isMyTurn) return;

    if (this.selectedSquare) {
      if (this.selectedSquare.notation === sq.notation) {
        this.selectedSquare = null;
        this.clearHighlights();
        return;
      }

      const move = this.getMoveForSquares(this.selectedSquare, sq);
      if (move) {
        // Check for promotion
        if (this.isPromotionMove(this.selectedSquare, sq)) {
          this.pendingPromotionMove = { from: this.selectedSquare.notation, to: sq.notation };
          this.showPromotionDialog = true;
          return;
        }

        this.sendMove(this.selectedSquare, sq);
        this.selectedSquare = null;
        this.clearHighlights();
        return;
      }

      // Try selecting another own piece
      if (sq.piece && this.isOwnPiece(sq.piece)) {
        this.selectedSquare = sq;
        this.highlightValidMoves(sq);
        return;
      }

      this.selectedSquare = null;
      this.clearHighlights();
    } else {
      if (sq.piece && this.isOwnPiece(sq.piece)) {
        this.selectedSquare = sq;
        this.highlightValidMoves(sq);
      }
    }
  }

  getMoveForSquares(from: Square, to: Square): ChessMove | null {
    const moves = this.gameEngine.moves({ verbose: true });
    return moves.find(m => m.from === from.notation && m.to === to.notation) || null;
  }

  isPromotionMove(from: Square, to: Square): boolean {
    const piece = from.piece;
    if (!piece || !piece.endsWith('_PAWN')) return false;
    const targetRank = to.notation[1];
    return (piece.startsWith('WHITE') && targetRank === '8') ||
      (piece.startsWith('BLACK') && targetRank === '1');
  }

  isOwnPiece(piece: string): boolean {
    if (this.isWhite) return piece.startsWith('WHITE');
    return piece.startsWith('BLACK');
  }

  isWhitePiece(piece: string): boolean {
    return piece.startsWith('WHITE');
  }

  highlightValidMoves(sq: Square): void {
    this.clearHighlights();
    const moves = this.gameEngine.moves({ square: sq.notation as any, verbose: true });
    for (const row of this.displayBoard) {
      for (const s of row) {
        if (moves.some(m => m.to === s.notation)) {
          s.validTarget = true;
        }
      }
    }
  }



  clearHighlights(): void {
    for (const row of this.displayBoard) {
      for (const sq of row) {
        sq.highlight = false;
        sq.validTarget = false;
      }
    }
  }

  updateDisplayBoard(): void {
    this.displayBoard = [];
    for (let r = 0; r < 8; r++) {
      const row: Square[] = [];
      for (let c = 0; c < 8; c++) {
        const displayRow = this.isWhite ? r : 7 - r;
        const displayCol = this.isWhite ? c : 7 - c;
        const notation = String.fromCharCode(97 + displayCol) + (8 - displayRow);
        row.push({
          row: displayRow,
          col: displayCol,
          piece: this.board[displayRow][displayCol] || null,
          color: (displayRow + displayCol) % 2 === 0 ? 'light' : 'dark',
          notation,
          highlight: false,
          lastMove: false,
          validTarget: false
        });
      }
      this.displayBoard.push(row);
    }
  }

  confirmPromotion(pieceType: string): void {
    if (this.pendingPromotionMove) {
      const fromSq = this.displayBoard.flat().find(s => s.notation === this.pendingPromotionMove!.from);
      const toSq = this.displayBoard.flat().find(s => s.notation === this.pendingPromotionMove!.to);
      if (fromSq && toSq) {
        this.sendMove(fromSq, toSq, pieceType);
      }
      this.showPromotionDialog = false;
      this.pendingPromotionMove = null;
      this.selectedSquare = null;
      this.clearHighlights();
    }
  }

  sendMove(from: Square, to: Square, promotion?: string): void {
    const moveResult = this.gameEngine.move({
      from: from.notation,
      to: to.notation,
      promotion: promotion || 'q'
    });

    if (moveResult) {
      this.gameEngine.undo(); // Undo to let applyMove handle it via WebSocket/Sync
      const capturedPiece = moveResult.captured ? (moveResult.color === 'w' ? 'BLACK_' : 'WHITE_') + moveResult.captured.toUpperCase() : null;

      this.wsService.send('/app/game/move', {
        gameId: this.gameId,
        from: from.notation,
        to: to.notation,
        piece: from.piece,
        capturedPiece: capturedPiece,
        promotion: promotion
      });
    }
  }

  applyMove(move: MoveResponse): void {
    if (this.moves.find(m => m.moveNumber === move.moveNumber)) return;

    const result = this.gameEngine.move({
      from: move.from,
      to: move.to,
      promotion: move.promotion || 'q'
    });

    if (result) {
      this.moves.push(move);
      this.currentTurn = this.gameEngine.turn() === 'w' ? 'WHITE' : 'BLACK';
      this.isCheck = this.gameEngine.inCheck();

      if (this.gameEngine.isGameOver()) {
        this.gameStatus = 'FINISHED';
        if (this.gameEngine.isCheckmate()) {
          this.winner = this.gameEngine.turn() === 'w' ? this.opponentName : this.authService.username || 'Moi';
        } else {
          this.winner = 'Match nul';
        }
      }

      this.syncBoardFromEngine();
      this.highlightLastMove();
    }
  }



  highlightLastMove(): void {
    if (this.moves.length === 0) return;
    for (const row of this.displayBoard) {
      for (const sq of row) {
        sq.lastMove = false;
      }
    }
    const last = this.moves[this.moves.length - 1];
    for (const row of this.displayBoard) {
      for (const sq of row) {
        if (sq.notation === last.from || sq.notation === last.to) {
          sq.lastMove = true;
        }
      }
    }
  }

  getPieceSymbol(piece: string | null): string {
    if (!piece) return '';
    return PIECE_SYMBOLS[piece] || '';
  }

  resign(): void {
    if (confirm('Êtes-vous sûr de vouloir abandonner ?')) {
      this.gameService.resignGame(this.gameId).subscribe({
        next: () => {
          this.gameStatus = 'FINISHED';
        }
      });
    }
  }

  goBack(): void {
    this.router.navigate(['/lobby']);
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(s => s.unsubscribe());
    this.wsService.unsubscribe(`/topic/game/${this.gameId}`);
    this.wsService.unsubscribe(`/topic/game/${this.gameId}/status`);
  }
}
