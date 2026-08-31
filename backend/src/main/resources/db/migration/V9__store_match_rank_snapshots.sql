ALTER TABLE room_participants
    ADD COLUMN previous_global_rank INT,
    ADD COLUMN new_global_rank INT;

ALTER TABLE room_participants
    ADD CONSTRAINT chk_room_participants_previous_global_rank
        CHECK (previous_global_rank IS NULL OR previous_global_rank > 0),
    ADD CONSTRAINT chk_room_participants_new_global_rank
        CHECK (new_global_rank IS NULL OR new_global_rank > 0);
