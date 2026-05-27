"""
Flask connector: serves the web UI and REST APIs.
Core business logic lives in 1.py — this file only wires HTTP to those functions.
"""

import importlib.util
from pathlib import Path

from flask import Flask, jsonify, render_template, request

# Load 1.py as a module (filename starts with a digit)
_backend_path = Path(__file__).resolve().parent / "1.py"
_spec = importlib.util.spec_from_file_location("student_backend", _backend_path)
backend = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(backend)

app = Flask(__name__)

# Ensure database exists on startup
backend.init_db()


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/students", methods=["GET"])
def api_list_students():
    return jsonify(backend.view_students())


@app.route("/api/students", methods=["POST"])
def api_add_student():
    data = request.get_json(force=True, silent=True) or {}
    try:
        student_id = int(data.get("student_id"))
        age = int(data.get("age"))
        marks = int(data.get("marks"))
    except (TypeError, ValueError):
        return jsonify({"ok": False, "message": "Invalid numeric fields"}), 400

    name = (data.get("name") or "").strip()
    course = (data.get("course") or "").strip()
    if not name or not course:
        return jsonify({"ok": False, "message": "Name and course are required"}), 400

    ok, message = backend.add_student(student_id, name, course, age, marks)
    status = 201 if ok else 409
    return jsonify({"ok": ok, "message": message}), status


@app.route("/api/students/search", methods=["GET"])
def api_search_student():
    try:
        student_id = int(request.args.get("student_id", ""))
    except ValueError:
        return jsonify({"ok": False, "message": "Valid student ID required"}), 400
    name = (request.args.get("name") or "").strip()
    if not name:
        return jsonify({"ok": False, "message": "Name is required"}), 400

    found = backend.search_student(student_id, name)
    if found:
        return jsonify({"ok": True, "student": found})
    return jsonify({"ok": False, "message": "No student found"}), 404


@app.route("/api/students/<int:student_id>", methods=["PUT"])
def api_update_student(student_id):
    data = request.get_json(force=True, silent=True) or {}
    try:
        age = int(data.get("age"))
        marks = int(data.get("marks"))
    except (TypeError, ValueError):
        return jsonify({"ok": False, "message": "Invalid age or marks"}), 400

    name = (data.get("name") or "").strip()
    course = (data.get("course") or "").strip()
    if not name or not course:
        return jsonify({"ok": False, "message": "Name and course are required"}), 400

    ok, message = backend.update_student(student_id, name, course, age, marks)
    status = 200 if ok else 404
    return jsonify({"ok": ok, "message": message}), status


@app.route("/api/students/<int:student_id>", methods=["DELETE"])
def api_delete_student(student_id):
    ok, message = backend.delete_student(student_id)
    status = 200 if ok else 404
    return jsonify({"ok": ok, "message": message}), status


@app.route("/api/students/sort", methods=["GET"])
def api_sort_students():
    by = request.args.get("by", "id")
    mapping = {"name": "1", "marks": "2", "id": "3"}
    sort_choice = mapping.get(by.lower())
    if not sort_choice:
        return jsonify({"ok": False, "message": "Invalid sort field"}), 400
    result = backend.sort_students(sort_choice)
    if result is None:
        return jsonify({"ok": False, "message": "Invalid sort"}), 400
    return jsonify(result)


if __name__ == "__main__":
    # use_reloader=False avoids crash loops when venv files change on Windows
    app.run(debug=True, port=5000, use_reloader=False)
