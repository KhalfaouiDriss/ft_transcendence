package com.quizgame.backend.websocket.dto;

public enum GameEventType {
    PLAYER_JOINED,
    PLAYER_LEFT,
    PLAYER_READY,
    GAME_STARTED,
    QUESTION_START,
    SCOREBOARD_UPDATE,
    GAME_FINISHED,
    ROOM_DISBANDED,
    ERROR
}
