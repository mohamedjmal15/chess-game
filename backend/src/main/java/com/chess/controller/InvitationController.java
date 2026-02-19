package com.chess.controller;

import com.chess.dto.InvitationRequest;
import com.chess.dto.InvitationResponse;
import com.chess.model.Game;
import com.chess.service.GameService;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Controller
public class InvitationController {

    private final SimpMessagingTemplate messagingTemplate;
    private final GameService gameService;

    public InvitationController(SimpMessagingTemplate messagingTemplate, GameService gameService) {
        this.messagingTemplate = messagingTemplate;
        this.gameService = gameService;
    }

    @MessageMapping("/invite")
    public void sendInvitation(@Payload InvitationRequest request, Principal principal) {
        if (principal == null) return;
        String fromUsername = principal.getName();

        InvitationResponse response = InvitationResponse.builder()
                .fromUsername(fromUsername)
                .toUsername(request.getToUsername())
                .status("PENDING")
                .build();

        // Send to the specific user's invitation queue
        messagingTemplate.convertAndSendToUser(
                request.getToUsername(),
                "/queue/invitations",
                response
        );
    }

    @MessageMapping("/invite/respond")
    public void respondToInvitation(@Payload InvitationResponse invitation) {
        if ("ACCEPTED".equals(invitation.getStatus())) {
            // Create the game - inviter plays white, invitee plays black
            Game game = gameService.createGame(invitation.getFromUsername(), invitation.getToUsername());

            InvitationResponse acceptedResponse = InvitationResponse.builder()
                    .fromUsername(invitation.getFromUsername())
                    .toUsername(invitation.getToUsername())
                    .status("ACCEPTED")
                    .gameId(game.getId())
                    .build();

            // Notify both players
            messagingTemplate.convertAndSendToUser(
                    invitation.getFromUsername(),
                    "/queue/game-start",
                    acceptedResponse
            );
            messagingTemplate.convertAndSendToUser(
                    invitation.getToUsername(),
                    "/queue/game-start",
                    acceptedResponse
            );
        } else {
            InvitationResponse refusedResponse = InvitationResponse.builder()
                    .fromUsername(invitation.getFromUsername())
                    .toUsername(invitation.getToUsername())
                    .status("REFUSED")
                    .build();

            messagingTemplate.convertAndSendToUser(
                    invitation.getFromUsername(),
                    "/queue/invitations",
                    refusedResponse
            );
        }
    }
}
