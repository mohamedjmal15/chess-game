package com.chess.controller;

import com.chess.dto.PlayerResponse;
import com.chess.service.LobbyService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/players")
public class LobbyController {

    private final LobbyService lobbyService;

    public LobbyController(LobbyService lobbyService) {
        this.lobbyService = lobbyService;
    }

    @GetMapping("/online")
    public ResponseEntity<List<PlayerResponse>> getOnlinePlayers() {
        return ResponseEntity.ok(lobbyService.getOnlinePlayers());
    }
}
