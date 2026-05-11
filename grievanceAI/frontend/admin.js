const API = 'http://localhost:8000';
let allComplaints = [], allDepts = [], allUsers = [], currentComplaintId = null;

const DEPT_ICONS = {
  'Water Supply':'💧','Electricity':'⚡','Public Works':'🏗️','Sanitation':'🧹',
  'Traffic':'🚦','Health':'🏥','Fire Department':'🔥','Municipal':'🏛️','Education':'📚','Other':'📁'
};

// ── INIT ─────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', async () => {
  const user = JSON.parse(sessionStorage.getItem('user') || '{}');
  if (!user.role || user.role !== 'admin') { window.location = 'index.html'; return; }
  document.getElementById('adminName').textContent = user.name || 'Admin';
  document.getElementById('adminInitial').textContent = (user.name || 'A')[0].toUpperCase();
  await Promise.all([loadStats(), loadComplaints(), loadDepts(), loadUsers()]);
  renderDashboard();
  setTopbarActions('dashboard');
});

// ── NAV ──────────────────────────────────────────────────────────
function switchView(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('view-' + name)?.classList.add('active');
  const navMap = {dashboard:'Dashboard Overview',complaints:'All Complaints',departments:'Departments',users:'Users',map:'Live Map',ai:'AI Analysis'};
  const subMap = {dashboard:'Real-time grievance monitoring',complaints:'Filter & manage all complaints',departments:'Manage government departments',users:'Manage system users',map:'Geographic complaint distribution',ai:'AI classification results'};
  document.getElementById('viewTitle').textContent = navMap[name] || name;
  document.getElementById('viewSub').textContent = subMap[name] || '';
  document.querySelectorAll('.nav-item').forEach(n => { if (n.textContent.toLowerCase().includes(name === 'dashboard' ? 'dashboard' : name)) n.classList.add('active'); });
  setTopbarActions(name);
  if (name === 'departments') renderDepts();
  if (name === 'users') renderUsers();
  if (name === 'complaints') renderComplaintsTable(allComplaints);
  if (name === 'ai') renderAI();
}

function setTopbarActions(view) {
  const el = document.getElementById('topbarActions');
  if (view === 'departments') el.innerHTML = '<button class="btn btn-primary" onclick="openModal(\'modalDept\')">+ New Department</button>';
  else if (view === 'users') el.innerHTML = '<button class="btn btn-primary" onclick="openUserModal()">+ New User</button>';
  else el.innerHTML = '';
}

function logout() { sessionStorage.clear(); window.location = 'index.html'; }

// ── DATA ─────────────────────────────────────────────────────────
async function loadStats() {
  try {
    const r = await fetch(`${API}/api/stats`);
    const d = await r.json();
    document.getElementById('s-total').textContent = d.total;
    document.getElementById('s-pending').textContent = d.pending;
    document.getElementById('s-review').textContent = d.in_review;
    document.getElementById('s-resolved').textContent = d.resolved;
    document.getElementById('s-critical').textContent = d.critical;
    document.getElementById('s-depts').textContent = d.departments;
  } catch(e) { console.error(e); }
}

async function loadComplaints() {
  try {
    const r = await fetch(`${API}/api/complaints?role=admin`);
    allComplaints = await r.json();
  } catch(e) { console.error(e); }
}

async function loadDepts() {
  try {
    const r = await fetch(`${API}/api/departments`);
    allDepts = await r.json();
    // Populate dept filter
    const sel = document.getElementById('f-dept');
    sel.innerHTML = '<option value="">All Departments</option>';
    allDepts.forEach(d => { const o = document.createElement('option'); o.value = d.name; o.textContent = d.name; sel.appendChild(o); });
    // User modal dept select
    const ud = document.getElementById('userDept');
    ud.innerHTML = '<option value="">— Select Department —</option>';
    allDepts.forEach(d => { const o = document.createElement('option'); o.value = d.id; o.textContent = d.name; ud.appendChild(o); });
  } catch(e) { console.error(e); }
}

async function loadUsers() {
  try {
    const r = await fetch(`${API}/api/users`);
    allUsers = await r.json();
  } catch(e) { console.error(e); }
}

async function refreshAll() {
  await Promise.all([loadStats(), loadComplaints(), loadDepts(), loadUsers()]);
  renderDashboard();
}
document.getElementById('refreshAll')?.addEventListener?.('click', refreshAll);

// ── RENDER DASHBOARD ─────────────────────────────────────────────
function renderDashboard() {
  const recent = allComplaints.slice(0, 8);
  document.getElementById('recentTable').innerHTML = buildTable(recent, true);
  renderPins(allComplaints.filter(c => c.latitude && c.longitude));
}

function renderPins(complaints) {
  const list = document.getElementById('pinList');
  if (!complaints.length) { list.innerHTML = '<p style="color:var(--muted);font-size:.8rem;text-align:center">No geo-tagged complaints</p>'; return; }
  list.innerHTML = complaints.slice(0, 5).map(c => `
    <div class="pin-item" onclick="showDetail(${c.id})">
      <div class="pin-dot" style="background:${priorityColor(c.priority)}"></div>
      <div class="pin-info">
        <h4>${c.tracking_id} — ${c.department_name || 'Unclassified'}</h4>
        <p>${c.location_address || `${c.latitude?.toFixed(4)}, ${c.longitude?.toFixed(4)}`}</p>
      </div>
    </div>`).join('');
}

// ── TABLE BUILDER ────────────────────────────────────────────────
function buildTable(data, mini = false) {
  if (!data.length) return '<p style="color:var(--muted);text-align:center;padding:30px">No complaints found</p>';
  const cols = mini
    ? [['Ticket ID','tracking_id'],['Description','description'],['Priority','priority'],['Status','status']]
    : [['Ticket ID','tracking_id'],['Citizen','user_name'],['Description','description'],['Dept','department_name'],['Priority','priority'],['Urgency','urgency'],['Status','status'],['Date','created_at']];
  return `<table>
    <thead><tr>${cols.map(([h])=>`<th>${h}</th>`).join('')}<th>Action</th></tr></thead>
    <tbody>${data.map(c => `<tr>
      ${cols.map(([,k]) => `<td>${renderCell(k, c[k], c)}</td>`).join('')}
      <td><button class="btn btn-outline btn-sm" onclick="showDetail(${c.id})">View</button></td>
    </tr>`).join('')}</tbody>
  </table>`;
}

function renderCell(key, val, row) {
  if (!val && val !== 0) return '<span style="color:var(--muted)">—</span>';
  if (key === 'tracking_id') return `<span class="tracking-id">${val}</span>`;
  if (key === 'priority') return `<span class="badge ${val?.toLowerCase()}">${val}</span>`;
  if (key === 'urgency') return `<span class="badge ${val?.toLowerCase()}">${val}</span>`;
  if (key === 'status') return `<span class="status-badge status-${val.replace(/ /g,'')}">${val}</span>`;
  if (key === 'description') return `<span title="${val}" style="max-width:200px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${val}</span>`;
  if (key === 'created_at') return `<span style="color:var(--muted);font-size:.75rem">${new Date(val).toLocaleDateString('en-IN')}</span>`;
  return val;
}

function priorityColor(p) {
  return {Critical:'#ef4444',High:'#f59e0b',Medium:'#3b82f6',Low:'#10b981'}[p] || '#6b7fa8';
}

// ── COMPLAINTS FILTER ────────────────────────────────────────────
function filterComplaints() {
  const dept = document.getElementById('f-dept').value;
  const priority = document.getElementById('f-priority').value;
  const status = document.getElementById('f-status').value;
  const search = document.getElementById('f-search').value.toLowerCase();
  const filtered = allComplaints.filter(c =>
    (!dept || c.department_name === dept) &&
    (!priority || c.priority === priority) &&
    (!status || c.status === status) &&
    (!search || c.tracking_id?.toLowerCase().includes(search) || c.description?.toLowerCase().includes(search))
  );
  document.getElementById('complaintCount').textContent = `${filtered.length} complaints`;
  renderComplaintsTable(filtered);
}

function renderComplaintsTable(data) {
  document.getElementById('allComplaintsTable').innerHTML = buildTable(data);
  document.getElementById('complaintCount').textContent = `${data.length} complaints`;
}

// ── DEPARTMENTS ──────────────────────────────────────────────────
function renderDepts() {
  const grid = document.getElementById('deptGrid');
  if (!allDepts.length) { grid.innerHTML = '<p style="color:var(--muted)">No departments yet. Create your first one.</p>'; return; }
  grid.innerHTML = allDepts.map(d => `
    <div class="dept-card">
      <div class="dept-icon">${DEPT_ICONS[d.name] || '📁'}</div>
      <h3>${d.name}</h3>
      <p class="officer">👤 ${d.assigned_officer || 'No officer assigned'}</p>
      <div class="count">${d.complaint_count}</div>
      <div class="count-label">Total Complaints</div>
      <div class="dept-actions">
        <button class="btn btn-danger btn-sm" onclick="deleteDept(${d.id},'${d.name}')">🗑 Delete</button>
      </div>
    </div>`).join('');
}

async function createDepartment() {
  const name = document.getElementById('deptName').value.trim();
  const officer = document.getElementById('deptOfficer').value.trim();
  if (!name) { showModalAlert('deptModalAlert', 'Department name is required', 'error'); return; }
  try {
    const fd = new FormData();
    fd.append('name', name);
    if (officer) fd.append('assigned_officer', officer);
    const r = await fetch(`${API}/api/departments`, { method: 'POST', body: fd });
    if (!r.ok) { const e = await r.json(); throw new Error(e.detail); }
    const dept = await r.json();
    allDepts.push(dept);
    showAlert('deptAlert', `✅ Department "${dept.name}" created successfully!`, 'success');
    closeModal('modalDept');
    document.getElementById('deptName').value = '';
    document.getElementById('deptOfficer').value = '';
    await loadDepts();
    renderDepts();
  } catch(e) { showModalAlert('deptModalAlert', e.message, 'error'); }
}

async function deleteDept(id, name) {
  if (!confirm(`Delete department "${name}"?`)) return;
  try {
    await fetch(`${API}/api/departments/${id}`, { method: 'DELETE' });
    showAlert('deptAlert', `✅ Department "${name}" deleted.`, 'success');
    await loadDepts();
    renderDepts();
  } catch(e) { showAlert('deptAlert', 'Error deleting department', 'error'); }
}

// ── USERS ────────────────────────────────────────────────────────
function renderUsers() {
  const tableEl = document.getElementById('usersTable');
  document.getElementById('userCount').textContent = `${allUsers.length} users`;
  if (!allUsers.length) { tableEl.innerHTML = '<p style="color:var(--muted);text-align:center;padding:30px">No users found</p>'; return; }
  const roleColors = {admin:'#c4b5fd',department:'#67e8f9',citizen:'#6ee7b7'};
  tableEl.innerHTML = `<table>
    <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Department</th><th>Created</th><th>Action</th></tr></thead>
    <tbody>${allUsers.map(u => `<tr>
      <td><strong>${u.name}</strong></td>
      <td style="color:var(--muted)">${u.email}</td>
      <td><span class="badge" style="color:${roleColors[u.role]||'#fff'};background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)">${u.role}</span></td>
      <td>${u.department_name || '<span style="color:var(--muted)">—</span>'}</td>
      <td style="color:var(--muted);font-size:.75rem">${u.created_at ? new Date(u.created_at).toLocaleDateString('en-IN') : '—'}</td>
      <td><button class="btn btn-danger btn-sm" onclick="deleteUser(${u.id},'${u.name}')">🗑</button></td>
    </tr>`).join('')}</tbody>
  </table>`;
}

function openUserModal() {
  toggleDeptField();
  openModal('modalUser');
}

function toggleDeptField() {
  const role = document.getElementById('userRole').value;
  document.getElementById('deptFieldGroup').style.display = role === 'department' ? 'block' : 'none';
}

async function createUser() {
  const name = document.getElementById('userName').value.trim();
  const email = document.getElementById('userEmail').value.trim();
  const pass = document.getElementById('userPass').value.trim();
  const role = document.getElementById('userRole').value;
  const deptId = document.getElementById('userDept').value;
  if (!name || !email || !pass) { showModalAlert('userModalAlert', 'Name, email and password are required', 'error'); return; }
  if (role === 'department' && !deptId) { showModalAlert('userModalAlert', 'Please select a department for this officer', 'error'); return; }
  try {
    const fd = new FormData();
    fd.append('name', name); fd.append('email', email); fd.append('password', pass); fd.append('role', role);
    if (deptId) fd.append('department_id', deptId);
    const r = await fetch(`${API}/api/users`, { method: 'POST', body: fd });
    if (!r.ok) { const e = await r.json(); throw new Error(e.detail); }
    const user = await r.json();
    showAlert('userAlert', `✅ User "${user.name}" created with role: ${role}`, 'success');
    closeModal('modalUser');
    ['userName','userEmail','userPass'].forEach(id => document.getElementById(id).value = '');
    await loadUsers();
    renderUsers();
  } catch(e) { showModalAlert('userModalAlert', e.message, 'error'); }
}

async function deleteUser(id, name) {
  if (!confirm(`Delete user "${name}"?`)) return;
  try {
    await fetch(`${API}/api/users/${id}`, { method: 'DELETE' });
    showAlert('userAlert', `✅ User "${name}" deleted.`, 'success');
    await loadUsers();
    renderUsers();
  } catch(e) { showAlert('userAlert', 'Error deleting user', 'error'); }
}

// ── AI ANALYSIS VIEW ─────────────────────────────────────────────
function renderAI() {
  const stats = document.getElementById('aiStats');
  const avgConf = allComplaints.length ? Math.round(allComplaints.reduce((s,c) => s + (c.ai_confidence||0), 0) / allComplaints.length) : 0;
  const fake = allComplaints.filter(c => c.is_fake).length;
  stats.innerHTML = `
    <div class="stat-card blue"><div class="stat-label">Avg Confidence</div><div class="stat-value">${avgConf}%</div></div>
    <div class="stat-card red"><div class="stat-label">Fake Detected</div><div class="stat-value">${fake}</div></div>
    <div class="stat-card green"><div class="stat-label">Authentic</div><div class="stat-value">${allComplaints.length - fake}</div></div>`;
  const tbl = document.getElementById('aiTable');
  if (!allComplaints.length) { tbl.innerHTML = '<p style="color:var(--muted);text-align:center;padding:30px">No data</p>'; return; }
  tbl.innerHTML = `<table>
    <thead><tr><th>Ticket</th><th>Dept</th><th>Priority</th><th>Urgency</th><th>Confidence</th><th>Fake?</th><th>Reasoning</th></tr></thead>
    <tbody>${allComplaints.map(c => `<tr>
      <td class="tracking-id">${c.tracking_id}</td>
      <td>${c.department_name||'—'}</td>
      <td><span class="badge ${c.priority?.toLowerCase()}">${c.priority||'—'}</span></td>
      <td><span class="badge ${c.urgency?.toLowerCase()}">${c.urgency||'—'}</span></td>
      <td><span style="color:${c.ai_confidence>80?'#6ee7b7':'#fcd34d'}">${c.ai_confidence||'—'}%</span></td>
      <td>${c.is_fake ? '<span style="color:#fca5a5">⚠ Yes</span>' : '<span style="color:#6ee7b7">✓ No</span>'}</td>
      <td style="font-size:.78rem;color:var(--muted);max-width:250px">${c.ai_reasoning||'—'}</td>
    </tr>`).join('')}</tbody>
  </table>`;
}

// ── COMPLAINT DETAIL ─────────────────────────────────────────────
function showDetail(id) {
  const c = allComplaints.find(x => x.id === id);
  if (!c) return;
  currentComplaintId = id;
  const statuses = ['Submitted','In Review','Assigned to Department','Resolution Pending','Resolved'];
  const curIdx = statuses.indexOf(c.status);
  document.getElementById('statusSelect').value = c.status;
  document.getElementById('detailContent').innerHTML = `
    <div class="detail-section">
      <h4>Complaint Info</h4>
      <div class="detail-row"><span class="key">Ticket ID</span><span class="val tracking-id">${c.tracking_id}</span></div>
      <div class="detail-row"><span class="key">Submitted by</span><span class="val">${c.user_name||'Anonymous'}</span></div>
      <div class="detail-row"><span class="key">Description</span><span class="val" style="max-width:300px;text-align:right">${c.description}</span></div>
      <div class="detail-row"><span class="key">Location</span><span class="val">${c.location_address || (c.latitude ? `${c.latitude.toFixed(4)}, ${c.longitude.toFixed(4)}` : 'Not captured')}</span></div>
      <div class="detail-row"><span class="key">Submitted</span><span class="val">${c.created_at ? new Date(c.created_at).toLocaleString('en-IN') : '—'}</span></div>
    </div>
    <div class="detail-section">
      <h4>🤖 AI Analysis</h4>
      <div class="detail-row"><span class="key">Predicted Category</span><span class="val">${c.department_name||'—'}</span></div>
      <div class="detail-row"><span class="key">Urgency</span><span class="val"><span class="badge ${c.urgency?.toLowerCase()}">${c.urgency||'—'}</span></span></div>
      <div class="detail-row"><span class="key">Priority</span><span class="val"><span class="badge ${c.priority?.toLowerCase()}">${c.priority||'—'}</span></span></div>
      <div class="detail-row"><span class="key">Department</span><span class="val">${c.department_name||'—'}</span></div>
      <div class="detail-row"><span class="key">Assigned Officer</span><span class="val">${c.assigned_officer||'—'}</span></div>
      <div class="detail-row"><span class="key">Est. Resolution</span><span class="val" style="color:var(--cyan);font-weight:700">Within ${c.estimated_resolution || '—'}</span></div>
      <div class="detail-row"><span class="key">AI Confidence</span><span class="val">${c.ai_confidence||'—'}%</span></div>
      <div class="detail-row"><span class="key">Fake Flag</span><span class="val">${c.is_fake ? '⚠ Potentially Fake' : '✓ Authentic'}</span></div>
    </div>
    ${c.image_url || c.video_url ? `<div class="detail-section"><h4>📎 Attachments</h4>
      ${c.image_url ? `<img src="${API}/${c.image_url}" style="max-width:100%;border-radius:10px;max-height:180px;object-fit:cover;margin-bottom:8px">` : ''}
      ${c.video_url ? `<video controls style="max-width:100%;border-radius:10px;max-height:180px"><source src="${API}/${c.video_url}"></video>` : ''}
    </div>` : ''}
    <div class="detail-section">
      <h4>📊 Status Timeline</h4>
      <div class="timeline">${statuses.map((s,i) => `
        <div class="tl-step">
          <div class="tl-dot ${i < curIdx ? 'done' : i === curIdx ? 'active' : ''}">${i < curIdx ? '✓' : i+1}</div>
          <div class="tl-text"><h4>${s}</h4><p>${i <= curIdx ? (i < curIdx ? 'Completed' : 'Current stage') : 'Pending'}</p></div>
        </div>`).join('')}
      </div>
    </div>`;
  openModal('modalDetail');
}

async function updateStatus() {
  const status = document.getElementById('statusSelect').value;
  try {
    const fd = new FormData(); fd.append('status', status);
    await fetch(`${API}/api/complaints/${currentComplaintId}/status`, { method: 'PATCH', body: fd });
    const c = allComplaints.find(x => x.id === currentComplaintId);
    if (c) c.status = status;
    closeModal('modalDetail');
    renderDashboard();
    renderComplaintsTable(allComplaints);
    await loadStats();
  } catch(e) { alert('Error updating status'); }
}

// ── MODAL HELPERS ────────────────────────────────────────────────
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
document.querySelectorAll('.modal-overlay').forEach(m => m.addEventListener('click', e => { if (e.target === m) m.classList.remove('open'); }));

function showAlert(containerId, msg, type) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = `<div class="alert-box ${type}">${msg}</div>`;
  setTimeout(() => { el.innerHTML = ''; }, 4000);
}

function showModalAlert(containerId, msg, type) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = `<div class="alert-box ${type}" style="margin-top:12px">${msg}</div>`;
}
