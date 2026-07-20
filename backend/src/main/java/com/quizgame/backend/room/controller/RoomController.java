package com.quizgame.backend.room.controller;

import com.quizgame.backend.common.dto.ApiResponse;
import com.quizgame.backend.room.dto.CreateRoomRequest;
import com.quizgame.backend.room.dto.RoomDto;
import com.quizgame.backend.room.service.RoomService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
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
@Tag(name = "Rooms", description = "Room CRUD and Lifecycle management")
public class RoomController {

    private final RoomService roomService;

    public RoomController(RoomService roomService) {
        this.roomService = roomService;
    }

    @Operation(summary = "Get public waiting rooms", description = "Returns a paginated list of public rooms with status WAITING.")
    @GetMapping
    public ResponseEntity<ApiResponse<Page<RoomDto>>> getPublicRooms(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Page<RoomDto> rooms = roomService.getPublicWaitingRooms(PageRequest.of(page, size));
        return ResponseEntity.ok(ApiResponse.success(rooms));
    }

    @Operation(summary = "Create standard room", description = "Creates a new standard room in WAITING state.")
    @ApiResponses({
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Room created successfully"),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "Invalid request details"),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "409", description = "User is already in an active room", content = @Content(schema = @Schema(implementation = ApiResponse.class)))
    })
    @PostMapping("/standard")
    public ResponseEntity<ApiResponse<RoomDto>> createStandardRoom(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody CreateRoomRequest request) {
        UUID userId = UUID.fromString(userDetails.getUsername());
        RoomDto room = roomService.createStandardRoom(userId, request);
        return ResponseEntity.ok(ApiResponse.success(room));
    }

    @Operation(summary = "Create document room", description = "Creates a new document room using an uploaded PDF.")
    @ApiResponses({
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Document room created successfully"),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "Invalid file or parameters")
    })
    @PostMapping(value = "/document", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<RoomDto>> createDocumentRoom(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestPart("file") MultipartFile file,
            @RequestPart("config") @Valid CreateRoomRequest request) {
        UUID userId = UUID.fromString(userDetails.getUsername());
        RoomDto room = roomService.createDocumentRoom(userId, request, file);
        return ResponseEntity.ok(ApiResponse.success(room));
    }

    @Operation(summary = "Get room details", description = "Returns details and participant list of a room by its code.")
    @GetMapping("/{code}")
    public ResponseEntity<ApiResponse<RoomDto>> getRoomDetails(
            @PathVariable String code) {
        RoomDto room = roomService.getRoomDetails(code);
        return ResponseEntity.ok(ApiResponse.success(room));
    }

    @Operation(summary = "Join a room", description = "Adds the authenticated user as a participant to a room by its code.")
    @PostMapping("/{code}/join")
    public ResponseEntity<ApiResponse<RoomDto>> joinRoom(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String code) {
        UUID userId = UUID.fromString(userDetails.getUsername());
        RoomDto room = roomService.joinRoom(code, userId);
        return ResponseEntity.ok(ApiResponse.success(room));
    }

    @Operation(summary = "Leave a room", description = "Removes the user from the room. If the host leaves, the room is disbanded.")
    @PostMapping("/{code}/leave")
    public ResponseEntity<ApiResponse<Void>> leaveRoom(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String code) {
        UUID userId = UUID.fromString(userDetails.getUsername());
        roomService.leaveRoom(code, userId);
        return ResponseEntity.ok(ApiResponse.success(null));
    }

    @Operation(summary = "Toggle ready status", description = "Toggles the participant's ready status in a WAITING room.")
    @PostMapping("/{code}/ready")
    public ResponseEntity<ApiResponse<RoomDto>> toggleReady(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String code) {
        UUID userId = UUID.fromString(userDetails.getUsername());
        RoomDto room = roomService.toggleReady(code, userId);
        return ResponseEntity.ok(ApiResponse.success(room));
    }

    @Operation(summary = "Start game in room", description = "Transitions room status to IN_PROGRESS. Requires host authorization and all players ready.")
    @PostMapping("/{code}/start")
    public ResponseEntity<ApiResponse<RoomDto>> startRoom(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String code) {
        UUID userId = UUID.fromString(userDetails.getUsername());
        RoomDto room = roomService.startRoom(code, userId);
        return ResponseEntity.ok(ApiResponse.success(room));
    }

    @Operation(summary = "Disband room", description = "Disbands a room. Only permissible for the host.")
    @DeleteMapping("/{code}")
    public ResponseEntity<ApiResponse<Void>> disbandRoom(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String code) {
        UUID userId = UUID.fromString(userDetails.getUsername());
        roomService.disbandRoom(code, userId);
        return ResponseEntity.ok(ApiResponse.success(null));
    }
}
