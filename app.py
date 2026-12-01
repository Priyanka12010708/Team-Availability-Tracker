from flask import Flask, jsonify, render_template, request
import sqlite3
from pathlib import Path

app = Flask(__name__)
DB_PATH = Path(__file__).with_name("team.db")

def get_db():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection

def initialize_database():
    connection = get_db()
    connection.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            role TEXT NOT NULL,
            available INTEGER NOT NULL DEFAULT 1
        )
    """)
    count = connection.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    if count == 0:
        users = [
            ("Alex Morgan", "Senior Developer", 1),
            ("Samantha Chen", "UX Designer", 0),
            ("Jordan Taylor", "Project Manager", 1),
            ("Olivia Garcia", "Marketing Lead", 0),
            ("Noah Williams", "Backend Developer", 1),
            ("Emma Wilson", "QA Engineer", 1)
        ]
        connection.executemany(
            "INSERT INTO users (name, role, available) VALUES (?, ?, ?)",
            users
        )
    connection.commit()
    connection.close()

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/api/users", methods=["GET"])
def get_users():
    connection = get_db()
    users = connection.execute(
        "SELECT id, name, role, available FROM users ORDER BY id"
    ).fetchall()
    connection.close()
    return jsonify([
        {
            "id": user["id"],
            "name": user["name"],
            "role": user["role"],
            "available": bool(user["available"])
        }
        for user in users
    ])

@app.route("/api/users/<int:user_id>", methods=["PATCH"])
def update_availability(user_id):
    data = request.get_json(silent=True) or {}
    available = data.get("available")

    if not isinstance(available, bool):
        return jsonify({"error": "A Boolean availability value is required"}), 400

    connection = get_db()
    cursor = connection.execute(
        "UPDATE users SET available = ? WHERE id = ?",
        (int(available), user_id)
    )
    connection.commit()
    connection.close()

    if cursor.rowcount == 0:
        return jsonify({"error": "User not found"}), 404

    return jsonify({
        "message": "Availability updated successfully",
        "id": user_id,
        "available": available
    })

@app.route("/api/health")
def health():
    return jsonify({"status": "healthy"})

initialize_database()

if __name__ == "__main__":
    app.run(debug=True)
