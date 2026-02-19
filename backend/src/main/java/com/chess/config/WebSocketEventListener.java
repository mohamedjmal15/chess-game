package com.chess.config;

import com.chess.service.LobbyService;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class WebSocketEventListener {

    private final LobbyService lobbyService;
    private final Map<String, String> sessionUsernameMap = new ConcurrentHashMap<>();

    public WebSocketEventListener(LobbyService lobbyService) {
        this.lobbyService = lobbyService;
    }

    @EventListener
    public void handleWebSocketConnectListener(SessionConnectEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        String username = null;

        // Get username from native headers (sent by client)
        if (headerAccessor.getNativeHeader("username") != null) {
            username = headerAccessor.getNativeHeader("username").get(0);
        }

        if (username != null) {
            sessionUsernameMap.put(headerAccessor.getSessionId(), username);
            lobbyService.userConnected(username);
        }
    }

    @EventListener
    public void handleWebSocketDisconnectListener(SessionDisconnectEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        String username = sessionUsernameMap.remove(headerAccessor.getSessionId());

        if (username != null) {
            lobbyService.userDisconnected(username);
        }
    }
}
