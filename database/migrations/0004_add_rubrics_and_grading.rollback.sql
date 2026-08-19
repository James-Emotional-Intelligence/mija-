ALTER TABLE assignments DROP FOREIGN KEY assignments_ibfk_5; -- note: in mysql we drop foreign key first, we can also use ALTER TABLE assignments DROP COLUMN rubric_id;
ALTER TABLE assignments DROP COLUMN rubric_id;

DROP TABLE IF EXISTS grading_reviews;
DROP TABLE IF EXISTS grade_history;
DROP TABLE IF EXISTS grades;
DROP TABLE IF EXISTS rubric_criteria;
DROP TABLE IF EXISTS rubrics;
