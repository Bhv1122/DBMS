let currentTable = 'Departments';

async function fetchStats() {
    try {
        const response = await fetch('/api/stats');
        const stats = await response.json();
        const container = document.getElementById('stats-container');
        container.innerHTML = '';

        for (const [table, count] of Object.entries(stats)) {
            container.innerHTML += `
                <div class="stat-card">
                    <h3>${table}</h3>
                    <p>${count}</p>
                </div>
            `;
        }
    } catch (err) {
        console.error('Error fetching stats:', err);
    }
}

async function loadTable(tableName, element) {
    currentTable = tableName;
    
    // Switch View
    document.getElementById('data-section').style.display = 'block';
    document.getElementById('er-section').style.display = 'none';

    // Update Sidebar
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    if (element) element.classList.add('active');

    document.getElementById('table-title').textContent = tableName;

    try {
        const response = await fetch(`/api/data/${tableName}`);
        const data = await response.json();
        
        const thead = document.getElementById('table-head');
        const tbody = document.getElementById('table-body');
        
        thead.innerHTML = '';
        tbody.innerHTML = '';

        if (data.length > 0) {
            const columns = Object.keys(data[0]);
            columns.forEach(col => thead.innerHTML += `<th>${col.replace('_', ' ')}</th>`);
            thead.innerHTML += '<th>Actions</th>'; // Action column

            data.forEach(row => {
                let rowHtml = '<tr>';
                columns.forEach(col => rowHtml += `<td>${row[col] || '-'}</td>`);
                rowHtml += `<td><button class="delete-btn" onclick="deleteEntry('${tableName}', '${columns[0]}', '${row[columns[0]]}')">🗑️</button></td>`;
                rowHtml += '</tr>';
                tbody.innerHTML += rowHtml;
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="100%" style="text-align:center; padding: 2rem;">No data found in this relation</td></tr>';
        }
    } catch (err) {
        console.error('Error loading table:', err);
    }
}

// SQL Console Logic
function showSQLConsole(element) {
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    if (element) element.classList.add('active');

    document.getElementById('data-section').style.display = 'none';
    document.getElementById('er-section').style.display = 'none';
    document.getElementById('console-section').style.display = 'block';
}

async function runQuery() {
    const sql = document.getElementById('sql-input').value;
    if (!sql) return;

    try {
        const response = await fetch('/api/query', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sql })
        });
        const result = await response.json();
        
        const thead = document.getElementById('results-head');
        const tbody = document.getElementById('results-body');
        thead.innerHTML = '';
        tbody.innerHTML = '';

        if (result.success) {
            if (result.data) {
                result.columns.forEach(col => thead.innerHTML += `<th>${col}</th>`);
                result.data.forEach(row => {
                    let rowHtml = '<tr>';
                    result.columns.forEach(col => rowHtml += `<td>${row[col] || '-'}</td>`);
                    rowHtml += '</tr>';
                    tbody.innerHTML += rowHtml;
                });
            } else {
                tbody.innerHTML = `<tr><td colspan="100%" style="color:var(--accent);">${result.message}</td></tr>`;
            }
        } else {
            tbody.innerHTML = `<tr><td colspan="100%" style="color:#ef4444;">Error: ${result.error}</td></tr>`;
        }
    } catch (err) {
        console.error('Query error:', err);
    }
}

// Modal and Form Logic
async function showAddModal() {
    const modal = document.getElementById('add-modal');
    const formFields = document.getElementById('form-fields');
    formFields.innerHTML = '';
    
    const headers = Array.from(document.querySelectorAll('#table-head th')).slice(0, -1);
    
    for (const header of headers) {
        const fieldName = header.textContent.toLowerCase().replace(' ', '_');
        
        // Skip Primary Key ID
        if (fieldName.includes('id') && !['dept_id', 'student_id', 'course_id', 'instructor_id'].includes(fieldName)) {
            continue;
        }

        let inputHtml = '';
        
        // Handle Foreign Keys with Dropdowns
        if (['dept_id', 'student_id', 'course_id', 'instructor_id'].includes(fieldName)) {
            const tableMap = {
                'dept_id': 'Departments',
                'student_id': 'Students',
                'course_id': 'Courses',
                'instructor_id': 'Instructors'
            };
            const targetTable = tableMap[fieldName];
            try {
                const res = await fetch(`/api/data/${targetTable}`);
                const options = await res.json();
                inputHtml = `<select name="${fieldName}" required><option value="">Select ${targetTable.slice(0,-1)}</option>`;
                options.forEach(opt => {
                    const idVal = opt[Object.keys(opt)[0]]; // PK is always first
                    const label = opt.name || opt.title || idVal;
                    inputHtml += `<option value="${idVal}">${label} (ID: ${idVal})</option>`;
                });
                inputHtml += `</select>`;
            } catch (e) {
                inputHtml = `<input type="number" name="${fieldName}" required placeholder="ID from ${targetTable}">`;
            }
        } else {
            inputHtml = `<input type="text" name="${fieldName}" required placeholder="Enter ${header.textContent}">`;
        }

        formFields.innerHTML += `
            <div class="form-group">
                <label>${header.textContent}</label>
                ${inputHtml}
            </div>
        `;
    }
    
    modal.style.display = 'block';
}

function closeModal() {
    document.getElementById('add-modal').style.display = 'none';
}

document.getElementById('add-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());

    try {
        const response = await fetch(`/api/add/${currentTable}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        if (result.success) {
            closeModal();
            refreshData();
        } else {
            alert('Error: ' + result.error);
        }
    } catch (err) {
        console.error('Save error:', err);
    }
});

async function deleteEntry(tableName, idColumn, idVal) {
    if (!confirm('Are you sure you want to delete this entry?')) return;
    
    try {
        const response = await fetch(`/api/delete/${tableName}/${idColumn}/${idVal}`, {
            method: 'DELETE'
        });
        const result = await response.json();
        if (result.success) {
            refreshData();
        } else {
            alert('Error: ' + result.error);
        }
    } catch (err) {
        console.error('Delete error:', err);
    }
}

function refreshData() {
    fetchStats();
    loadTable(currentTable);
    loadSchema();
}

// ER Diagram Definition
const ER_SCHEMA = `erDiagram
    DEPARTMENTS {
        integer dept_id PK
        text name
    }
    STUDENTS {
        integer student_id PK
        text name
        text email
        integer dept_id FK
    }
    INSTRUCTORS {
        integer instructor_id PK
        text name
        integer dept_id FK
    }
    COURSES {
        integer course_id PK
        text name
        integer credits
        integer dept_id FK
    }
    ENROLLMENTS {
        integer student_id PK
        integer course_id PK
        text grade
    }
    ASSIGNMENTS {
        integer instructor_id PK
        integer course_id PK
        text semester
    }

    DEPARTMENTS ||--o{ STUDENTS : "belongs"
    DEPARTMENTS ||--o{ INSTRUCTORS : "belongs"
    DEPARTMENTS ||--o{ COURSES : "offers"
    STUDENTS ||--o{ ENROLLMENTS : "enrolls"
    COURSES ||--o{ ENROLLMENTS : "contains"
    INSTRUCTORS ||--o{ ASSIGNMENTS : "assigned"
    COURSES ||--o{ ASSIGNMENTS : "has"
`;

function showERDiagram(element) {
    // Update Sidebar
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    if (element) element.classList.add('active');

    // Switch View
    document.getElementById('data-section').style.display = 'none';
    document.getElementById('console-section').style.display = 'none';
    document.getElementById('er-section').style.display = 'block';
    
    // Render Mermaid
    if (window.mermaid) {
        const container = document.getElementById('er-diagram-content');
        container.innerHTML = ER_SCHEMA;
        container.removeAttribute('data-processed'); // Force re-render
        window.mermaid.init(undefined, container);
    }
}

async function loadSchema() {
    try {
        const response = await fetch('/api/schema');
        const schema = await response.json();
        const container = document.getElementById('schema-container');
        if (!container) return;
        container.innerHTML = '';

        for (const [tableName, columns] of Object.entries(schema)) {
            let tableHtml = `
                <div class="stat-card" style="text-align:left; background: rgba(30,41,59,0.9); height: fit-content;">
                    <h3 style="color:var(--primary); font-size:1.1rem; border-bottom:1px solid var(--glass-border); padding-bottom:0.5rem; margin-bottom:1rem;">${tableName}</h3>
                    <div style="font-size:0.875rem;">
            `;
            
            columns.forEach(col => {
                const pkLabel = col.pk ? '<span class="badge" style="background:#f59e0b; color:white; font-size:0.6rem; margin-left:5px; padding: 2px 4px;">PK</span>' : '';
                const fkLabel = col.fk ? '<span class="badge" style="background:var(--primary); color:white; font-size:0.6rem; margin-left:5px; padding: 2px 4px;">FK</span>' : '';
                
                tableHtml += `
                    <div style="display:flex; justify-content:space-between; margin-bottom:0.5rem; align-items:center;">
                        <span style="color:var(--text-main); font-weight:500;">${col.name} ${pkLabel}${fkLabel}</span>
                        <span style="color:var(--text-muted); font-size:0.75rem;">${col.type}</span>
                    </div>
                `;
            });
            
            tableHtml += `</div></div>`;
            container.innerHTML += tableHtml;
        }
    } catch (err) {
        console.error('Schema error:', err);
    }
}

// Initial Load
document.addEventListener('DOMContentLoaded', () => {
    refreshData();
});
