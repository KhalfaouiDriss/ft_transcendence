package com.quizgame.backend.room.repository;

import com.quizgame.backend.room.entity.RoomParticipant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface RoomParticipantRepository extends JpaRepository<RoomParticipant, UUID> {
	Optional<RoomParticipant> findByRoomIdAndUserId(UUID roomId, UUID userId);

	void deleteByRoomIdAndUserId(UUID roomId, UUID userId);
}
