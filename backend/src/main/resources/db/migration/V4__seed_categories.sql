INSERT INTO categories (name, slug, parent_id) VALUES
    ('Science',           'science',           NULL),
    ('History',           'history',           NULL),
    ('Geography',         'geography',         NULL),
    ('Technology',        'technology',        NULL),
    ('Sports',            'sports',            NULL),
    ('Entertainment',     'entertainment',     NULL),
    ('General Knowledge', 'general-knowledge', NULL);

INSERT INTO categories (name, slug, parent_id)
SELECT sub.name, sub.slug, c.id
FROM categories c
CROSS JOIN (VALUES
    ('Physics',   'physics'),
    ('Chemistry', 'chemistry'),
    ('Biology',   'biology'),
    ('Astronomy', 'astronomy')
) AS sub(name, slug)
WHERE c.slug = 'science';

INSERT INTO categories (name, slug, parent_id)
SELECT sub.name, sub.slug, c.id
FROM categories c
CROSS JOIN (VALUES
    ('Ancient History', 'ancient-history'),
    ('World War II',    'world-war-ii'),
    ('Modern History',  'modern-history'),
    ('African History', 'african-history')
) AS sub(name, slug)
WHERE c.slug = 'history';

INSERT INTO categories (name, slug, parent_id)
SELECT sub.name, sub.slug, c.id
FROM categories c
CROSS JOIN (VALUES
    ('World Capitals',     'world-capitals'),
    ('Countries & Flags',  'countries-flags'),
    ('Rivers & Mountains', 'rivers-mountains'),
    ('Maps',               'maps')
) AS sub(name, slug)
WHERE c.slug = 'geography';

INSERT INTO categories (name, slug, parent_id)
SELECT sub.name, sub.slug, c.id
FROM categories c
CROSS JOIN (VALUES
    ('Programming',             'programming'),
    ('Artificial Intelligence', 'artificial-intelligence'),
    ('Internet & Web',          'internet-web'),
    ('Gadgets',                 'gadgets')
) AS sub(name, slug)
WHERE c.slug = 'technology';

INSERT INTO categories (name, slug, parent_id)
SELECT sub.name, sub.slug, c.id
FROM categories c
CROSS JOIN (VALUES
    ('Football',   'football'),
    ('Basketball', 'basketball'),
    ('Olympics',   'olympics'),
    ('Tennis',     'tennis')
) AS sub(name, slug)
WHERE c.slug = 'sports';

INSERT INTO categories (name, slug, parent_id)
SELECT sub.name, sub.slug, c.id
FROM categories c
CROSS JOIN (VALUES
    ('Movies',      'movies'),
    ('Music',       'music'),
    ('Video Games', 'video-games'),
    ('Television',  'television')
) AS sub(name, slug)
WHERE c.slug = 'entertainment';

INSERT INTO categories (name, slug, parent_id)
SELECT sub.name, sub.slug, c.id
FROM categories c
CROSS JOIN (VALUES
    ('Trivia',        'trivia'),
    ('Logic Puzzles', 'logic-puzzles'),
    ('Famous People', 'famous-people'),
    ('Inventions',    'inventions')
) AS sub(name, slug)
WHERE c.slug = 'general-knowledge';
