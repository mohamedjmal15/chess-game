import { Routes } from '@angular/router';
import { LoginComponent } from './auth/login/login.component';
import { RegisterComponent } from './auth/register/register.component';
import { LobbyComponent } from './lobby/lobby.component';
import { GameComponent } from './game/game.component';
import { ReplayComponent } from './game/replay.component';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
    { path: '', redirectTo: '/login', pathMatch: 'full' },
    { path: 'login', component: LoginComponent },
    { path: 'register', component: RegisterComponent },
    { path: 'lobby', component: LobbyComponent, canActivate: [authGuard] },
    { path: 'game/:id', component: GameComponent, canActivate: [authGuard] },
    { path: 'replay/:id', component: ReplayComponent, canActivate: [authGuard] },
    { path: '**', redirectTo: '/login' }
];
