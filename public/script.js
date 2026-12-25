'use strict';

// Application state
const state = {
  students: [],
  page: 1,
  limit: 10,
  totalRecords: 0,
  totalPages: 0,
  search: '',
  branch: '',
  year: '',
  sort: 'recent',
  editingId: null,
  deletingStudent: null,
  readOnlyDemo: false,
  isSaving: false,
  isDeleting: false,
};

// DOM references
const elements = {
  demoBadge: document.getElementById('demoBadge'),
  connectionBanner: document.getElementById('connectionBanner'),
  connectionBannerMessage: document.getElementById('connectionBannerMessage'),
  retryConnectionBtn: document.getElementById('retryConnectionBtn'),

  statTotalStudents: document.getElementById('statTotalStudents'),
  statTotalDepartments: document.getElementById('statTotalDepartments'),
  statAcademicYears: document.getElementById('statAcademicYears'),

  addStudentBtn: document.getElementById('addStudentBtn'),
  emptyAddBtn: document.getElementById('emptyAddBtn'),
  searchInput: document.getElementById('searchInput'),
  branchFilter: document.getElementById('branchFilter'),
  yearFilter: document.getElementById('yearFilter'),
  sortSelect: document.getElementById('sortSelect'),
  clearFiltersBtn: document.getElementById('clearFiltersBtn'),
  noResultsClearBtn: document.getElementById('noResultsClearBtn'),

  loadingState: document.getElementById('loadingState'),
  emptyDatabaseState: document.getElementById('emptyDatabaseState'),
  noResultsState: document.getElementById('noResultsState'),
  tableWrapper: document.getElementById('tableWrapper'),
  studentTableBody: document.getElementById('studentTableBody'),

  paginationBar: document.getElementById('paginationBar'),
  recordCountText: document.getElementById('recordCountText'),
  prevPageBtn: document.getElementById('prevPageBtn'),
  nextPageBtn: document.getElementById('nextPageBtn'),
  pageNumbers: document.getElementById('pageNumbers'),

  studentModalBackdrop: document.getElementById('studentModalBackdrop'),
  modalTitle: document.getElementById('modalTitle'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  cancelModalBtn: document.getElementById('cancelModalBtn'),
  studentForm: document.getElementById('studentForm'),
  formErrorBanner: document.getElementById('formErrorBanner'),
  saveStudentBtn: document.getElementById('saveStudentBtn'),

  nameInput: document.getElementById('nameInput'),
  rollNoInput: document.getElementById('rollNoInput'),
  emailInput: document.getElementById('emailInput'),
  phoneInput: document.getElementById('phoneInput'),
  branchInput: document.getElementById('branchInput'),
  yearInput: document.getElementById('yearInput'),
  cgpaInput: document.getElementById('cgpaInput'),

  nameError: document.getElementById('nameError'),
  rollNoError: document.getElementById('rollNoError'),
  emailError: document.getElementById('emailError'),
  phoneError: document.getElementById('phoneError'),
  branchError: document.getElementById('branchError'),
  yearError: document.getElementById('yearError'),
  cgpaError: document.getElementById('cgpaError'),

  deleteModalBackdrop: document.getElementById('deleteModalBackdrop'),
  closeDeleteModalBtn: document.getElementById('closeDeleteModalBtn'),
  cancelDeleteBtn: document.getElementById('cancelDeleteBtn'),
  confirmDeleteBtn: document.getElementById('confirmDeleteBtn'),
  deleteConfirmText: document.getElementById('deleteConfirmText'),

  toastContainer: document.getElementById('toastContainer'),
};

let searchDebounceTimer = null;

/**
 * Wrapper around Fetch API that parses JSON and surfaces clear error messages.
 */
async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const error = new Error(
      (payload && payload.message) || `Request failed (${response.status})`
    );
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}

/**
 * Display a temporary toast notification.
 */
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  const textSpan = document.createElement('span');
  textSpan.textContent = message;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'toast-close';
  closeBtn.setAttribute('aria-label', 'Dismiss notification');
  closeBtn.textContent = '×';
  closeBtn.addEventListener('click', () => toast.remove());

  toast.appendChild(textSpan);
  toast.appendChild(closeBtn);
  elements.toastContainer.appendChild(toast);

  setTimeout(() => {
    if (toast.parentNode) {
      toast.remove();
    }
  }, 4000);
}

function setConnectionError(message) {
  if (!message) {
    elements.connectionBanner.classList.add('hidden');
    return;
  }
  elements.connectionBannerMessage.textContent = message;
  elements.connectionBanner.classList.remove('hidden');
}

function setLoading(isLoading) {
  if (isLoading) {
    elements.loadingState.classList.remove('hidden');
    elements.tableWrapper.classList.add('hidden');
    elements.emptyDatabaseState.classList.add('hidden');
    elements.noResultsState.classList.add('hidden');
    elements.paginationBar.classList.add('hidden');
  } else {
    elements.loadingState.classList.add('hidden');
  }
}

function hasActiveFilters() {
  return Boolean(state.search.trim() || state.branch || state.year);
}

/**
 * Fetch health state to verify server/database status and optional read-only mode.
 */
async function loadHealth() {
  try {
    const result = await apiRequest('/api/health');
    state.readOnlyDemo = Boolean(result.readOnlyDemo);

    if (state.readOnlyDemo) {
      elements.demoBadge.textContent = 'Portfolio Demo • Read-Only';
      elements.addStudentBtn.disabled = true;
      elements.emptyAddBtn.disabled = true;
    } else {
      elements.demoBadge.textContent = 'Portfolio Demo';
      elements.addStudentBtn.disabled = false;
      elements.emptyAddBtn.disabled = false;
    }

    if (result.database !== 'connected') {
      setConnectionError('Database is not connected. Please verify your MongoDB Atlas connection.');
    } else {
      setConnectionError('');
    }
  } catch (err) {
    setConnectionError(err.message || 'Unable to reach the StudentHub server.');
  }
}

/**
 * Load dynamic summary counts from the database.
 */
async function loadStats() {
  try {
    const result = await apiRequest('/api/stats');
    const stats = result.data || {};
    elements.statTotalStudents.textContent = String(stats.totalStudents ?? 0);
    elements.statTotalDepartments.textContent = String(stats.totalDepartments ?? 0);
    elements.statAcademicYears.textContent = String(stats.academicYears ?? 0);
  } catch {
    elements.statTotalStudents.textContent = '—';
    elements.statTotalDepartments.textContent = '—';
    elements.statAcademicYears.textContent = '—';
  }
}

/**
 * Load paginated, filtered, sorted student records from the backend.
 */
async function loadStudents() {
  setLoading(true);

  const params = new URLSearchParams({
    page: String(state.page),
    limit: String(state.limit),
    sort: state.sort,
  });

  if (state.search.trim()) {
    params.set('search', state.search.trim());
  }
  if (state.branch) {
    params.set('branch', state.branch);
  }
  if (state.year) {
    params.set('year', state.year);
  }

  try {
    const result = await apiRequest(`/api/students?${params.toString()}`);
    state.students = result.data || [];
    state.totalRecords = result.pagination?.totalRecords ?? 0;
    state.totalPages = result.pagination?.totalPages ?? 0;
    state.page = result.pagination?.currentPage ?? 1;

    setConnectionError('');
    renderStudents();
    renderPagination();
  } catch (err) {
    setLoading(false);
    setConnectionError(err.message || 'Failed to load student records from the database.');
    showToast(err.message || 'Failed to load students.', 'error');
  }
}

async function refreshDashboard() {
  await Promise.all([loadStats(), loadStudents()]);
}

/**
 * Build a clean SVG icon element for table action buttons.
 */
function createActionIcon(type) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.width = '14px';
  svg.style.height = '14px';

  if (type === 'edit') {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7');
    const path2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path2.setAttribute('d', 'M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z');
    svg.appendChild(path);
    svg.appendChild(path2);
  } else {
    const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    poly.setAttribute('points', '3 6 5 6 21 6');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6');
    const path2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path2.setAttribute('d', 'M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2');
    svg.appendChild(poly);
    svg.appendChild(path);
    svg.appendChild(path2);
  }

  return svg;
}

/**
 * Render table rows safely using DOM APIs (textContent) to prevent XSS.
 */
function renderStudents() {
  setLoading(false);
  elements.studentTableBody.textContent = '';

  if (state.students.length === 0) {
    elements.tableWrapper.classList.add('hidden');
    elements.paginationBar.classList.add('hidden');

    if (hasActiveFilters()) {
      elements.noResultsState.classList.remove('hidden');
      elements.emptyDatabaseState.classList.add('hidden');
    } else {
      elements.emptyDatabaseState.classList.remove('hidden');
      elements.noResultsState.classList.add('hidden');
    }
    return;
  }

  elements.emptyDatabaseState.classList.add('hidden');
  elements.noResultsState.classList.add('hidden');
  elements.tableWrapper.classList.remove('hidden');
  elements.paginationBar.classList.remove('hidden');

  for (const student of state.students) {
    const row = document.createElement('tr');

    const rollTd = document.createElement('td');
    rollTd.className = 'roll-cell';
    rollTd.textContent = student.rollNo;

    const nameTd = document.createElement('td');
    nameTd.className = 'name-cell';
    nameTd.textContent = student.name;

    const emailTd = document.createElement('td');
    emailTd.className = 'email-cell';
    emailTd.textContent = student.email;

    const branchTd = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = `branch-badge branch-${String(student.branch).toLowerCase()}`;
    badge.textContent = student.branch;
    branchTd.appendChild(badge);

    const yearTd = document.createElement('td');
    yearTd.textContent = `Year ${student.year}`;

    const cgpaTd = document.createElement('td');
    cgpaTd.className = 'cgpa-cell';
    cgpaTd.textContent = Number(student.cgpa).toFixed(2);

    const actionsTd = document.createElement('td');
    actionsTd.className = 'actions-col';

    const actionWrap = document.createElement('div');
    actionWrap.className = 'row-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'action-btn';
    editBtn.disabled = state.readOnlyDemo;
    editBtn.appendChild(createActionIcon('edit'));
    editBtn.appendChild(document.createTextNode('Edit'));
    editBtn.addEventListener('click', () => openEditModal(student._id));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'action-btn action-btn-delete';
    deleteBtn.disabled = state.readOnlyDemo;
    deleteBtn.appendChild(createActionIcon('delete'));
    deleteBtn.appendChild(document.createTextNode('Delete'));
    deleteBtn.addEventListener('click', () => openDeleteModal(student));

    actionWrap.appendChild(editBtn);
    actionWrap.appendChild(deleteBtn);
    actionsTd.appendChild(actionWrap);

    row.appendChild(rollTd);
    row.appendChild(nameTd);
    row.appendChild(emailTd);
    row.appendChild(branchTd);
    row.appendChild(yearTd);
    row.appendChild(cgpaTd);
    row.appendChild(actionsTd);

    elements.studentTableBody.appendChild(row);
  }
}

function renderPagination() {
  const total = state.totalRecords;
  const start = total === 0 ? 0 : (state.page - 1) * state.limit + 1;
  const end = Math.min(state.page * state.limit, total);

  elements.recordCountText.textContent = `Showing ${start}–${end} of ${total} student${
    total === 1 ? '' : 's'
  }`;

  elements.prevPageBtn.disabled = state.page <= 1;
  elements.nextPageBtn.disabled = state.page >= state.totalPages || state.totalPages === 0;

  elements.pageNumbers.textContent = '';
  for (let p = 1; p <= state.totalPages; p += 1) {
    const pageBtn = document.createElement('button');
    pageBtn.type = 'button';
    pageBtn.className = p === state.page ? 'page-btn active' : 'page-btn';
    pageBtn.textContent = String(p);
    pageBtn.addEventListener('click', () => {
      if (p !== state.page) {
        state.page = p;
        loadStudents();
      }
    });
    elements.pageNumbers.appendChild(pageBtn);
  }
}

/**
 * Form validation helpers
 */
function clearFormErrors() {
  elements.formErrorBanner.classList.add('hidden');
  elements.formErrorBanner.textContent = '';

  const pairs = [
    [elements.nameInput, elements.nameError],
    [elements.rollNoInput, elements.rollNoError],
    [elements.emailInput, elements.emailError],
    [elements.phoneInput, elements.phoneError],
    [elements.branchInput, elements.branchError],
    [elements.yearInput, elements.yearError],
    [elements.cgpaInput, elements.cgpaError],
  ];

  for (const [input, errorEl] of pairs) {
    input.classList.remove('input-error');
    errorEl.textContent = '';
  }
}

function setFieldError(inputEl, errorEl, message) {
  inputEl.classList.add('input-error');
  errorEl.textContent = message;
}

function validateFormValues(values) {
  let valid = true;

  if (!values.name || values.name.length < 2) {
    setFieldError(elements.nameInput, elements.nameError, 'Enter a valid full name (at least 2 characters).');
    valid = false;
  }

  if (!values.rollNo || !/^[A-Za-z0-9_-]{2,30}$/.test(values.rollNo)) {
    setFieldError(
      elements.rollNoInput,
      elements.rollNoError,
      'Roll number must be 2–30 letters, numbers, hyphens, or underscores.'
    );
    valid = false;
  }

  if (!values.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    setFieldError(elements.emailInput, elements.emailError, 'Enter a valid email address.');
    valid = false;
  }

  if (values.phone && !/^[+\d\s()-]{7,20}$/.test(values.phone)) {
    setFieldError(
      elements.phoneInput,
      elements.phoneError,
      'Phone number must be 7–20 valid characters.'
    );
    valid = false;
  }

  if (!values.branch) {
    setFieldError(elements.branchInput, elements.branchError, 'Please select a department.');
    valid = false;
  }

  const parsedYear = Number(values.year);
  if (!Number.isInteger(parsedYear) || parsedYear < 1 || parsedYear > 4) {
    setFieldError(elements.yearInput, elements.yearError, 'Select an academic year between 1 and 4.');
    valid = false;
  }

  const parsedCgpa = Number(values.cgpa);
  if (values.cgpa === '' || Number.isNaN(parsedCgpa) || parsedCgpa < 0 || parsedCgpa > 10) {
    setFieldError(elements.cgpaInput, elements.cgpaError, 'CGPA must be a number between 0 and 10.');
    valid = false;
  }

  return valid;
}

function openAddModal() {
  state.editingId = null;
  elements.modalTitle.textContent = 'Add Student';
  elements.saveStudentBtn.textContent = 'Save Student';
  elements.studentForm.reset();
  clearFormErrors();
  elements.studentModalBackdrop.classList.remove('hidden');
  elements.nameInput.focus();
}

async function openEditModal(studentId) {
  state.editingId = studentId;
  elements.modalTitle.textContent = 'Edit Student';
  elements.saveStudentBtn.textContent = 'Save Changes';
  elements.studentForm.reset();
  clearFormErrors();
  elements.studentModalBackdrop.classList.remove('hidden');

  try {
    const result = await apiRequest(`/api/students/${studentId}`);
    const student = result.data;

    elements.nameInput.value = student.name || '';
    elements.rollNoInput.value = student.rollNo || '';
    elements.emailInput.value = student.email || '';
    elements.phoneInput.value = student.phone || '';
    elements.branchInput.value = student.branch || '';
    elements.yearInput.value = String(student.year ?? '');
    elements.cgpaInput.value = String(student.cgpa ?? '');
    elements.nameInput.focus();
  } catch (err) {
    closeStudentModal();
    showToast(err.message || 'Unable to load student details.', 'error');
  }
}

function closeStudentModal() {
  elements.studentModalBackdrop.classList.add('hidden');
  elements.studentForm.reset();
  clearFormErrors();
  state.editingId = null;
}

function openDeleteModal(student) {
  state.deletingStudent = student;
  elements.deleteConfirmText.textContent = `Are you sure you want to delete ${student.name} (${student.rollNo})?`;
  elements.deleteModalBackdrop.classList.remove('hidden');
  elements.cancelDeleteBtn.focus();
}

function closeDeleteModal() {
  elements.deleteModalBackdrop.classList.add('hidden');
  state.deletingStudent = null;
}

async function handleFormSubmit(event) {
  event.preventDefault();
  if (state.isSaving) return;

  clearFormErrors();

  const values = {
    name: elements.nameInput.value.trim(),
    rollNo: elements.rollNoInput.value.trim().toUpperCase(),
    email: elements.emailInput.value.trim().toLowerCase(),
    phone: elements.phoneInput.value.trim(),
    branch: elements.branchInput.value,
    year: elements.yearInput.value,
    cgpa: elements.cgpaInput.value.trim(),
  };

  if (!validateFormValues(values)) {
    return;
  }

  const payload = {
    ...values,
    year: Number(values.year),
    cgpa: Number(values.cgpa),
  };

  state.isSaving = true;
  elements.saveStudentBtn.disabled = true;
  elements.saveStudentBtn.textContent = 'Saving...';

  try {
    const isEditing = Boolean(state.editingId);
    const endpoint = isEditing ? `/api/students/${state.editingId}` : '/api/students';
    const method = isEditing ? 'PUT' : 'POST';

    const result = await apiRequest(endpoint, {
      method,
      body: JSON.stringify(payload),
    });

    closeStudentModal();
    showToast(result.message || (isEditing ? 'Student updated.' : 'Student created.'));

    if (!isEditing) {
      state.page = 1;
    }
    await refreshDashboard();
  } catch (err) {
    if (err.status === 409) {
      setFieldError(elements.rollNoInput, elements.rollNoError, err.message);
    }
    elements.formErrorBanner.textContent = err.message || 'Unable to save student record.';
    elements.formErrorBanner.classList.remove('hidden');
  } finally {
    state.isSaving = false;
    elements.saveStudentBtn.disabled = false;
    elements.saveStudentBtn.textContent = state.editingId ? 'Save Changes' : 'Save Student';
  }
}

async function handleDeleteConfirm() {
  if (!state.deletingStudent || state.isDeleting) return;

  const target = state.deletingStudent;
  state.isDeleting = true;
  elements.confirmDeleteBtn.disabled = true;
  elements.confirmDeleteBtn.textContent = 'Deleting...';

  try {
    const result = await apiRequest(`/api/students/${target._id}`, {
      method: 'DELETE',
    });

    closeDeleteModal();
    showToast(result.message || 'Student deleted successfully.');

    if (state.students.length === 1 && state.page > 1) {
      state.page -= 1;
    }
    await refreshDashboard();
  } catch (err) {
    showToast(err.message || 'Unable to delete student.', 'error');
  } finally {
    state.isDeleting = false;
    elements.confirmDeleteBtn.disabled = false;
    elements.confirmDeleteBtn.textContent = 'Delete';
  }
}

function clearFilters() {
  state.search = '';
  state.branch = '';
  state.year = '';
  state.sort = 'recent';
  state.page = 1;

  elements.searchInput.value = '';
  elements.branchFilter.value = '';
  elements.yearFilter.value = '';
  elements.sortSelect.value = 'recent';

  loadStudents();
}

function bindEvents() {
  elements.addStudentBtn.addEventListener('click', openAddModal);
  elements.emptyAddBtn.addEventListener('click', openAddModal);
  elements.closeModalBtn.addEventListener('click', closeStudentModal);
  elements.cancelModalBtn.addEventListener('click', closeStudentModal);
  elements.studentForm.addEventListener('submit', handleFormSubmit);

  elements.closeDeleteModalBtn.addEventListener('click', closeDeleteModal);
  elements.cancelDeleteBtn.addEventListener('click', closeDeleteModal);
  elements.confirmDeleteBtn.addEventListener('click', handleDeleteConfirm);

  elements.retryConnectionBtn.addEventListener('click', async () => {
    await loadHealth();
    await refreshDashboard();
  });

  // 300ms debounce on search input
  elements.searchInput.addEventListener('input', (event) => {
    const value = event.target.value;
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      state.search = value;
      state.page = 1;
      loadStudents();
    }, 300);
  });

  elements.branchFilter.addEventListener('change', (event) => {
    state.branch = event.target.value;
    state.page = 1;
    loadStudents();
  });

  elements.yearFilter.addEventListener('change', (event) => {
    state.year = event.target.value;
    state.page = 1;
    loadStudents();
  });

  elements.sortSelect.addEventListener('change', (event) => {
    state.sort = event.target.value;
    state.page = 1;
    loadStudents();
  });

  elements.clearFiltersBtn.addEventListener('click', clearFilters);
  elements.noResultsClearBtn.addEventListener('click', clearFilters);

  elements.prevPageBtn.addEventListener('click', () => {
    if (state.page > 1) {
      state.page -= 1;
      loadStudents();
    }
  });

  elements.nextPageBtn.addEventListener('click', () => {
    if (state.page < state.totalPages) {
      state.page += 1;
      loadStudents();
    }
  });

  // Close modals on backdrop click or Escape key
  elements.studentModalBackdrop.addEventListener('click', (event) => {
    if (event.target === elements.studentModalBackdrop) {
      closeStudentModal();
    }
  });

  elements.deleteModalBackdrop.addEventListener('click', (event) => {
    if (event.target === elements.deleteModalBackdrop) {
      closeDeleteModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!elements.studentModalBackdrop.classList.contains('hidden')) {
        closeStudentModal();
      } else if (!elements.deleteModalBackdrop.classList.contains('hidden')) {
        closeDeleteModal();
      }
    }
  });
}

async function init() {
  bindEvents();
  await loadHealth();
  await refreshDashboard();
}

init();
