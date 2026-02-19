package com.chess.controller;

import com.chess.dto.GameResponse;
import com.chess.dto.MoveRequest;
import com.chess.dto.MoveResponse;
import com.chess.service.GameService;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@Controller
@RestController
@RequestMapping("/api/games")
public class GameController {

    private final GameService gameService;

    public GameController(GameService gameService) {
        this.gameService = gameService;
    }

    // REST endpoints

    @GetMapping("/{gameId}")
    public ResponseEntity<GameResponse> getGame(@PathVariable Long gameId) {
        return ResponseEntity.ok(gameService.getGame(gameId));
    }

    @GetMapping("/active")
    public ResponseEntity<GameResponse> getActiveGame(Authentication authentication) {
        GameResponse game = gameService.getActiveGameForUser(authentication.getName());
        if (game != null) {
            return ResponseEntity.ok(game);
        }
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/finished")
    public ResponseEntity<List<GameResponse>> getFinishedGames(Authentication authentication) {
        return ResponseEntity.ok(gameService.getFinishedGames(authentication.getName()));
    }

    @PostMapping("/{gameId}/resign")
    public ResponseEntity<Void> resignGame(@PathVariable Long gameId, Authentication authentication) {
        gameService.resignGame(gameId, authentication.getName());
        return ResponseEntity.ok().build();
    }

    // WebSocket endpoint for moves
    @MessageMapping("/game/move")
    public void makeMove(@Payload MoveRequest request, Principal principal) {
        if (principal != null) {
            gameService.makeMove(request, principal.getName());
        }
    }
}
