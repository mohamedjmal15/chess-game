# ♔ Chess Arena — Jeu d'Échecs Multijoueur

Prototype fonctionnel d'un jeu d'échecs multijoueurs en temps réel.

## Stack Technique

| Couche | Technologie |
|--------|------------|
| **Frontend** | Angular 17 (Standalone Components, SCSS) |
| **Backend** | Spring Boot 3.2 (Java 17) |
| **Temps réel** | WebSockets (STOMP + SockJS) |
| **Base de données** | MySQL |
| **Authentification** | JWT (JSON Web Tokens) |

## Fonctionnalités

### ✅ Niveau 1 — Base
- Authentification (création de compte + connexion) avec JWT
- Affichage de la liste des joueurs connectés en temps réel
- Invitation d'un joueur en ligne via WebSocket
- Notification de l'invitation avec acceptation/refus

### ✅ Niveau 2 — Fonctionnel
- Création de la partie si l'invitation est acceptée
- Affichage d'un plateau d'échecs 8×8 interactif
- Synchronisation des coups en temps réel via WebSockets
- Persistance : sauvegarde de chaque coup en base de données
- Reprise de partie en cas de reconnexion

### ✅ Niveau 3 — Bonus
- Relecture d'une partie (rejouer les coups séquentiellement avec contrôles play/pause)
- Validation des mouvements (mouvements légaux par pièce, contrôle des tours)
- Panneau latéral listant les coups joués en temps réel

---

## Prérequis

- **Java 17+** (JDK)
- **Maven 3.8+**
- **Node.js 18+** et **npm**
- **MySQL 8+**
- **Angular CLI** (installé globalement : `npm i -g @angular/cli`)

## Installation & Lancement

### 1. Base de données MySQL

Créer la base de données (elle sera créée automatiquement au démarrage si l'option est activée) :

```sql
CREATE DATABASE IF NOT EXISTS chess_game;
```

> **Note :** Vérifiez les identifiants MySQL dans `backend/src/main/resources/application.properties` :
> ```properties
> spring.datasource.username=root
> spring.datasource.password=root
> ```

### 2. Backend (Spring Boot)

```bash
cd backend
mvn clean install
mvn spring-boot:run
```

Le serveur démarre sur **http://localhost:8080**.

### 3. Frontend (Angular)

```bash
cd frontend
npm install
ng serve
```

L'application est accessible sur **http://localhost:4200**.

---

## Utilisation

1. Ouvrez **http://localhost:4200** dans **deux fenêtres** de navigateur
2. **Créez un compte** sur chaque fenêtre avec des noms d'utilisateur différents
3. Dans le **lobby**, vous verrez les joueurs en ligne
4. Cliquez sur **« Défier »** pour inviter un joueur
5. L'autre joueur reçoit une **notification** et peut accepter ou refuser
6. Si accepté, la **partie commence** automatiquement
7. Cliquez sur une pièce puis sur une case valide pour jouer
8. Les coups sont **synchronisés en temps réel** entre les deux joueurs
9. En cas de **rafraîchissement**, la partie reprend automatiquement

## Architecture du projet

```
echecs/
├── backend/                     # Spring Boot
│   ├── pom.xml
│   └── src/main/java/com/chess/
│       ├── config/              # Security, JWT, WebSocket config
│       ├── controller/          # REST + WebSocket controllers
│       ├── dto/                 # Data Transfer Objects
│       ├── model/               # JPA Entities (User, Game, Move)
│       ├── repository/          # Spring Data JPA repositories
│       └── service/             # Business logic
├── frontend/                    # Angular 17
│   └── src/app/
│       ├── auth/                # Login & Register components
│       ├── game/                # Game board & Replay components
│       ├── lobby/               # Lobby component
│       ├── guards/              # Auth guard
│       └── services/            # Auth, WebSocket, Game services
└── README.md
```
