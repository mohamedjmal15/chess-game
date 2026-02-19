package com.chess.dto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class MoveResponse {
    private Long id;
    private Long gameId;
    private String playerUsername;
    private String from;
    private String to;
    private String piece;
    private String capturedPiece;
    private String promotion;
    private int moveNumber;
    private String timestamp;
}
