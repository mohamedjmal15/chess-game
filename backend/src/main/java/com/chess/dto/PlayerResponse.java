package com.chess.dto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PlayerResponse {
    private Long id;
    private String username;
    private boolean online;
}
