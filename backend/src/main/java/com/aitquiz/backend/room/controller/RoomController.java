package com.aitquiz.backend.room.controller;

import com.aitquiz.backend.common.dto.ApiResponse;
import com.aitquiz.backend.room.dto.CreateRoomRequest;
import com.aitquiz.backend.room.dto.RoomDto;
import com.aitquiz.backend.room.service.RoomService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/rooms")
public class RoomController {

    private final RoomService roomService;

    public RoomController(RoomService roomService) {
        this.roomService = roomService;
    }

	@GetMapping
    public ResponseEntity<ApiResponse<Page<RoomDto>>> getPublicRooms(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Page<RoomDto> rooms = roomService.getPublicWaitingRooms(PageRequest.of(page, size));
        return ResponseEntity.ok(ApiResponse.success(rooms));
    }

	@PostMapping
    public ResponseEntity<ApiResponse<RoomDto>> createRoom(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody CreateRoomRequest request) {
        UUID userId = UUID.fromString(userDetails.getUsername());
        RoomDto room = roomService.createRoom(userId, request);
        return ResponseEntity.ok(ApiResponse.success(room));
    }

	@GetMapping("/{code}")
    public ResponseEntity<ApiResponse<RoomDto>> getRoomDetails(
            @PathVariable String code) {
        RoomDto room = roomService.getRoomDetails(code);
        return ResponseEntity.ok(ApiResponse.success(room));
    }

	@GetMapping("/{code}/exists")
    public ResponseEntity<ApiResponse<Boolean>> roomExists(@PathVariable String code) {
        return ResponseEntity.ok(ApiResponse.success(roomService.roomExists(code)));
    }

	@PostMapping("/{code}/join")
    public ResponseEntity<ApiResponse<RoomDto>> joinRoom(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String code) {
        UUID userId = UUID.fromString(userDetails.getUsername());
        RoomDto room = roomService.joinRoom(code, userId);
        return ResponseEntity.ok(ApiResponse.success(room));
    }

	@PostMapping("/{code}/leave")
    public ResponseEntity<ApiResponse<Void>> leaveRoom(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String code) {
        UUID userId = UUID.fromString(userDetails.getUsername());
        roomService.leaveRoom(code, userId);
        return ResponseEntity.ok(ApiResponse.success(null));
    }

	@PostMapping("/{code}/ready")
    public ResponseEntity<ApiResponse<RoomDto>> toggleReady(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String code) {
        UUID userId = UUID.fromString(userDetails.getUsername());
        RoomDto room = roomService.toggleReady(code, userId);
        return ResponseEntity.ok(ApiResponse.success(room));
    }

	@PostMapping("/{code}/start")
    public ResponseEntity<ApiResponse<RoomDto>> startRoom(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String code) {
        UUID userId = UUID.fromString(userDetails.getUsername());
        RoomDto room = roomService.startRoom(code, userId);
        return ResponseEntity.ok(ApiResponse.success(room));
    }

	@DeleteMapping("/{code}")
    public ResponseEntity<ApiResponse<Void>> disbandRoom(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String code) {
        UUID userId = UUID.fromString(userDetails.getUsername());
        roomService.disbandRoom(code, userId);
        return ResponseEntity.ok(ApiResponse.success(null));
    }
	@GetMapping("/active")
    public ResponseEntity<ApiResponse<RoomDto>> getActiveRoom(
            @AuthenticationPrincipal UserDetails userDetails) {
        UUID userId = UUID.fromString(userDetails.getUsername());
        RoomDto room = roomService.getActiveRoom(userId);
        return ResponseEntity.ok(ApiResponse.success(room));
    }
}
