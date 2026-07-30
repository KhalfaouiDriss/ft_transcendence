package com.quizgame.backend.room.repository;

import com.quizgame.backend.room.entity.Room;
import com.quizgame.backend.room.entity.RoomStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RoomRepository extends JpaRepository<Room, UUID> {
	Optional<Room> findByCode(String code);

	Page<Room> findByIsPublicTrueAndStatus(RoomStatus status, Pageable pageable);

	@Query("SELECT COUNT(rp) > 0 FROM RoomParticipant rp WHERE rp.user.id = :userId AND rp.room.status IN (:statuses)")
	boolean isUserInActiveRoom(@Param("userId") UUID userId, @Param("statuses") RoomStatus... statuses);

	@Query("SELECT r FROM Room r JOIN r.participants rp WHERE rp.user.id = :userId AND r.status IN (:statuses)")
	Optional<Room> findActiveRoomByUserId(@Param("userId") UUID userId, @Param("statuses") Collection<RoomStatus> statuses);

	@Query("SELECT r FROM Room r JOIN r.participants rp WHERE rp.user.id = :userId AND r.status IN (:statuses)")
	List<Room> findAllActiveRoomsByUserId(@Param("userId") UUID userId, @Param("statuses") Collection<RoomStatus> statuses);
}
