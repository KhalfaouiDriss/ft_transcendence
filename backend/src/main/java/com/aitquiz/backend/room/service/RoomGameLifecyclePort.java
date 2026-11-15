package com.aitquiz.backend.room.service;

import com.aitquiz.backend.room.entity.Room;

import java.util.UUID;

/**
 * Narrow outbound contract from room lifecycle use cases to the game module.
 */
public interface RoomGameLifecyclePort {

    void createGameForRoom(Room room);

    void handlePlayerLeft(String roomCode, UUID userId);

    void finishGameByRoomCode(String roomCode);
}
