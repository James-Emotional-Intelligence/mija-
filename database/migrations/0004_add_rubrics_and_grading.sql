-- Create rubrics table
CREATE TABLE IF NOT EXISTS rubrics (
  id VARCHAR(36) PRIMARY KEY,
  school_id VARCHAR(36) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
);

-- Create rubric_criteria table
CREATE TABLE IF NOT EXISTS rubric_criteria (
  id VARCHAR(36) PRIMARY KEY,
  rubric_id VARCHAR(36) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  max_points DECIMAL(5,2) NOT NULL,
  FOREIGN KEY (rubric_id) REFERENCES rubrics(id) ON DELETE CASCADE
);

-- Add rubric_id to assignments table
ALTER TABLE assignments ADD COLUMN rubric_id VARCHAR(36),
ADD FOREIGN KEY (rubric_id) REFERENCES rubrics(id) ON DELETE SET NULL;

-- Create grades table
CREATE TABLE IF NOT EXISTS grades (
  id VARCHAR(36) PRIMARY KEY,
  submission_id VARCHAR(36) NOT NULL,
  rubric_criteria_id VARCHAR(36),
  score DECIMAL(5,2) NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (submission_id) REFERENCES assignment_submissions(id) ON DELETE CASCADE,
  FOREIGN KEY (rubric_criteria_id) REFERENCES rubric_criteria(id) ON DELETE SET NULL
);

-- Create grade_history table
CREATE TABLE IF NOT EXISTS grade_history (
  id VARCHAR(36) PRIMARY KEY,
  submission_id VARCHAR(36) NOT NULL,
  graded_by VARCHAR(36) NOT NULL,
  old_grade DECIMAL(5,2),
  new_grade DECIMAL(5,2) NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (submission_id) REFERENCES assignment_submissions(id) ON DELETE CASCADE,
  FOREIGN KEY (graded_by) REFERENCES teachers(id) ON DELETE CASCADE
);

-- Create grading_reviews table
CREATE TABLE IF NOT EXISTS grading_reviews (
  id VARCHAR(36) PRIMARY KEY,
  submission_id VARCHAR(36) NOT NULL,
  requester_id VARCHAR(36) NOT NULL,
  reason TEXT NOT NULL,
  status VARCHAR(50) DEFAULT 'pending', -- pending, resolved, rejected
  resolution_notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (submission_id) REFERENCES assignment_submissions(id) ON DELETE CASCADE,
  FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE
);
