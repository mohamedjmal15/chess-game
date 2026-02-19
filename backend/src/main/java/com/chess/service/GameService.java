package com.chess.service;

import com.chess.dto.GameResponse;
import com.chess.dto.MoveRequest;
import com.chess.dto.MoveResponse;
import com.chess.model.Game;
import com.chess.model.Move;
import com.chess.model.User;
import com.chess.repository.GameRepository;
import com.chess.repository.MoveRepository;
import com.chess.repository.UserRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class GameService {

    private final GameRepository gameRepository;
    private final MoveRepository moveRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public GameService(GameRepository gameRepository, MoveRepository moveRepository,
                       UserRepository userRepository, SimpMessagingTemplate messagingTemplate) {
        this.gameRepository = gameRepository;
        this.moveRepository = moveRepository;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public Game createGame(String whiteUsername, String blackUsername) {
        User white = userRepository.findByUsername(whiteUsername)
                .orElseThrow(() -> new RuntimeException("White player not found"));
        User black = userRepository.findByUsername(blackUsername)
                .orElseThrow(() -> new RuntimeException("Black player not found"));

        Game game = Game.builder()
                .whitePlayer(white)
                .blackPlayer(black)
                .status(Game.GameStatus.ACTIVE)
                .currentTurn("WHITE")
                .build();

        return gameRepository.save(game);
    }

    @Transactional
    public MoveResponse makeMove(MoveRequest request, String username) {
        Game game = gameRepository.findById(request.getGameId())
                .orElseThrow(() -> new RuntimeException("Game not found"));

        if (game.getStatus() != Game.GameStatus.ACTIVE) {
            throw new RuntimeException("Game is not active");
        }

        User player = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("Player not found"));

        // Validate turn
        boolean isWhite = game.getWhitePlayer().getId().equals(player.getId());
        boolean isBlack = game.getBlackPlayer().getId().equals(player.getId());

        if (!isWhite && !isBlack) {
            throw new RuntimeException("You are not a player in this game");
        }

        if ((isWhite && !"WHITE".equals(game.getCurrentTurn())) ||
            (isBlack && !"BLACK".equals(game.getCurrentTurn()))) {
            throw new RuntimeException("It's not your turn");
        }

        int moveNumber = moveRepository.countByGame(game) + 1;

        Move move = Move.builder()
                .game(game)
                .player(player)
                .moveFrom(request.getFrom())
                .moveTo(request.getTo())
                .piece(request.getPiece())
                .capturedPiece(request.getCapturedPiece())
                .promotion(request.getPromotion())
                .moveNumber(moveNumber)
                .build();

        move = moveRepository.save(move);

        // Switch turn
        game.setCurrentTurn("WHITE".equals(game.getCurrentTurn()) ? "BLACK" : "WHITE");
        gameRepository.save(game);

        MoveResponse response = MoveResponse.builder()
                .id(move.getId())
                .gameId(game.getId())
                .playerUsername(username)
                .from(move.getMoveFrom())
                .to(move.getMoveTo())
                .piece(move.getPiece())
                .capturedPiece(move.getCapturedPiece())
                .promotion(move.getPromotion())
                .moveNumber(move.getMoveNumber())
                .timestamp(move.getCreatedAt() != null ? move.getCreatedAt().toString() : "")
                .build();

        // Broadcast to game topic
        messagingTemplate.convertAndSend("/topic/game/" + game.getId(), response);

        return response;
    }

    public GameResponse getGame(Long gameId) {
        Game game = gameRepository.findById(gameId)
                .orElseThrow(() -> new RuntimeException("Game not found"));

        List<MoveResponse> moves = moveRepository.findByGameOrderByMoveNumberAsc(game).stream()
                .map(m -> MoveResponse.builder()
                        .id(m.getId())
                        .gameId(game.getId())
                        .playerUsername(m.getPlayer().getUsername())
                        .from(m.getMoveFrom())
                        .to(m.getMoveTo())
                        .piece(m.getPiece())
                        .capturedPiece(m.getCapturedPiece())
                        .promotion(m.getPromotion())
                        .moveNumber(m.getMoveNumber())
                        .timestamp(m.getCreatedAt() != null ? m.getCreatedAt().toString() : "")
                        .build())
                .collect(Collectors.toList());

        return GameResponse.builder()
                .id(game.getId())
                .whitePlayer(game.getWhitePlayer().getUsername())
                .blackPlayer(game.getBlackPlayer().getUsername())
                .status(game.getStatus().name())
                .currentTurn(game.getCurrentTurn())
                .winner(game.getWinner() != null ? game.getWinner().getUsername() : null)
                .createdAt(game.getCreatedAt() != null ? game.getCreatedAt().toString() : "")
                .moves(moves)
                .build();
    }

    public GameResponse getActiveGameForUser(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        return gameRepository.findActiveGameByUser(user)
                .map(game -> getGame(game.getId()))
                .orElse(null);
    }

    @Transactional
    public void resignGame(Long gameId, String username) {
        Game game = gameRepository.findById(gameId)
                .orElseThrow(() -> new RuntimeException("Game not found"));

        User player = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("Player not found"));

        boolean isWhite = game.getWhitePlayer().getId().equals(player.getId());

        game.setStatus(Game.GameStatus.FINISHED);
        game.setWinner(isWhite ? game.getBlackPlayer() : game.getWhitePlayer());
        gameRepository.save(game);

        GameResponse response = getGame(gameId);
        messagingTemplate.convertAndSend("/topic/game/" + gameId + "/status", response);
    }

    public List<GameResponse> getFinishedGames(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        return gameRepository.findFinishedGamesByUser(user).stream()
                .map(game -> getGame(game.getId()))
                .collect(Collectors.toList());
    }
}
