package com.chess.dto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class MoveRequest {
    private Long gameId;
    private String from;
    private String to;
    private String piece;
    private String capturedPiece;
    private String promotion;
}
