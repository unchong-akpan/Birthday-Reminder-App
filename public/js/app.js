// ═══════════════════════════════════════════════════════════
//  Birthday Reminder App - Frontend Logic
// ═══════════════════════════════════════════════════════════

const API_URL = '/api';

// ─── DOM Elements ───────────────────────────────────────────
const form = document.getElementById('addUserForm');
const usernameInput = document.getElementById('username');
const emailInput = document.getElementById('email');
const dobInput = document.getElementById('dob');
const btnSubmit = document.getElementById('btnSubmit');
const usersList = document.getElementById('usersList');
const emptyState = document.getElementById('emptyState');
const userCountEl = document.getElementById('userCount');
const searchInput = document.getElementById('searchInput');
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toastMessage');
const toastIcon = document.getElementById('toastIcon');
const btnCheckBirthdays = document.getElementById('btnCheckBirthdays');
const previewModal = document.getElementById('previewModal');
const previewFrame = document.getElementById('previewFrame');
const closeModalBtn = document.getElementById('closeModal');
const statTotal = document.getElementById('statTotal');
const statThisMonth = document.getElementById('statThisMonth');
const statNextBirthday = document.getElementById('statNextBirthday');
const upcomingList = document.getElementById('upcomingList');

// Edit Modal Elements
const editModal = document.getElementById('editModal');
const closeEditModalBtn = document.getElementById('closeEditModal');
const editUserForm = document.getElementById('editUserForm');
const editUserId = document.getElementById('editUserId');
const editUsername = document.getElementById('editUsername');
const editEmail = document.getElementById('editEmail');
const editDob = document.getElementById('editDob');
const btnEditSubmit = document.getElementById('btnEditSubmit');

let allUsers = [];

// ─── Initialize ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  createParticles();
  loadUsers();
  setupEventListeners();
});

// ─── Background Particles ───────────────────────────────────
function createParticles() {
  const container = document.getElementById('bgParticles');
  const colors = ['#f093fb', '#f5576c', '#ffd93d', '#60a5fa', '#2dd4bf', '#a855f7'];

  for (let i = 0; i < 25; i++) {
    const particle = document.createElement('div');
    particle.classList.add('particle');
    const size = Math.random() * 4 + 2;
    const color = colors[Math.floor(Math.random() * colors.length)];
    particle.style.cssText = `
      width: ${size}px; height: ${size}px;
      background: ${color};
      left: ${Math.random() * 100}%;
      animation-duration: ${Math.random() * 15 + 10}s;
      animation-delay: ${Math.random() * 10}s;
    `;
    container.appendChild(particle);
  }
}

// ─── Event Listeners ────────────────────────────────────────
function setupEventListeners() {
  form.addEventListener('submit', handleSubmit);
  if (editUserForm) {
    editUserForm.addEventListener('submit', handleEditSubmit);
    if (btnEditSubmit) {
      btnEditSubmit.addEventListener('click', (e) => {
        // Fallback in case submit event is not firing
        if (editUserForm.checkValidity()) {
          handleEditSubmit(e);
        }
      });
    }
  }
  searchInput.addEventListener('input', handleSearch);
  btnCheckBirthdays.addEventListener('click', handleCheckBirthdays);

  // Modal controls
  closeModalBtn.addEventListener('click', closePreviewModal);
  previewModal.addEventListener('click', (e) => {
    if (e.target === previewModal) closePreviewModal();
  });
  
  if (editModal && closeEditModalBtn) {
    closeEditModalBtn.addEventListener('click', closeEditModal);
    editModal.addEventListener('click', (e) => {
      if (e.target === editModal) closeEditModal();
    });
  }
  
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closePreviewModal();
      if (editModal) closeEditModal();
    }
  });

  // Clear errors on input
  [usernameInput, emailInput, dobInput, editUsername, editEmail, editDob].forEach(input => {
    if (!input) return;
    input.addEventListener('input', () => {
      input.classList.remove('error');
      const errorEl = document.getElementById(input.id + 'Error');
      if (errorEl) { errorEl.textContent = ''; errorEl.classList.remove('visible'); }
    });
  });
}

// ─── Load Users ─────────────────────────────────────────────
async function loadUsers() {
  try {
    const res = await fetch(`${API_URL}/users`);
    const data = await res.json();
    if (data.success) {
      allUsers = data.data;
      renderUsers(allUsers);
      updateDashboardStats(allUsers);
    }
  } catch (err) {
    showToast('Failed to load contacts', 'error');
  }
}

// ─── Render Users ───────────────────────────────────────────
function renderUsers(users) {
  userCountEl.textContent = allUsers.length;

  if (users.length === 0) {
    usersList.innerHTML = '';
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.innerHTML = `
      <div class="empty-icon">📭</div>
      <p>${allUsers.length === 0 ? 'No contacts yet' : 'No matches found'}</p>
      <span>${allUsers.length === 0 ? 'Add your first birthday contact!' : 'Try a different search term'}</span>
    `;
    usersList.appendChild(empty);
    return;
  }

  usersList.innerHTML = '';
  users.forEach((user, index) => {
    const item = document.createElement('div');
    item.className = 'user-item';
    item.style.animationDelay = `${index * 0.05}s`;

    const initials = user.username.split(' ').map(n => n[0]).join('').slice(0, 2);
    const dob = new Date(user.date_of_birth + 'T00:00:00');
    const formattedDate = dob.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const isToday = isBirthdayToday(user.date_of_birth);

    item.innerHTML = `
      <div class="user-avatar">${initials}</div>
      <div class="user-info">
        <div class="user-name">${escapeHTML(user.username)}</div>
        <div class="user-email">${escapeHTML(user.email)}</div>
      </div>
      <div class="user-dob">
        <div class="dob-label">Birthday</div>
        <div class="dob-date">${formattedDate}</div>
        ${isToday ? '<div class="is-today">🎂 TODAY!</div>' : ''}
      </div>
      <div class="user-actions">
        <button class="btn-preview" onclick="openPreviewModal(${user.id})" title="Preview birthday email">👁️</button>
        <button class="btn-edit" onclick="openEditModal(${user.id})" title="Edit contact">✏️</button>
        <button class="btn-delete" onclick="deleteUser(${user.id})" title="Remove contact">🗑️</button>
      </div>
    `;
    usersList.appendChild(item);
  });
}

// ─── Update Dashboard Stats ──────────────────────────────────
function updateDashboardStats(users) {
  if (!statTotal) return; // Prevent errors if elements aren't loaded
  
  statTotal.textContent = users.length;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Normalize today for comparison
  const currentMonth = today.getMonth();
  
  // Count this month
  const thisMonthCount = users.filter(u => {
    const dob = new Date(u.date_of_birth + 'T00:00:00');
    return dob.getMonth() === currentMonth;
  }).length;
  statThisMonth.textContent = thisMonthCount;
  
  // Find next birthday and upcoming list
  let upcoming = users.map(u => {
    const dob = new Date(u.date_of_birth + 'T00:00:00');
    let nextBday = new Date(today.getFullYear(), dob.getMonth(), dob.getDate());
    
    // If it already passed this year, it's next year
    // Wait, if it's today, we don't push it to next year
    if (nextBday < today) {
      nextBday.setFullYear(today.getFullYear() + 1);
    }
    
    // Calculate days away
    const diffTime = nextBday - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return { ...u, diffDays, nextBday };
  });
  
  upcoming.sort((a, b) => a.diffDays - b.diffDays);
  
  if (upcoming.length > 0) {
    const next = upcoming[0];
    statNextBirthday.textContent = next.diffDays === 0 ? "Today!" : `in ${next.diffDays} day${next.diffDays === 1 ? '' : 's'}`;
    
    // Render upcoming widget (top 3)
    upcomingList.innerHTML = '';
    upcoming.slice(0, 3).forEach(u => {
      const item = document.createElement('div');
      item.className = 'upcoming-item';
      
      const formattedDate = u.nextBday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const daysText = u.diffDays === 0 ? '<span style="color:var(--accent-coral);font-weight:800;">TODAY!</span>' : `in ${u.diffDays}d`;
      
      item.innerHTML = `
        <div class="upcoming-name">${escapeHTML(u.username)}</div>
        <div style="text-align:right;">
          <div class="upcoming-date">${formattedDate}</div>
          <div class="upcoming-days">${daysText}</div>
        </div>
      `;
      upcomingList.appendChild(item);
    });
  } else {
    statNextBirthday.textContent = "None";
    upcomingList.innerHTML = '<div class="empty-state-small">No upcoming birthdays</div>';
  }
}

// ─── Handle Form Submit ─────────────────────────────────────
async function handleSubmit(e) {
  e.preventDefault();

  // Validate
  let valid = true;
  if (!usernameInput.value.trim()) {
    showFieldError('username', 'Name is required');
    valid = false;
  }
  if (!emailInput.value.trim()) {
    showFieldError('email', 'Email is required');
    valid = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value)) {
    showFieldError('email', 'Enter a valid email address');
    valid = false;
  }
  if (!dobInput.value) {
    showFieldError('dob', 'Date of birth is required');
    valid = false;
  }
  if (!valid) return;

  // Show loading
  btnSubmit.classList.add('loading');
  btnSubmit.disabled = true;

  try {
    const res = await fetch(`${API_URL}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: usernameInput.value.trim(),
        email: emailInput.value.trim(),
        date_of_birth: dobInput.value,
      }),
    });
    const data = await res.json();

    if (data.success) {
      showToast(data.message, 'success');
      form.reset();
      await loadUsers();
    } else {
      showToast(data.message, 'error');
      if (data.message.includes('email')) {
        showFieldError('email', data.message);
      }
    }
  } catch (err) {
    showToast('Something went wrong. Please try again.', 'error');
  } finally {
    btnSubmit.classList.remove('loading');
    btnSubmit.disabled = false;
  }
}

// ─── Handle Edit Submit ─────────────────────────────────────
async function handleEditSubmit(e) {
  if (e) e.preventDefault();
  
  console.log("Saving changes...", {
    id: editUserId.value,
    name: editUsername.value,
    email: editEmail.value,
    dob: editDob.value
  });

  // Validate
  let valid = true;
  if (!editUsername.value.trim()) {
    showFieldError('editUsername', 'Name is required');
    valid = false;
  }
  if (!editEmail.value.trim()) {
    showFieldError('editEmail', 'Email is required');
    valid = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editEmail.value)) {
    showFieldError('editEmail', 'Enter a valid email address');
    valid = false;
  }
  if (!editDob.value) {
    showFieldError('editDob', 'Date of birth is required');
    valid = false;
  }
  if (!valid) return;

  // Show loading
  btnEditSubmit.classList.add('loading');
  btnEditSubmit.disabled = true;

  try {
    const res = await fetch(`${API_URL}/users/${editUserId.value}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: editUsername.value.trim(),
        email: editEmail.value.trim(),
        date_of_birth: editDob.value,
      }),
    });
    const data = await res.json();

    if (data.success) {
      showToast(data.message, 'success');
      closeEditModal();
      await loadUsers();
    } else {
      showToast(data.message, 'error');
      if (data.message.includes('email')) {
        showFieldError('editEmail', data.message);
      }
    }
  } catch (err) {
    showToast('Something went wrong. Please try again.', 'error');
  } finally {
    btnEditSubmit.classList.remove('loading');
    btnEditSubmit.disabled = false;
  }
}

// ─── Delete User ────────────────────────────────────────────
async function deleteUser(id) {
  if (!confirm('Remove this contact?')) return;

  try {
    const res = await fetch(`${API_URL}/users/${id}`, { method: 'DELETE' });
    const data = await res.json();

    if (data.success) {
      showToast('Contact removed 👋', 'success');
      await loadUsers();
    } else {
      showToast(data.message, 'error');
    }
  } catch (err) {
    showToast('Failed to remove contact', 'error');
  }
}

// ─── Search ─────────────────────────────────────────────────
function handleSearch() {
  const query = searchInput.value.toLowerCase().trim();
  if (!query) {
    renderUsers(allUsers);
    return;
  }
  const filtered = allUsers.filter(u =>
    u.username.toLowerCase().includes(query) ||
    u.email.toLowerCase().includes(query)
  );
  renderUsers(filtered);
}

// ─── Check Birthdays Button ─────────────────────────────────
async function handleCheckBirthdays() {
  btnCheckBirthdays.disabled = true;
  btnCheckBirthdays.style.opacity = '0.5';

  try {
    const res = await fetch(`${API_URL}/check-birthdays`, { method: 'POST' });
    const data = await res.json();
    showToast(data.message, data.success ? 'success' : 'error');
  } catch (err) {
    showToast('Failed to run birthday check', 'error');
  } finally {
    btnCheckBirthdays.disabled = false;
    btnCheckBirthdays.style.opacity = '1';
  }
}

// ─── Helpers ────────────────────────────────────────────────
function isBirthdayToday(dateStr) {
  const today = new Date();
  const dob = new Date(dateStr + 'T00:00:00');
  return dob.getMonth() === today.getMonth() && dob.getDate() === today.getDate();
}

function showFieldError(fieldId, message) {
  const input = document.getElementById(fieldId);
  const errorEl = document.getElementById(fieldId + 'Error');
  input.classList.add('error');
  if (errorEl) {
    errorEl.textContent = message;
    errorEl.classList.add('visible');
  }
}

function showToast(message, type = 'success') {
  toastMessage.textContent = message;
  toastIcon.textContent = type === 'success' ? '✅' : '❌';
  toast.className = 'toast show' + (type === 'error' ? ' error' : '');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    toast.className = 'toast';
  }, 3500);
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ─── Email Preview & Edit Modals ────────────────────────────────────
function openPreviewModal(userId) {
  previewFrame.src = `${API_URL}/email-preview/${userId}`;
  previewModal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closePreviewModal() {
  previewModal.classList.remove('active');
  previewFrame.src = '';
  document.body.style.overflow = '';
}

function openEditModal(userId) {
  const user = allUsers.find(u => u.id === userId);
  if (!user) return;
  
  editUserId.value = user.id;
  editUsername.value = user.username;
  editEmail.value = user.email;
  editDob.value = user.date_of_birth;
  
  // Clear any existing errors
  ['editUsername', 'editEmail', 'editDob'].forEach(id => {
    document.getElementById(id).classList.remove('error');
    const errorEl = document.getElementById(id + 'Error');
    if (errorEl) { errorEl.textContent = ''; errorEl.classList.remove('visible'); }
  });

  editModal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeEditModal() {
  editModal.classList.remove('active');
  editUserForm.reset();
  document.body.style.overflow = '';
}
