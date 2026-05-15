-- Drop existing tables to start fresh
DROP TABLE IF EXISTS Assignments;
DROP TABLE IF EXISTS Enrollments;
DROP TABLE IF EXISTS Courses;
DROP TABLE IF EXISTS Instructors;
DROP TABLE IF EXISTS Students;
DROP TABLE IF EXISTS Departments;

-- 1. Departments Table
CREATE TABLE Departments (
    dept_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
);

-- 2. Students Table (FK to Departments)
CREATE TABLE Students (
    student_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE,
    dept_id INTEGER,
    FOREIGN KEY (dept_id) REFERENCES Departments(dept_id) ON DELETE SET NULL
);

-- 3. Instructors Table (FK to Departments)
CREATE TABLE Instructors (
    instructor_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    dept_id INTEGER,
    FOREIGN KEY (dept_id) REFERENCES Departments(dept_id) ON DELETE SET NULL
);

-- 4. Courses Table (FK to Departments)
CREATE TABLE Courses (
    course_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    credits INTEGER DEFAULT 3,
    dept_id INTEGER,
    FOREIGN KEY (dept_id) REFERENCES Departments(dept_id) ON DELETE CASCADE
);

-- 5. Enrollments Table (Many-to-Many: Students & Courses)
CREATE TABLE Enrollments (
    student_id INTEGER,
    course_id INTEGER,
    grade TEXT,
    PRIMARY KEY (student_id, course_id),
    FOREIGN KEY (student_id) REFERENCES Students(student_id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES Courses(course_id) ON DELETE CASCADE
);

-- 6. Assignments Table (Many-to-Many: Instructors & Courses)
CREATE TABLE Assignments (
    instructor_id INTEGER,
    course_id INTEGER,
    semester TEXT,
    PRIMARY KEY (instructor_id, course_id),
    FOREIGN KEY (instructor_id) REFERENCES Instructors(instructor_id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES Courses(course_id) ON DELETE CASCADE
);

-- Seed Data
INSERT INTO Departments (name) VALUES ('Computer Science'), ('Mathematics'), ('Physics'), ('Electrical Engineering');

INSERT INTO Students (name, email, dept_id) VALUES 
('Alice Johnson', 'alice@example.com', 1),
('Bob Smith', 'bob@example.com', 1),
('Charlie Davis', 'charlie@example.com', 2);

INSERT INTO Instructors (name, dept_id) VALUES 
('Dr. Alan Turing', 1),
('Dr. Ada Lovelace', 1),
('Dr. Isaac Newton', 3);

INSERT INTO Courses (name, credits, dept_id) VALUES 
('Database Systems', 4, 1),
('Algorithms', 3, 1),
('Quantum Mechanics', 4, 3);

INSERT INTO Enrollments (student_id, course_id, grade) VALUES 
(1, 1, 'A'),
(2, 1, 'B+'),
(1, 2, 'A-');

INSERT INTO Assignments (instructor_id, course_id, semester) VALUES 
(1, 1, 'Fall 2024'),
(2, 2, 'Fall 2024'),
(3, 3, 'Spring 2025');
