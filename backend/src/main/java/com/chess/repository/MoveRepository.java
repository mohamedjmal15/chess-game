package com.chess.repository;

import com.chess.model.Game;
import com.chess.model.Move;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MoveRepository extends JpaRepository<Move, Long> {
    List<Move> findByGameOrderByMoveNumberAsc(Game game);
    int countByGame(Game game);
}
