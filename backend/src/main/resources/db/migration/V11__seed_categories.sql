INSERT INTO categories (name, slug, parent_id) VALUES
    ('Science', 'science', NULL),
    ('History', 'history', NULL),
    ('Geography', 'geography', NULL),
    ('Technology', 'technology', NULL),
    ('Sports', 'sports', NULL),
    ('Entertainment', 'entertainment', NULL),
    ('General Knowledge', 'general-knowledge', NULL)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO categories (name, slug, parent_id)
SELECT sub.name, sub.slug, parent.id
FROM (VALUES
    ('Physics', 'physics', 'science'),
    ('Chemistry', 'chemistry', 'science'),
    ('Biology', 'biology', 'science'),
    ('Astronomy', 'astronomy', 'science'),
    ('Ancient History', 'ancient-history', 'history'),
    ('World War II', 'world-war-ii', 'history'),
    ('Modern History', 'modern-history', 'history'),
    ('African History', 'african-history', 'history'),
    ('World Capitals', 'world-capitals', 'geography'),
    ('Countries & Flags', 'countries-flags', 'geography'),
    ('Rivers & Mountains', 'rivers-mountains', 'geography'),
    ('Maps', 'maps', 'geography'),
    ('Programming', 'programming', 'technology'),
    ('Artificial Intelligence', 'artificial-intelligence', 'technology'),
    ('Internet & Web', 'internet-web', 'technology'),
    ('Gadgets', 'gadgets', 'technology'),
    ('Football', 'football', 'sports'),
    ('Basketball', 'basketball', 'sports'),
    ('Olympics', 'olympics', 'sports'),
    ('Tennis', 'tennis', 'sports'),
    ('Movies', 'movies', 'entertainment'),
    ('Music', 'music', 'entertainment'),
    ('Video Games', 'video-games', 'entertainment'),
    ('Television', 'television', 'entertainment'),
    ('Trivia', 'trivia', 'general-knowledge'),
    ('Logic Puzzles', 'logic-puzzles', 'general-knowledge'),
    ('Famous People', 'famous-people', 'general-knowledge'),
    ('Inventions', 'inventions', 'general-knowledge')
) AS sub(name, slug, parent_slug)
JOIN categories parent ON parent.slug = sub.parent_slug
ON CONFLICT (slug) DO NOTHING;

