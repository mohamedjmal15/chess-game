package com.chess.dto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class InvitationResponse {
    private String fromUsername;
    private String toUsername;
    private String status; // PENDING, ACCEPTED, REFUSED
    private Long gameId;   // set when accepted
}
