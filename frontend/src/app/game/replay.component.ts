import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Chess } from 'chess.js';
import { GameService, GameResponse, MoveResponse } from '../services/game.service';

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
  selector: 'app-replay',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="replay-container">
      <header class="replay-header">
        <button class="btn-back" (click)="goBack()">← Retour</button>
        <h1>♔ Relecture de partie</h1>
        <div class="game-players-info">
          {{ game?.whitePlayer }} (Blancs) vs {{ game?.blackPlayer }} (Noirs)
        </div>
      </header>

      <main class="replay-content">
        <div class="board">
          <div class="row" *ngFor="let row of displayBoard; let r = index">
            <div class="square" *ngFor="let sq of row"
                 [class.light]="sq.color === 'light'"
                 [class.dark]="sq.color === 'dark'"
                 [class.last-move]="sq.lastMove">
              <span class="piece" *ngIf="sq.piece">{{ getPieceSymbol(sq.piece) }}</span>
            </div>
          </div>
        </div>

        <div class="controls-panel">
          <div class="move-counter">
            Coup {{ currentMoveIndex }} / {{ allMoves.length }}
          </div>

          <div class="replay-controls">
            <button (click)="goToStart()" [disabled]="currentMoveIndex === 0">⏮</button>
            <button (click)="prevMove()" [disabled]="currentMoveIndex === 0">◀</button>
            <button (click)="toggleAutoPlay()" class="btn-play">
              {{ autoPlaying ? '⏸' : '▶' }}
            </button>
            <button (click)="nextMove()" [disabled]="currentMoveIndex >= allMoves.length">▶</button>
            <button (click)="goToEnd()" [disabled]="currentMoveIndex >= allMoves.length">⏭</button>
          </div>

          <div class="moves-list">
            <div class="move-row" *ngFor="let move of allMoves; let i = index"
                 [class.active]="i < currentMoveIndex"
                 [class.current]="i === currentMoveIndex - 1"
                 (click)="goToMove(i + 1)">
              <span class="move-number">{{ move.moveNumber }}.</span>
              <span class="move-piece">{{ getPieceSymbol(move.piece) }}</span>
              <span class="move-notation">{{ move.from }} → {{ move.to }}</span>
            </div>
          </div>

          <div class="game-result" *ngIf="game?.winner">
            <span>🏆 Gagnant : <strong>{{ game!.winner }}</strong></span>
          </div>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .replay-container {
      min-height: 100vh;
      background: linear-gradient(135deg, #0f0c29, #302b63, #24243e);
      color: #fff;
    }
    .replay-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 24px;
      background: rgba(0, 0, 0, 0.3);
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }
    .replay-header h1 { font-size: 18px; margin: 0; }
    .game-players-info {
      font-size: 13px;
      color: rgba(255, 255, 255, 0.6);
    }
    .btn-back {
      padding: 8px 16px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: rgba(255, 255, 255, 0.7);
      border-radius: 8px;
      cursor: pointer;
      font-size: 13px;
    }
    .replay-content {
      display: flex;
      gap: 24px;
      max-width: 900px;
      margin: 32px auto;
      padding: 0 24px;
      align-items: flex-start;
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
      width: 60px;
      height: 60px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .square.light { background: #f0d9b5; }
    .square.dark { background: #b58863; }
    .square.last-move { background: rgba(255, 255, 100, 0.4) !important; }
    .piece {
      font-size: 38px;
      text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.3);
    }
    .controls-panel {
      flex: 1;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 16px;
      padding: 20px;
    }
    .move-counter {
      text-align: center;
      font-size: 14px;
      color: rgba(255, 255, 255, 0.6);
      margin-bottom: 16px;
    }
    .replay-controls {
      display: flex;
      justify-content: center;
      gap: 8px;
      margin-bottom: 20px;
    }
    .replay-controls button {
      width: 44px;
      height: 44px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #fff;
      border-radius: 10px;
      cursor: pointer;
      font-size: 16px;
      transition: all 0.3s;
    }
    .replay-controls button:hover:not(:disabled) {
      background: rgba(124, 92, 191, 0.3);
    }
    .replay-controls button:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }
    .btn-play {
      background: linear-gradient(135deg, #7c5cbf, #5a3e9e) !important;
      border: none !important;
    }
    .moves-list {
      max-height: 300px;
      overflow-y: auto;
    }
    .move-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 10px;
      font-size: 13px;
      border-radius: 6px;
      cursor: pointer;
      color: rgba(255, 255, 255, 0.4);
      transition: all 0.2s;
    }
    .move-row.active { color: rgba(255, 255, 255, 0.8); }
    .move-row.current {
      background: rgba(124, 92, 191, 0.2);
      color: #fff;
    }
    .move-row:hover { background: rgba(255, 255, 255, 0.04); }
    .move-number { width: 24px; }
    .move-piece { font-size: 16px; }
    .game-result {
      margin-top: 16px;
      padding: 12px;
      background: rgba(255, 215, 0, 0.08);
      border-radius: 10px;
      text-align: center;
      font-size: 14px;
      color: #ffd700;
    }
  `]
})
export class ReplayComponent implements OnInit {
  game: GameResponse | null = null;
  allMoves: MoveResponse[] = [];
  board: string[][] = [];
  displayBoard: any[][] = [];
  currentMoveIndex = 0;
  autoPlaying = false;
  private autoPlayInterval: any;
  private gameEngine = new Chess();

  constructor(
    private gameService: GameService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {
    const gameId = Number(this.route.snapshot.paramMap.get('id'));
    this.gameService.getGame(gameId).subscribe({
      next: (game: GameResponse) => {
        this.game = game;
        this.allMoves = game.moves;
        this.goToStart();
      },
      error: () => this.goBack()
    });
  }

  goToStart(): void {
    this.currentMoveIndex = 0;
    this.gameEngine.reset();
    this.syncBoardFromEngine();
  }

  goToEnd(): void {
    this.goToMove(this.allMoves.length);
  }

  goToMove(index: number): void {
    this.gameEngine.reset();
    for (let i = 0; i < index; i++) {
      const m = this.allMoves[i];
      this.gameEngine.move({ from: m.from, to: m.to, promotion: m.promotion || 'q' });
    }
    this.currentMoveIndex = index;
    this.syncBoardFromEngine();
  }

  nextMove(): void {
    if (this.currentMoveIndex < this.allMoves.length) {
      this.goToMove(this.currentMoveIndex + 1);
    }
  }

  prevMove(): void {
    if (this.currentMoveIndex > 0) {
      this.goToMove(this.currentMoveIndex - 1);
    }
  }

  toggleAutoPlay(): void {
    if (this.autoPlaying) {
      clearInterval(this.autoPlayInterval);
      this.autoPlaying = false;
    } else {
      this.autoPlaying = true;
      this.autoPlayInterval = setInterval(() => {
        if (this.currentMoveIndex >= this.allMoves.length) {
          this.toggleAutoPlay();
          return;
        }
        this.nextMove();
      }, 1000);
    }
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

  updateDisplayBoard(): void {
    this.displayBoard = [];
    for (let r = 0; r < 8; r++) {
      const row: any[] = [];
      for (let c = 0; c < 8; c++) {
        const lastMove = this.currentMoveIndex > 0 ? this.allMoves[this.currentMoveIndex - 1] : null;
        const notation = String.fromCharCode(97 + c) + (8 - r);
        row.push({
          piece: this.board[r][c] || null,
          color: (r + c) % 2 === 0 ? 'light' : 'dark',
          lastMove: lastMove ? (notation === lastMove.from || notation === lastMove.to) : false
        });
      }
      this.displayBoard.push(row);
    }
  }

  getPieceSymbol(piece: string): string {
    return PIECE_SYMBOLS[piece] || '';
  }

  goBack(): void {
    this.router.navigate(['/lobby']);
  }
}
