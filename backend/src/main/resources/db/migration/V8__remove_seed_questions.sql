DELETE FROM answers WHERE question_id IN (SELECT id FROM questions WHERE source = 'PREDEFINED');
DELETE FROM questions WHERE source = 'PREDEFINED';
