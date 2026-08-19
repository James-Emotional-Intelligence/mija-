-- MIJA EduCare AI Database Migration Rollback: 0001_initial_schema

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS migrations_log;
DROP TABLE IF EXISTS zalo_connections;
DROP TABLE IF EXISTS ai_outputs;
DROP TABLE IF EXISTS ai_jobs;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS messages;
DROP TABLE IF EXISTS thread_members;
DROP TABLE IF EXISTS message_threads;
DROP TABLE IF EXISTS announcement_recipients;
DROP TABLE IF EXISTS announcements;
DROP TABLE IF EXISTS daily_tasks;
DROP TABLE IF EXISTS exam_answers;
DROP TABLE IF EXISTS exam_attempts;
DROP TABLE IF EXISTS exam_questions;
DROP TABLE IF EXISTS exams;
DROP TABLE IF EXISTS question_options;
DROP TABLE IF EXISTS questions;
DROP TABLE IF EXISTS question_banks;
DROP TABLE IF EXISTS assignment_submissions;
DROP TABLE IF EXISTS assignments;
DROP TABLE IF EXISTS materials;
DROP TABLE IF EXISTS files;
DROP TABLE IF EXISTS behavior_records;
DROP TABLE IF EXISTS behavior_categories;
DROP TABLE IF EXISTS attendance_records;
DROP TABLE IF EXISTS attendance_sessions;
DROP TABLE IF EXISTS student_classes;
DROP TABLE IF EXISTS class_subjects;
DROP TABLE IF EXISTS subjects;
DROP TABLE IF EXISTS classes;
DROP TABLE IF EXISTS student_parents;
DROP TABLE IF EXISTS parents;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS teachers;
DROP TABLE IF EXISTS user_roles;
DROP TABLE IF EXISTS school_memberships;
DROP TABLE IF EXISTS role_permissions;
DROP TABLE IF EXISTS permissions;
-- DROP TABLE IF EXISTS roles; -- Roles table might contain seeded data, let's drop it to be fully clean
DROP TABLE IF EXISTS roles;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS user_profiles;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS grade_levels;
DROP TABLE IF EXISTS school_years;
DROP TABLE IF EXISTS schools;
DROP TABLE IF EXISTS organizations;

SET FOREIGN_KEY_CHECKS = 1;
