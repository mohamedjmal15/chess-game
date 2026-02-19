package com.chess.dto;

import lombok.*;
import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class GameResponse {
    private Long id;
    private String whitePlayer;
    private String blackPlayer;
    private String status;
    private String currentTurn;
    private String winner;
    private String createdAt;
    private List<MoveResponse> moves;
}
