package com.chess.repository;

import com.chess.model.Game;
import com.chess.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface GameRepository extends JpaRepository<Game, Long> {

    @Query("SELECT g FROM Game g WHERE (g.whitePlayer = :user OR g.blackPlayer = :user) AND g.status = 'ACTIVE'")
    Optional<Game> findActiveGameByUser(@Param("user") User user);

    @Query("SELECT g FROM Game g WHERE (g.whitePlayer = :user OR g.blackPlayer = :user) ORDER BY g.createdAt DESC")
    List<Game> findAllByUser(@Param("user") User user);

    @Query("SELECT g FROM Game g WHERE g.status = 'FINISHED' AND (g.whitePlayer = :user OR g.blackPlayer = :user) ORDER BY g.createdAt DESC")
    List<Game> findFinishedGamesByUser(@Param("user") User user);
}
