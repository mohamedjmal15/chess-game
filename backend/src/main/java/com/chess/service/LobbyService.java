package com.chess.service;

import com.chess.dto.PlayerResponse;
import com.chess.model.User;
import com.chess.repository.UserRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class LobbyService {

    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public LobbyService(UserRepository userRepository, SimpMessagingTemplate messagingTemplate) {
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }

    public void userConnected(String username) {
        userRepository.findByUsername(username).ifPresent(user -> {
            user.setOnline(true);
            userRepository.save(user);
            broadcastPlayerList();
        });
    }

    public void userDisconnected(String username) {
        userRepository.findByUsername(username).ifPresent(user -> {
            user.setOnline(false);
            userRepository.save(user);
            broadcastPlayerList();
        });
    }

    public List<PlayerResponse> getOnlinePlayers() {
        return userRepository.findByOnlineTrue().stream()
                .map(user -> PlayerResponse.builder()
                        .id(user.getId())
                        .username(user.getUsername())
                        .online(true)
                        .build())
                .collect(Collectors.toList());
    }

    public void broadcastPlayerList() {
        List<PlayerResponse> onlinePlayers = getOnlinePlayers();
        messagingTemplate.convertAndSend("/topic/lobby", onlinePlayers);
    }
}
