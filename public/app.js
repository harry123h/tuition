// Coaching Institute Management System - BACKEND API VERSION
// Uses Node.js backend for centralized data storage

// Global State
let currentUser = null;
let currentAccountType = 'admin';
let currentChatType = null;
let currentChatId = null;
let currentCalendarDate = new Date();
let attendanceModalMember = null;
let feeModalMember = null;

console.log('🚀 Coaching Institute Management System - BACKEND ENABLED');

// API Configuration
const API_BASE = window.location.origin;

// Utility Functions
function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// API Helper Functions
async function apiRequest(endpoint, options = {}) {
  try {
    const response = await fetch(`${API_BASE}/api${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'API request failed');
    }

    return data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

// Show loading spinner
function showLoading(element) {
  if (element) {
    element.innerHTML = '<div class="loading-message"><div class="loading-spinner"></div> Loading...</div>';
  }
}

// Navigation Functions
function showPage(pageId) {
  console.log('📄 Showing page:', pageId);
  document.querySelectorAll('.page').forEach(page => {
    page.classList.remove('active');
  });
  const targetPage = document.getElementById(pageId);
  if (targetPage) {
    targetPage.classList.add('active');
  }
}

// Authentication Functions
function showLogin(type) {
  currentAccountType = type;
  showPage('loginForm');
  document.getElementById('loginTitle').textContent = type === 'admin' ? 'Admin Login' : 'Member Login';
}

function showMainLogin() {
  showPage('loginPage');
  document.getElementById('loginUsername').value = '';
  document.getElementById('loginPassword').value = '';
}

function showCreateAccount() {
  showPage('createAccountPage');
  selectAccountType('admin');
}

function selectAccountType(type) {
  currentAccountType = type;

  document.getElementById('adminTypeBtn').classList.remove('active');
  document.getElementById('memberTypeBtn').classList.remove('active');
  document.getElementById(type + 'TypeBtn').classList.add('active');

  const memberFields = document.getElementById('memberFields');
  if (type === 'member') {
    memberFields.style.display = 'block';
    document.getElementById('email').required = true;
    document.getElementById('phone').required = true;
    document.getElementById('dateOfJoining').required = true;
  } else {
    memberFields.style.display = 'none';
    document.getElementById('email').required = false;
    document.getElementById('phone').required = false;
    document.getElementById('dateOfJoining').required = false;
  }
}

async function handleLogin(event) {
  event.preventDefault();

  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value.trim();
  const submitBtn = event.target.querySelector('button[type="submit"]');

  if (!username || !password) {
    alert('Please enter both username and password!');
    return;
  }

  try {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<div class="loading-spinner"></div> Logging in...';

    const response = await apiRequest('/login', {
      method: 'POST',
      body: JSON.stringify({
        username,
        password,
        type: currentAccountType
      })
    });

    currentUser = response.user;
    localStorage.setItem('currentUser', JSON.stringify(currentUser));

    console.log('✅ Login successful:', currentUser.username);

    // Clear form
    document.getElementById('loginUsername').value = '';
    document.getElementById('loginPassword').value = '';

    if (currentUser.type === 'admin') {
      showAdminDashboard();
    } else {
      showMemberDashboard();
    }
  } catch (error) {
    console.error('Login error:', error);
    alert('❌ ' + error.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Login';
  }
}

async function handleCreateAccount(event) {
  event.preventDefault();

  const username = document.getElementById('newUsername').value.trim();
  const password = document.getElementById('newPassword').value.trim();
  const submitBtn = event.target.querySelector('button[type="submit"]');

  if (!username || !password) {
    alert('Please fill in all required fields!');
    return;
  }

  const requestData = {
    username,
    password,
    type: currentAccountType
  };

  if (currentAccountType === 'member') {
    const email = document.getElementById('email').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const dateOfJoining = document.getElementById('dateOfJoining').value;

    if (!email || !phone || !dateOfJoining) {
      alert('Please fill in all member fields!');
      return;
    }

    requestData.email = email;
    requestData.phone = phone;
    requestData.dateOfJoining = dateOfJoining;
  }

  try {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<div class="loading-spinner"></div> Creating...';

    await apiRequest('/register', {
      method: 'POST',
      body: JSON.stringify(requestData)
    });

    alert('✅ Account created successfully! You can now login.');
    showMainLogin();

    // Clear form
    document.getElementById('createAccountForm').reset();
  } catch (error) {
    console.error('Registration error:', error);
    alert('❌ ' + error.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Create Account';
  }
}

// Dashboard Functions
function showAdminDashboard() {
  showPage('adminDashboard');
  document.getElementById('adminProfilePic').src = currentUser.profilePic;
  document.getElementById('adminUsername').textContent = currentUser.username;
  showAdminSection('dashboard');
}

function showMemberDashboard() {
  showPage('memberDashboard');
  document.getElementById('memberProfilePic').src = currentUser.profilePic;
  document.getElementById('memberUsername').textContent = currentUser.username;
  showMemberSection('dashboard');
}

function showAdminSection(section) {
  // Update active tab
  document.querySelectorAll('.nav-tab').forEach(tab => tab.classList.remove('active'));
  event?.target?.classList.add('active');

  const content = document.getElementById('adminContent');
  showLoading(content);

  switch(section) {
    case 'dashboard':
      showAdminDashboardContent();
      break;
    case 'batches':
      showAdminBatches();
      break;
    case 'members':
      showAdminMembers();
      break;
    case 'attendance':
      showAdminAttendance();
      break;
    case 'fees':
      showAdminFees();
      break;
    case 'chats':
      showAdminChats();
      break;
  }
}

async function showAdminDashboardContent() {
  try {
    const [users, batches] = await Promise.all([
      apiRequest('/users'),
      apiRequest('/batches')
    ]);

    const totalMembers = users.filter(u => u.type === 'member').length;
    const totalBatches = batches.length;
    const activeMembers = users.filter(u => u.type === 'member' && u.batchId).length;

    document.getElementById('adminContent').innerHTML = `
      <div class="mb-8">
        <h1 class="text-xl font-bold text-gray-800 mb-2">Admin Dashboard</h1>
        <p class="text-gray-600">Overview of your coaching institute</p>
      </div>

      <div class="stats-grid mb-8">
        <div class="stat-card">
          <div class="stat-number">${totalMembers}</div>
          <div class="stat-label">Total Members</div>
        </div>
        <div class="stat-card success">
          <div class="stat-number">${totalBatches}</div>
          <div class="stat-label">Active Batches</div>
        </div>
        <div class="stat-card warning">
          <div class="stat-number">${activeMembers}</div>
          <div class="stat-label">Enrolled Members</div>
        </div>
        <div class="stat-card info">
          <div class="stat-number">${totalMembers - activeMembers}</div>
          <div class="stat-label">Unenrolled Members</div>
        </div>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Quick Actions</h3>
          </div>
          <div class="grid grid-2" style="gap: 1rem;">
            <button class="btn btn--primary" onclick="showCreateBatchModal()">
              🎓 Create Batch
            </button>
            <button class="btn btn--success" onclick="showAdminSection('members')">
              👥 Manage Members
            </button>
            <button class="btn btn--info" onclick="showAdminSection('attendance')">
              📅 Take Attendance
            </button>
            <button class="btn btn--warning" onclick="showAdminSection('fees')">
              💰 Manage Fees
            </button>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Recent Activity</h3>
          </div>
          <div class="item-list">
            ${getRecentActivityHtml(users, batches)}
          </div>
        </div>
      </div>
    `;
  } catch (error) {
    console.error('Dashboard error:', error);
    document.getElementById('adminContent').innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">❌</div>
        <h3 class="text-lg font-semibold text-gray-700 mb-2">Error Loading Dashboard</h3>
        <p class="text-gray-500 mb-4">${error.message}</p>
        <button class="btn btn--primary" onclick="showAdminDashboardContent()">Retry</button>
      </div>
    `;
  }
}

function getRecentActivityHtml(users, batches) {
  const activities = [];

  // Add recent members
  users.filter(u => u.type === 'member').slice(-3).forEach(user => {
    activities.push({
      title: 'New Member Joined',
      description: `${user.username} created an account`,
      time: 'Recently'
    });
  });

  // Add recent batches
  batches.slice(-2).forEach(batch => {
    activities.push({
      title: 'Batch Created',
      description: `${batch.name} was created`,
      time: 'Recently'
    });
  });

  if (activities.length === 0) {
    return '<div class="text-center text-gray-500 p-6">No recent activity</div>';
  }

  return activities.slice(0, 5).map(activity => `
    <div class="item">
      <div class="item-info">
        <div>
          <div class="font-medium">${activity.title}</div>
          <div class="text-sm text-gray-500">${activity.description}</div>
        </div>
      </div>
      <div class="text-sm text-gray-400">${activity.time}</div>
    </div>
  `).join('');
}

async function showAdminBatches() {
  try {
    const batches = await apiRequest('/batches');
    const users = await apiRequest('/users');

    document.getElementById('adminContent').innerHTML = `
      <div class="mb-6">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div>
            <h2 class="text-xl font-bold text-gray-800 mb-2">Batch Management</h2>
            <p class="text-gray-600">Create and manage your coaching batches</p>
          </div>
          <button class="btn btn--primary" onclick="showCreateBatchModal()">
            ➕ Create New Batch
          </button>
        </div>
      </div>

      <div class="grid grid-3">
        ${batches.map(batch => {
          const memberCount = users.filter(u => u.batchId === batch.id && u.type === 'member').length;
          return `
            <div class="card" onclick="viewBatchDetails('${batch.id}')">
              <div class="card-header">
                <h3 class="card-title">${batch.name}</h3>
                <div class="text-sm text-gray-500">${memberCount} members</div>
              </div>
              <div>
                <div class="mb-4">
                  <div class="text-sm text-gray-600 mb-1">Start Date</div>
                  <div class="font-medium">${new Date(batch.startDate).toLocaleDateString()}</div>
                </div>
                ${batch.description ? `
                  <div class="mb-4">
                    <div class="text-sm text-gray-600 mb-1">Description</div>
                    <div class="text-sm">${batch.description}</div>
                  </div>
                ` : ''}
                <div class="item-actions">
                  <button class="btn btn--info" onclick="event.stopPropagation(); viewBatchMembers('${batch.id}')">
                    👥 Members
                  </button>
                  <button class="btn btn--success" onclick="event.stopPropagation(); openBatchChat('${batch.id}')">
                    💬 Chat
                  </button>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      ${batches.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state-icon">🎓</div>
          <h3 class="text-lg font-semibold text-gray-700 mb-2">No Batches Yet</h3>
          <p class="text-gray-500 mb-4">Create your first batch to get started</p>
          <button class="btn btn--primary" onclick="showCreateBatchModal()">
            Create First Batch
          </button>
        </div>
      ` : ''}
    `;
  } catch (error) {
    console.error('Batches error:', error);
    document.getElementById('adminContent').innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">❌</div>
        <h3 class="text-lg font-semibold text-gray-700 mb-2">Error Loading Batches</h3>
        <p class="text-gray-500 mb-4">${error.message}</p>
        <button class="btn btn--primary" onclick="showAdminBatches()">Retry</button>
      </div>
    `;
  }
}

function showCreateBatchModal() {
  const modalHtml = `
    <div class="modal show" id="createBatchModal">
      <div class="modal-overlay" onclick="closeCreateBatchModal()"></div>
      <div class="modal-content" style="width: 500px;">
        <div class="modal-header">
          <h3>🎓 Create New Batch</h3>
          <button class="btn-close" onclick="closeCreateBatchModal()">&times;</button>
        </div>
        <div class="p-6">
          <form onsubmit="handleCreateBatch(event)">
            <div class="form-group">
              <label class="form-label" for="batchName">Batch Name</label>
              <input type="text" id="batchName" class="form-control" required placeholder="e.g., Mathematics Foundation">
            </div>
            <div class="form-group">
              <label class="form-label" for="batchStartDate">Start Date</label>
              <input type="date" id="batchStartDate" class="form-control" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="batchDescription">Description (Optional)</label>
              <textarea id="batchDescription" class="form-control" rows="3" placeholder="Brief description of the batch"></textarea>
            </div>
            <div style="display: flex; gap: 1rem; justify-content: flex-end;">
              <button type="button" class="btn btn--secondary" onclick="closeCreateBatchModal()">Cancel</button>
              <button type="submit" class="btn btn--primary">Create Batch</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', modalHtml);

  // Set default date to today
  document.getElementById('batchStartDate').value = new Date().toISOString().split('T')[0];
}

function closeCreateBatchModal() {
  const modal = document.getElementById('createBatchModal');
  if (modal) {
    modal.remove();
  }
}

async function handleCreateBatch(event) {
  event.preventDefault();

  const name = document.getElementById('batchName').value.trim();
  const startDate = document.getElementById('batchStartDate').value;
  const description = document.getElementById('batchDescription').value.trim();
  const submitBtn = event.target.querySelector('button[type="submit"]');

  if (!name || !startDate) {
    alert('Please fill in all required fields!');
    return;
  }

  try {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<div class="loading-spinner"></div> Creating...';

    await apiRequest('/batches', {
      method: 'POST',
      body: JSON.stringify({
        name,
        startDate,
        description,
        createdBy: currentUser.id
      })
    });

    alert('✅ Batch created successfully!');
    closeCreateBatchModal();
    showAdminSection('batches');
  } catch (error) {
    console.error('Create batch error:', error);
    alert('❌ ' + error.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Create Batch';
  }
}

async function viewBatchMembers(batchId) {
  try {
    const [batches, users] = await Promise.all([
      apiRequest('/batches'),
      apiRequest('/users')
    ]);

    const batch = batches.find(b => b.id === batchId);
    const members = users.filter(u => u.batchId === batchId && u.type === 'member');

    document.getElementById('adminContent').innerHTML = `
      <div class="mb-6">
        <button class="btn btn--secondary mb-4" onclick="showAdminSection('batches')">← Back to Batches</button>
        <h2 class="text-xl font-bold text-gray-800 mb-2">${batch.name} - Members</h2>
        <p class="text-gray-600">${members.length} members enrolled</p>
      </div>

      <div class="item-list">
        ${members.map(member => `
          <div class="item">
            <div class="item-info">
              <img src="${member.profilePic}" class="profile-pic">
              <div>
                <div class="font-medium">${member.username}</div>
                <div class="text-sm text-gray-500">${member.email}</div>
                <div class="text-sm text-gray-400">Joined: ${new Date(member.dateOfJoining).toLocaleDateString()}</div>
              </div>
            </div>
            <div class="item-actions">
              <button class="btn btn--success" onclick="openAttendanceModal('${member.id}')">📅 Attendance</button>
              <button class="btn btn--warning" onclick="openFeeModal('${member.id}')">💰 Fees</button>
              <button class="btn btn--info" onclick="openPrivateChat('${member.id}')">💬 Chat</button>
            </div>
          </div>
        `).join('')}
      </div>

      ${members.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state-icon">👥</div>
          <h3 class="text-lg font-semibold text-gray-700 mb-2">No Members Yet</h3>
          <p class="text-gray-500">Members will appear here once they join this batch</p>
        </div>
      ` : ''}
    `;
  } catch (error) {
    console.error('View batch members error:', error);
    document.getElementById('adminContent').innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">❌</div>
        <h3 class="text-lg font-semibold text-gray-700 mb-2">Error Loading Members</h3>
        <p class="text-gray-500 mb-4">${error.message}</p>
        <button class="btn btn--primary" onclick="viewBatchMembers('${batchId}')">Retry</button>
      </div>
    `;
  }
}

async function showAdminMembers() {
  try {
    const [users, batches] = await Promise.all([
      apiRequest('/users'),
      apiRequest('/batches')
    ]);

    const members = users.filter(u => u.type === 'member');

    document.getElementById('adminContent').innerHTML = `
      <div class="mb-6">
        <h2 class="text-xl font-bold text-gray-800 mb-2">Member Management</h2>
        <p class="text-gray-600">Manage all institute members</p>
      </div>

      <div class="item-list">
        ${members.map(member => {
          const batch = member.batchId ? batches.find(b => b.id === member.batchId) : null;
          return `
            <div class="item">
              <div class="item-info">
                <img src="${member.profilePic}" class="profile-pic">
                <div>
                  <div class="font-medium">${member.username}</div>
                  <div class="text-sm text-gray-500">${member.email} • ${member.phone}</div>
                  <div class="text-sm text-gray-400">
                    ${batch ? `Batch: ${batch.name}` : 'Not enrolled in any batch'} • 
                    Joined: ${new Date(member.dateOfJoining).toLocaleDateString()}
                  </div>
                </div>
              </div>
              <div class="item-actions">
                <button class="btn btn--success" onclick="openAttendanceModal('${member.id}')">📅 Attendance</button>
                <button class="btn btn--warning" onclick="openFeeModal('${member.id}')">💰 Fees</button>
                <button class="btn btn--info" onclick="openPrivateChat('${member.id}')">💬 Chat</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      ${members.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state-icon">👥</div>
          <h3 class="text-lg font-semibold text-gray-700 mb-2">No Members Yet</h3>
          <p class="text-gray-500">Members will appear here once they create accounts</p>
        </div>
      ` : ''}
    `;
  } catch (error) {
    console.error('Members error:', error);
    document.getElementById('adminContent').innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">❌</div>
        <h3 class="text-lg font-semibold text-gray-700 mb-2">Error Loading Members</h3>
        <p class="text-gray-500 mb-4">${error.message}</p>
        <button class="btn btn--primary" onclick="showAdminMembers()">Retry</button>
      </div>
    `;
  }
}

async function showAdminAttendance() {
  try {
    const users = await apiRequest('/users');
    const members = users.filter(u => u.type === 'member');

    document.getElementById('adminContent').innerHTML = `
      <div class="mb-6">
        <h2 class="text-xl font-bold text-gray-800 mb-2">Attendance Management</h2>
        <p class="text-gray-600">Track and manage member attendance</p>
      </div>

      <div class="item-list">
        ${members.map(member => `
          <div class="item">
            <div class="item-info">
              <img src="${member.profilePic}" class="profile-pic">
              <div>
                <div class="font-medium">${member.username}</div>
                <div class="text-sm text-gray-500">${member.email}</div>
                <div class="text-sm text-gray-400">
                  Click to manage attendance
                </div>
              </div>
            </div>
            <div class="item-actions">
              <button class="btn btn--primary" onclick="openAttendanceModal('${member.id}')">
                📅 Take Attendance
              </button>
            </div>
          </div>
        `).join('')}
      </div>

      ${members.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state-icon">📅</div>
          <h3 class="text-lg font-semibold text-gray-700 mb-2">No Members to Track</h3>
          <p class="text-gray-500">Add members to start tracking attendance</p>
        </div>
      ` : ''}
    `;
  } catch (error) {
    console.error('Attendance error:', error);
    document.getElementById('adminContent').innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">❌</div>
        <h3 class="text-lg font-semibold text-gray-700 mb-2">Error Loading Attendance</h3>
        <p class="text-gray-500 mb-4">${error.message}</p>
        <button class="btn btn--primary" onclick="showAdminAttendance()">Retry</button>
      </div>
    `;
  }
}

async function showAdminFees() {
  try {
    const users = await apiRequest('/users');
    const members = users.filter(u => u.type === 'member');

    document.getElementById('adminContent').innerHTML = `
      <div class="mb-6">
        <h2 class="text-xl font-bold text-gray-800 mb-2">Fee Management</h2>
        <p class="text-gray-600">Manage member fee payments</p>
      </div>

      <div class="item-list">
        ${members.map(member => `
          <div class="item">
            <div class="item-info">
              <img src="${member.profilePic}" class="profile-pic">
              <div>
                <div class="font-medium">${member.username}</div>
                <div class="text-sm text-gray-500">${member.email}</div>
                <div class="text-sm text-gray-400">
                  Click to manage fees
                </div>
              </div>
            </div>
            <div class="item-actions">
              <button class="btn btn--primary" onclick="openFeeModal('${member.id}')">
                💰 Manage Fees
              </button>
            </div>
          </div>
        `).join('')}
      </div>

      ${members.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state-icon">💰</div>
          <h3 class="text-lg font-semibold text-gray-700 mb-2">No Members to Manage</h3>
          <p class="text-gray-500">Add members to start managing fees</p>
        </div>
      ` : ''}
    `;
  } catch (error) {
    console.error('Fees error:', error);
    document.getElementById('adminContent').innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">❌</div>
        <h3 class="text-lg font-semibold text-gray-700 mb-2">Error Loading Fees</h3>
        <p class="text-gray-500 mb-4">${error.message}</p>
        <button class="btn btn--primary" onclick="showAdminFees()">Retry</button>
      </div>
    `;
  }
}

async function showAdminChats() {
  try {
    const [users, batches] = await Promise.all([
      apiRequest('/users'),
      apiRequest('/batches')
    ]);

    const members = users.filter(u => u.type === 'member');

    document.getElementById('adminContent').innerHTML = `
      <div class="mb-6">
        <h2 class="text-xl font-bold text-gray-800 mb-2">Chat Management</h2>
        <p class="text-gray-600">Direct messaging with members and batch groups</p>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">💬 Direct Messages</h3>
          </div>
          <div class="item-list">
            ${members.map(member => `
              <div class="item" onclick="openPrivateChat('${member.id}')">
                <div class="item-info">
                  <img src="${member.profilePic}" class="profile-pic">
                  <div>
                    <div class="font-medium">${member.username}</div>
                    <div class="text-sm text-gray-500">Click to chat</div>
                  </div>
                </div>
                <div class="text-sm text-primary">💬</div>
              </div>
            `).join('')}
          </div>
          ${members.length === 0 ? `
            <div class="text-center text-gray-500 p-6">
              No members to chat with
            </div>
          ` : ''}
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">🎓 Batch Groups</h3>
          </div>
          <div class="item-list">
            ${batches.map(batch => {
              const memberCount = users.filter(u => u.batchId === batch.id && u.type === 'member').length;
              return `
                <div class="item" onclick="openBatchChat('${batch.id}')">
                  <div class="item-info">
                    <div>
                      <div class="font-medium">${batch.name}</div>
                      <div class="text-sm text-gray-500">${memberCount} members</div>
                    </div>
                  </div>
                  <div class="text-sm text-primary">💬</div>
                </div>
              `;
            }).join('')}
          </div>
          ${batches.length === 0 ? `
            <div class="text-center text-gray-500 p-6">
              No batch groups available
            </div>
          ` : ''}
        </div>
      </div>
    `;
  } catch (error) {
    console.error('Chats error:', error);
    document.getElementById('adminContent').innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">❌</div>
        <h3 class="text-lg font-semibold text-gray-700 mb-2">Error Loading Chats</h3>
        <p class="text-gray-500 mb-4">${error.message}</p>
        <button class="btn btn--primary" onclick="showAdminChats()">Retry</button>
      </div>
    `;
  }
}

// Member Dashboard Functions
function showMemberSection(section) {
  // Update active tab
  document.querySelectorAll('.nav-tab').forEach(tab => tab.classList.remove('active'));
  event?.target?.classList.add('active');

  const content = document.getElementById('memberContent');
  showLoading(content);

  switch(section) {
    case 'dashboard':
      showMemberDashboardContent();
      break;
    case 'batches':
      showMemberBatches();
      break;
    case 'profile':
      showMemberProfile();
      break;
    case 'chats':
      showMemberChats();
      break;
  }
}

async function showMemberDashboardContent() {
  try {
    const [users, batches, attendanceData, feeData] = await Promise.all([
      apiRequest('/users'),
      apiRequest('/batches'),
      apiRequest(`/attendance/${currentUser.id}`),
      apiRequest(`/fees/${currentUser.id}`)
    ]);

    const member = users.find(u => u.id === currentUser.id);
    const batch = member.batchId ? batches.find(b => b.id === member.batchId) : null;

    // Calculate stats
    const currentMonth = new Date().toISOString().slice(0, 7);
    const monthData = attendanceData[currentMonth] || {};
    const presentDays = Object.values(monthData).filter(d => d === true).length;
    const totalDays = Object.keys(monthData).length;
    const attendancePercent = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

    const unpaidMonths = Object.keys(feeData).filter(month => !feeData[month].paid).length;

    document.getElementById('memberContent').innerHTML = `
      <div class="mb-8">
        <h1 class="text-xl font-bold text-gray-800 mb-2">Welcome, ${member.username}! 👋</h1>
        <p class="text-gray-600">Your dashboard overview</p>
      </div>

      <div class="stats-grid mb-8">
        <div class="stat-card ${attendancePercent >= 75 ? 'success' : attendancePercent >= 50 ? 'warning' : ''}">
          <div class="stat-number">${attendancePercent}%</div>
          <div class="stat-label">Attendance Rate</div>
        </div>
        <div class="stat-card ${unpaidMonths === 0 ? 'success' : 'warning'}">
          <div class="stat-number">${unpaidMonths}</div>
          <div class="stat-label">Unpaid Months</div>
        </div>
        <div class="stat-card info">
          <div class="stat-number">${batch ? '1' : '0'}</div>
          <div class="stat-label">Active Batches</div>
        </div>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">📚 Current Batch</h3>
          </div>
          ${batch ? `
            <div>
              <div class="mb-4">
                <div class="font-semibold text-lg">${batch.name}</div>
                <div class="text-sm text-gray-500">Started: ${new Date(batch.startDate).toLocaleDateString()}</div>
              </div>
              <div class="item-actions">
                <button class="btn btn--info" onclick="showMemberSection('batches')">View Details</button>
                <button class="btn btn--primary" onclick="openBatchChat('${batch.id}')">💬 Group Chat</button>
              </div>
            </div>
          ` : `
            <div class="text-center p-6">
              <div class="text-gray-500 mb-4">You're not enrolled in any batch yet</div>
              <button class="btn btn--primary" onclick="showMemberSection('batches')">Browse Batches</button>
            </div>
          `}
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">📊 Quick Stats</h3>
          </div>
          <div>
            <div class="mb-4">
              <div class="text-sm text-gray-600 mb-1">This Month's Attendance</div>
              <div class="font-medium">${presentDays}/${totalDays} days (${attendancePercent}%)</div>
            </div>
            <div class="mb-4">
              <div class="text-sm text-gray-600 mb-1">Fee Status</div>
              <div class="font-medium ${unpaidMonths === 0 ? 'text-success' : 'text-danger'}">
                ${unpaidMonths === 0 ? 'All payments up to date' : `${unpaidMonths} pending payments`}
              </div>
            </div>
            <button class="btn btn--secondary" onclick="showMemberSection('profile')">
              View Full Profile
            </button>
          </div>
        </div>
      </div>
    `;
  } catch (error) {
    console.error('Member dashboard error:', error);
    document.getElementById('memberContent').innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">❌</div>
        <h3 class="text-lg font-semibold text-gray-700 mb-2">Error Loading Dashboard</h3>
        <p class="text-gray-500 mb-4">${error.message}</p>
        <button class="btn btn--primary" onclick="showMemberDashboardContent()">Retry</button>
      </div>
    `;
  }
}

async function showMemberBatches() {
  try {
    const [users, batches] = await Promise.all([
      apiRequest('/users'),
      apiRequest('/batches')
    ]);

    const member = users.find(u => u.id === currentUser.id);
    const currentBatch = member.batchId ? batches.find(b => b.id === member.batchId) : null;
    const availableBatches = batches.filter(b => b.id !== member.batchId);

    document.getElementById('memberContent').innerHTML = `
      <div class="mb-6">
        <h2 class="text-xl font-bold text-gray-800 mb-2">Batch Information</h2>
        <p class="text-gray-600">Your current and available batches</p>
      </div>

      ${currentBatch ? `
        <div class="card mb-6">
          <div class="card-header">
            <h3 class="card-title">📚 Current Batch</h3>
          </div>
          <div>
            <div class="mb-4">
              <div class="font-semibold text-lg">${currentBatch.name}</div>
              <div class="text-sm text-gray-500">Started: ${new Date(currentBatch.startDate).toLocaleDateString()}</div>
              ${currentBatch.description ? `<div class="text-sm text-gray-600 mt-2">${currentBatch.description}</div>` : ''}
            </div>

            <div class="mb-4">
              <h4 class="font-medium mb-2">Batch Members:</h4>
              <div class="grid grid-3">
                ${users.filter(u => u.batchId === currentBatch.id && u.type === 'member').map(batchMember => `
                  <div class="item" onclick="showMemberProfileModal('${batchMember.id}')">
                    <div class="item-info">
                      <img src="${batchMember.profilePic}" class="profile-pic">
                      <div>
                        <div class="font-medium">${batchMember.username}</div>
                        <div class="text-sm text-gray-500">Click to view</div>
                      </div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <div class="item-actions">
              <button class="btn btn--primary" onclick="openBatchChat('${currentBatch.id}')">
                💬 Group Chat
              </button>
              <button class="btn btn--secondary" onclick="showMemberSection('chats')">
                Chat with Members
              </button>
            </div>
          </div>
        </div>
      ` : ''}

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">🎓 ${currentBatch ? 'Other Available Batches' : 'Available Batches'}</h3>
        </div>
        <div class="grid grid-2">
          ${availableBatches.map(batch => {
            const memberCount = users.filter(u => u.batchId === batch.id && u.type === 'member').length;
            return `
              <div class="card">
                <div>
                  <div class="font-semibold mb-2">${batch.name}</div>
                  <div class="text-sm text-gray-500 mb-2">Start Date: ${new Date(batch.startDate).toLocaleDateString()}</div>
                  <div class="text-sm text-gray-500 mb-4">${memberCount} members enrolled</div>
                  ${batch.description ? `<div class="text-sm text-gray-600 mb-4">${batch.description}</div>` : ''}
                  <button class="btn btn--primary btn--full-width" onclick="joinBatch('${batch.id}')">
                    ${currentBatch ? 'Switch to this Batch' : 'Join Batch'}
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        ${availableBatches.length === 0 ? `
          <div class="text-center text-gray-500 p-6">
            ${currentBatch ? 'No other batches available' : 'No batches available at the moment'}
          </div>
        ` : ''}
      </div>
    `;
  } catch (error) {
    console.error('Member batches error:', error);
    document.getElementById('memberContent').innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">❌</div>
        <h3 class="text-lg font-semibold text-gray-700 mb-2">Error Loading Batches</h3>
        <p class="text-gray-500 mb-4">${error.message}</p>
        <button class="btn btn--primary" onclick="showMemberBatches()">Retry</button>
      </div>
    `;
  }
}

async function joinBatch(batchId) {
  try {
    const batches = await apiRequest('/batches');
    const batch = batches.find(b => b.id === batchId);

    const confirmMessage = currentUser.batchId ? 
      `Are you sure you want to switch to "${batch.name}"? You will be removed from your current batch.` :
      `Are you sure you want to join "${batch.name}"?`;

    if (confirm(confirmMessage)) {
      await apiRequest(`/batches/${batchId}/join`, {
        method: 'POST',
        body: JSON.stringify({ userId: currentUser.id })
      });

      // Update current user data
      currentUser.batchId = batchId;
      localStorage.setItem('currentUser', JSON.stringify(currentUser));

      alert(`✅ Successfully joined "${batch.name}"!`);
      showMemberSection('batches');
    }
  } catch (error) {
    console.error('Join batch error:', error);
    alert('❌ ' + error.message);
  }
}

// Continue with more member functions, chat functions, and modal functions...
// This is getting quite long, so I'll continue in the next part

console.log('✅ Coaching Institute Backend-Enabled System Loaded');