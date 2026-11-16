package com.aitquiz.backend.room.repository;

import com.aitquiz.backend.room.entity.Room;
import com.aitquiz.backend.room.entity.RoomStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RoomRepository extends JpaRepository<Room, UUID> {
	Optional<Room> findByCodeIgnoreCase(String code);

	boolean existsByCodeIgnoreCase(String code);

	Page<Room> findByIsPublicTrueAndStatus(RoomStatus status, Pageable pageable);

	List<Room> findAllByParticipants_User_IdAndStatusIn(UUID userId, Collection<RoomStatus> statuses);

	default Optional<Room> findActiveRoomByUserId(UUID userId, Collection<RoomStatus> statuses) {
		return findAllByParticipants_User_IdAndStatusIn(userId, statuses).stream().findFirst();
	}

	default List<Room> findAllActiveRoomsByUserId(UUID userId, Collection<RoomStatus> statuses) {
		return findAllByParticipants_User_IdAndStatusIn(userId, statuses);
	}
}
