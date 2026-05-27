"""
Student Management System - Core backend logic.
Run this file directly for the menu CLI; Flask imports the functions below.
"""

import os
import sqlite3

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "students.db")


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_connection()
    try:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS students (
                student_id INTEGER PRIMARY KEY,
                name TEXT NOT NULL,
                course TEXT NOT NULL,
                age INTEGER NOT NULL,
                marks INTEGER NOT NULL
            )
            """
        )
        conn.commit()
    finally:
        conn.close()


def row_to_dict(row):
    if row is None:
        return None
    return {
        "student_id": row["student_id"],
        "name": row["name"],
        "course": row["course"],
        "age": row["age"],
        "marks": row["marks"],
    }


def add_student(student_id, name, course, age, marks):
    init_db()
    conn = get_connection()
    try:
        conn.execute(
            "INSERT INTO students (student_id, name, course, age, marks) VALUES (?, ?, ?, ?, ?)",
            (student_id, name, course, age, marks),
        )
        conn.commit()
        return True, "Student added successfully"
    except sqlite3.IntegrityError:
        return False, "Student ID already exists"
    finally:
        conn.close()


def view_students():
    init_db()
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT student_id, name, course, age, marks FROM students ORDER BY student_id"
        ).fetchall()
        return [row_to_dict(r) for r in rows]
    finally:
        conn.close()


def search_student(student_id, name):
    init_db()
    conn = get_connection()
    try:
        row = conn.execute(
            """
            SELECT student_id, name, course, age, marks
            FROM students
            WHERE student_id = ? AND LOWER(name) = LOWER(?)
            """,
            (student_id, name),
        ).fetchone()
        return row_to_dict(row)
    finally:
        conn.close()


def update_student(student_id, name, course, age, marks):
    init_db()
    conn = get_connection()
    try:
        cur = conn.execute(
            """
            UPDATE students SET name = ?, course = ?, age = ?, marks = ?
            WHERE student_id = ?
            """,
            (name, course, age, marks, student_id),
        )
        conn.commit()
        if cur.rowcount == 0:
            return False, "Student not found"
        return True, "Student updated successfully"
    finally:
        conn.close()


def delete_student(student_id):
    init_db()
    conn = get_connection()
    try:
        cur = conn.execute("DELETE FROM students WHERE student_id = ?", (student_id,))
        conn.commit()
        if cur.rowcount == 0:
            return False, "Student not found"
        return True, "Student deleted successfully"
    finally:
        conn.close()


def sort_students(sort_choice):
    students_list = view_students()
    if sort_choice == "1":
        return sorted(students_list, key=lambda x: x["name"].lower())
    if sort_choice == "2":
        return sorted(students_list, key=lambda x: x["marks"])
    if sort_choice == "3":
        return sorted(students_list, key=lambda x: x["student_id"])
    return None


# --- Original menu-driven logic (same options and flow as before) ---

if __name__ == "__main__":
    init_db()

    while True:
        print("\n--- Student Management System ---")
        print("1. Add Student")
        print("2. View Students")
        print("3. Search Student")
        print("4. Update Student")
        print("5. Delete Student")
        print("6. Sort Student")
        print("7. Exit")

        choice = input("Enter your choice: ")

        if choice == "1":
            student_id = int(input("Enter the student id: "))
            name = input("Enter the name: ")
            course = input("Enter the course: ")
            age = int(input("Enter the age: "))
            marks = int(input("Enter the marks: "))

            ok, msg = add_student(student_id, name, course, age, marks)
            print(msg + "\n")

        elif choice == "2":
            records = view_students()
            if not records:
                print("No records found\n")
            else:
                for s in records:
                    print(
                        f"ID: {s['student_id']}, Name: {s['name']}, "
                        f"Course: {s['course']}, "
                        f"Age: {s['age']}, "
                        f"Marks: {s['marks']}"
                    )

        elif choice == "3":
            sid = int(input("Enter the student id:"))
            name = input("Enter the student name:")
            found = search_student(sid, name)
            if found:
                print("Student found\n")
                print(found)
            else:
                print("No student found\n")

        elif choice == "4":
            sid = int(input("Enter Student ID: "))
            records = view_students()
            if any(s["student_id"] == sid for s in records):
                update_student(
                    sid,
                    input("Enter new name: "),
                    input("Enter new course: "),
                    int(input("Enter new age: ")),
                    int(input("Enter new marks: ")),
                )
                print("Student updated successfully")
            else:
                print("Student not found")

        elif choice == "5":
            sid = int(input("Enter the student id to delete:"))
            ok, msg = delete_student(sid)
            print(msg if msg.endswith(".") else msg + ".")

        elif choice == "6":
            print("1. Sort by Name")
            print("2. Sort by Marks")
            print("3. Sort by ID")
            sort_choice = input("enter your choice of sort:")

            sorted_students = sort_students(sort_choice)
            if sorted_students is None:
                print("Inavlid choice")
                continue

            for s in sorted_students:
                print(
                    f""" ID  :  {s['student_id']}
                       Name :  {s['name']}
                       Course :  {s['course']}
                       Age   :  {s['age']}
                       Marks :  {s['marks']} """
                )

        elif choice == "7":
            print("Exiting Program.....")
            break
