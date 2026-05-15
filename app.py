import sqlite3
from flask import Flask, render_template, request, redirect, url_for, jsonify

app = Flask(__name__)
DATABASE = 'university.db'

def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with app.app_context():
        db = get_db()
        with app.open_resource('schema.sql', mode='r') as f:
            db.cursor().executescript(f.read())
        db.commit()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/data/<table_name>')
def get_table_data(table_name):
    allowed_tables = ['Departments', 'Students', 'Instructors', 'Courses', 'Enrollments', 'Assignments']
    if table_name not in allowed_tables:
        return jsonify({"error": "Invalid table"}), 400
    
    db = get_db()
    cursor = db.execute(f'SELECT * FROM {table_name}')
    rows = cursor.fetchall()
    return jsonify([dict(ix) for ix in rows])

@app.route('/api/add/<table_name>', methods=['POST'])
def add_data(table_name):
    data = request.json
    db = get_db()
    
    columns = ', '.join(data.keys())
    placeholders = ', '.join(['?' for _ in data])
    values = list(data.values())
    
    try:
        db.execute(f'INSERT INTO {table_name} ({columns}) VALUES ({placeholders})', values)
        db.commit()
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route('/api/delete/<table_name>/<column_name>/<int:id_val>', methods=['DELETE'])
def delete_data(table_name, column_name, id_val):
    db = get_db()
    try:
        db.execute(f'DELETE FROM {table_name} WHERE {column_name} = ?', (id_val,))
        db.commit()
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route('/api/query', methods=['POST'])
def execute_query():
    sql = request.json.get('sql', '')
    db = get_db()
    try:
        cursor = db.execute(sql)
        # If it's a SELECT query, return rows
        if sql.strip().upper().startswith('SELECT'):
            rows = cursor.fetchall()
            columns = [column[0] for column in cursor.description]
            return jsonify({
                "success": True, 
                "columns": columns,
                "data": [dict(ix) for ix in rows]
            })
        else:
            db.commit()
            return jsonify({"success": True, "message": "Query executed successfully"})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 400

@app.route('/api/stats')
def get_stats():
    db = get_db()
    stats = {}
    tables = ['Departments', 'Students', 'Instructors', 'Courses', 'Enrollments', 'Assignments']
    for table in tables:
        count = db.execute(f'SELECT COUNT(*) FROM {table}').fetchone()[0]
        stats[table] = count
    return jsonify(stats)

@app.route('/api/schema')
def get_schema():
    db = get_db()
    schema = {}
    tables = ['Departments', 'Students', 'Instructors', 'Courses', 'Enrollments', 'Assignments']
    for table in tables:
        # Get columns and PK info
        columns = db.execute(f"PRAGMA table_info({table})").fetchall()
        # Get Foreign Keys
        fks = db.execute(f"PRAGMA foreign_key_list({table})").fetchall()
        fk_cols = [fk['from'] for fk in fks]
        
        schema[table] = []
        for col in columns:
            schema[table].append({
                "name": col['name'],
                "type": col['type'],
                "pk": col['pk'] == 1,
                "fk": col['name'] in fk_cols
            })
    return jsonify(schema)

if __name__ == '__main__':
    # Initialize DB if it doesn't exist
    import os
    if not os.path.exists(DATABASE):
        init_db()
    app.run(debug=True)
