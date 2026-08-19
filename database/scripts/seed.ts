import { getScriptDbConnection } from './db-client';
import { hashPassword } from '../../worker/src/security/password';

async function seed() {
  console.log('🌱 Seeding database...');
  const conn = await getScriptDbConnection();

  try {
    // 1. Clean data in correct order
    console.log('Cleaning existing seed data...');
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    const tables = [
      'organizations', 'schools', 'school_years', 'grade_levels', 'users', 'user_profiles',
      'sessions', 'user_roles', 'school_memberships', 'teachers', 'students', 'parents',
      'student_parents', 'classes', 'subjects', 'class_subjects', 'student_classes',
      'attendance_sessions', 'attendance_records', 'behavior_categories', 'behavior_records',
      'files', 'materials', 'assignments', 'assignment_submissions', 'question_banks',
      'questions', 'question_options', 'exams', 'exam_questions', 'exam_attempts',
      'exam_answers', 'daily_tasks', 'announcements', 'announcement_recipients',
      'message_threads', 'thread_members', 'messages', 'notifications', 'ai_jobs', 'zalo_connections'
    ];
    for (const table of tables) {
      await conn.query(`TRUNCATE TABLE \`${table}\``);
    }
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');

    console.log('Inserting seed data...');

    // 2. Organization & School
    const orgId = 'org-mija-1';
    await conn.query(
      'INSERT INTO organizations (id, name) VALUES (?, ?)',
      [orgId, 'MIJA EduCare Organization']
    );

    const schoolId = 'school-mija-1';
    await conn.query(
      'INSERT INTO schools (id, organization_id, name, code, address, phone, email) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [schoolId, orgId, 'MIJA High School', 'SCH-MIJA-1', '123 AI Boulevard, Hanoi, Vietnam', '024-1234-5678', 'contact@mija.edu.vn']
    );

    // 3. School Year
    const yearId = 'year-2024-2025';
    await conn.query(
      'INSERT INTO school_years (id, school_id, name, start_date, end_date, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      [yearId, schoolId, 'Niên khóa 2024-2025', '2024-09-05', '2025-05-31', true]
    );

    // 4. Grade Levels
    const grade10Id = 'grade-10';
    const grade11Id = 'grade-11';
    const grade12Id = 'grade-12';
    await conn.query(
      'INSERT INTO grade_levels (id, school_id, name, level_number) VALUES (?, ?, ?, ?), (?, ?, ?, ?), (?, ?, ?, ?)',
      [
        grade10Id, schoolId, 'Khối 10', 10,
        grade11Id, schoolId, 'Khối 11', 11,
        grade12Id, schoolId, 'Khối 12', 12
      ]
    );

    // 5. Hash password for all users
    const defaultPassword = 'Mija@123456';
    const passwordHash = await hashPassword(defaultPassword);
    console.log('Database password hashed successfully.');

    // 6. Users & Profiles
    const users = [
      { id: 'user-platform-admin', email: 'admin@mija.edu.vn', first: 'Quản trị', last: 'Hệ thống' },
      { id: 'user-school-admin', email: 'school_admin@mija.edu.vn', first: 'Hiệu trưởng', last: 'MIJA' },
      { id: 'user-teacher', email: 'teacher@mija.edu.vn', first: 'Nguyễn Văn', last: 'Giảng' },
      { id: 'user-student', email: 'student@mija.edu.vn', first: 'Nguyễn Hoàng', last: 'Học' },
      { id: 'user-parent', email: 'parent@mija.edu.vn', first: 'Nguyễn Hoàng', last: 'Phụ' }
    ];

    for (const u of users) {
      await conn.query(
        'INSERT INTO users (id, email, password_hash, status, email_verified) VALUES (?, ?, ?, ?, ?)',
        [u.id, u.email, passwordHash, 'active', true]
      );
      await conn.query(
        'INSERT INTO user_profiles (user_id, first_name, last_name, phone) VALUES (?, ?, ?, ?)',
        [u.id, u.first, u.last, '0987654321']
      );
      // Link to school memberships
      await conn.query(
        'INSERT INTO school_memberships (user_id, school_id, status) VALUES (?, ?, ?)',
        [u.id, schoolId, 'active']
      );
    }

    // 7. Roles Mapping
    await conn.query(
      `INSERT INTO user_roles (user_id, school_id, role_name) VALUES 
      ('user-platform-admin', ?, 'platform_admin'),
      ('user-school-admin', ?, 'school_admin'),
      ('user-teacher', ?, 'teacher'),
      ('user-teacher', ?, 'homeroom_teacher'),
      ('user-student', ?, 'student'),
      ('user-parent', ?, 'parent')`,
      [schoolId, schoolId, schoolId, schoolId, schoolId, schoolId]
    );

    // 8. Specific role details (teachers, students, parents)
    await conn.query(
      'INSERT INTO teachers (id, school_id, teacher_code) VALUES (?, ?, ?)',
      ['user-teacher', schoolId, 'GV1001']
    );

    await conn.query(
      'INSERT INTO students (id, school_id, student_code, parent_code, birth_date) VALUES (?, ?, ?, ?, ?)',
      ['user-student', schoolId, 'HS1001', 'PAR-HS1001', '2009-05-15']
    );

    await conn.query(
      'INSERT INTO parents (id, school_id) VALUES (?, ?)',
      ['user-parent', schoolId]
    );

    // Student-Parent relationship
    await conn.query(
      'INSERT INTO student_parents (student_id, parent_id, relationship_type) VALUES (?, ?, ?)',
      ['user-student', 'user-parent', 'father']
    );

    // 9. Classes
    const classId = 'class-10a1';
    await conn.query(
      'INSERT INTO classes (id, school_id, name, code, grade_level_id, school_year_id, homeroom_teacher_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [classId, schoolId, 'Lớp 10A1', 'CLASS-10A1', grade10Id, yearId, 'user-teacher']
    );

    // Student Classes mapping
    await conn.query(
      'INSERT INTO student_classes (student_id, class_id) VALUES (?, ?)',
      ['user-student', classId]
    );

    // 10. Subjects
    const subMath = 'subj-math';
    const subLit = 'subj-lit';
    const subEng = 'subj-eng';
    await conn.query(
      `INSERT INTO subjects (id, school_id, name, code, grade_level_id) VALUES 
      (?, ?, 'Toán học', 'MATH10', ?),
      (?, ?, 'Ngữ văn', 'LIT10', ?),
      (?, ?, 'Tiếng Anh', 'ENG10', ?)`,
      [subMath, schoolId, grade10Id, subLit, schoolId, grade10Id, subEng, schoolId, grade10Id]
    );

    // Class Subjects mapping (Assign teacher to these subjects in 10A1)
    await conn.query(
      `INSERT INTO class_subjects (class_id, subject_id, teacher_id) VALUES 
      (?, ?, 'user-teacher'),
      (?, ?, 'user-teacher')`,
      [classId, subMath, classId, subEng]
    );

    // 11. Behavior Categories
    const categoryPos = 'bc-positive-1';
    const categoryViol = 'bc-violation-1';
    await conn.query(
      `INSERT INTO behavior_categories (id, school_id, name, type, points) VALUES 
      (?, ?, 'Hăng hái phát biểu', 'positive', 5),
      (?, ?, 'Đi học muộn', 'violation', -2)`,
      [categoryPos, schoolId, categoryViol, schoolId]
    );

    // 12. Mock Attendance
    const sessId = 'sess-attend-1';
    await conn.query(
      'INSERT INTO attendance_sessions (id, class_id, subject_id, date, period) VALUES (?, ?, NULL, ?, 1)',
      [sessId, classId, '2026-08-09']
    );

    await conn.query(
      'INSERT INTO attendance_records (id, session_id, student_id, status, note) VALUES (?, ?, ?, ?, ?)',
      ['att-rec-1', sessId, 'user-student', 'present', 'Đi học đầy đủ']
    );

    // 13. Mock Behavior Record
    await conn.query(
      'INSERT INTO behavior_records (id, school_id, student_id, category_id, teacher_id, points, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ['br-rec-1', schoolId, 'user-student', categoryPos, 'user-teacher', 5, 'Rất tích cực đóng góp bài giảng']
    );

    console.log('✅ Database seeded successfully!');

  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  } finally {
    await conn.end();
  }
}

seed();
