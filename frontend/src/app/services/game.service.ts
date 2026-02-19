import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';

export interface MoveResponse {
    id: number;
    gameId: number;
    playerUsername: string;
    from: string;
    to: string;
    piece: string;
    capturedPiece: string;
    promotion?: string;
    moveNumber: number;
    timestamp: string;
}

export interface GameResponse {
    id: number;
    whitePlayer: string;
    blackPlayer: string;
    status: string;
    currentTurn: string;
    winner: string | null;
    createdAt: string;
    moves: MoveResponse[];
}

export interface PlayerResponse {
    id: number;
    username: string;
    online: boolean;
}

@Injectable({
    providedIn: 'root'
})
export class GameService {
    private apiUrl = 'http://localhost:8080/api';

    constructor(private http: HttpClient, private authService: AuthService) { }

    private getHeaders(): HttpHeaders {
        return new HttpHeaders({
            'Authorization': `Bearer ${this.authService.token}`
        });
    }

    getOnlinePlayers(): Observable<PlayerResponse[]> {
        return this.http.get<PlayerResponse[]>(`${this.apiUrl}/players/online`, { headers: this.getHeaders() });
    }

    getGame(gameId: number): Observable<GameResponse> {
        return this.http.get<GameResponse>(`${this.apiUrl}/games/${gameId}`, { headers: this.getHeaders() });
    }

    getActiveGame(): Observable<GameResponse> {
        return this.http.get<GameResponse>(`${this.apiUrl}/games/active`, { headers: this.getHeaders() });
    }

    getFinishedGames(): Observable<GameResponse[]> {
        return this.http.get<GameResponse[]>(`${this.apiUrl}/games/finished`, { headers: this.getHeaders() });
    }

    resignGame(gameId: number): Observable<void> {
        return this.http.post<void>(`${this.apiUrl}/games/${gameId}/resign`, {}, { headers: this.getHeaders() });
    }
}
