package com.chess.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "moves")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Move {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "game_id", nullable = false)
    private Game game;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "player_id", nullable = false)
    private User player;

    @Column(name = "move_from", nullable = false, length = 5)
    private String moveFrom;

    @Column(name = "move_to", nullable = false, length = 5)
    private String moveTo;

    @Column(length = 20)
    private String piece;

    @Column(name = "captured_piece", length = 20)
    private String capturedPiece;

    @Column(length = 5)
    private String promotion;

    @Column(name = "move_number", nullable = false)
    private int moveNumber;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
