const API_BASE = '/api/tasks';

// Seleksi elemen DOM utama
const connBadgeEl = document.querySelector('#conn-badge');
const statTotalEl = document.querySelector('#stat-total');
const statActiveEl = document.querySelector('#stat-active');
const statDoneEl = document.querySelector('#stat-done');
const statProgressEl = document.querySelector('#stat-progress');

const formHeadingEl = document.querySelector('#form-heading');
const taskFormEl = document.querySelector('#task-form');
const taskIdInput = document.querySelector('#task-id');
const titleInput = document.querySelector('#task-title');
const categoryInput = document.querySelector('#task-category');
const priorityInput = document.querySelector('#task-priority');
const dueInput = document.querySelector('#task-due');
const titleErrorEl = document.querySelector('#title-error');

const btnSubmitEl = document.querySelector('#btn-submit');
const btnCancelEditEl = document.querySelector('#btn-cancel-edit');

const searchInputEl = document.querySelector('#search-input');
const filterGroupEl = document.querySelector('#filter-group');
const statePanelEl = document.querySelector('#state-panel');
const taskListEl = document.querySelector('#task-list');

const deleteModalEl = document.querySelector('#delete-modal');
const deleteModalText = document.querySelector('#delete-modal-text');
const btnCancelDelEl = document.querySelector('#btn-cancel-delete');
const btnConfirmDelEl = document.querySelector('#btn-confirm-delete');

const toastEl = document.querySelector('#toast');

// State lokal
let currentFilter = 'all';
let currentTasks = [];
let pendingDeleteId = null;
let latestRequestId = 0;
let searchTimer = null;
let toastTimer = null;

// Toast notification
const showToast = (pesan, isError = false) => {
    toastEl.textContent = pesan;
    toastEl.classList.toggle('error', isError);
    toastEl.classList.remove('hidden');

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toastEl.classList.add('hidden');
    }, 2800);
};

// Helper Fetch API
const apiRequest = async (url, options = {}) => {
    const res = await fetch(url, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        }
    });

    const payload = await res.json().catch(() => ({}));

    if (!res.ok) {
        throw new Error(
            payload.pesan || `Permintaan gagal (HTTP ${res.status})`
        );
    }

    return payload;
};

// Pengaturan UI State
const setViewState = (mode, message = '') => {
    statePanelEl.classList.remove('error', 'hidden');

    if (mode === 'idle' || mode === 'success') {
        statePanelEl.classList.add('hidden');
        statePanelEl.replaceChildren();
        return;
    }

    taskListEl.replaceChildren();

    if (mode === 'loading') {
        const fragment = document.createDocumentFragment();

        for (let i = 0; i < 3; i++) {
            const bar = document.createElement('div');
            bar.className = 'skeleton-bar';
            fragment.appendChild(bar);
        }

        const caption = document.createElement('div');
        caption.textContent = 'Memuat daftar tugas dari server...';

        fragment.appendChild(caption);
        statePanelEl.replaceChildren(fragment);

        return;
    }

    if (mode === 'empty') {
        statePanelEl.textContent = message ||
            'Belum ada tugas yang cocok. Tambahkan tugas baru di atas!';

        return;
    }

    if (mode === 'error') {
        statePanelEl.classList.add('error');

        const p = document.createElement('p');
        p.style.marginBottom = '10px';
        p.textContent = message || 'Gagal terhubung ke server API.';

        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'btn btn-danger btn-sm';
        retryBtn.textContent = 'Coba Lagi (Retry)';
        retryBtn.addEventListener('click', loadTasks);

        statePanelEl.replaceChildren(p, retryBtn);
    }
};

// Memperbarui statistik
const updateSummaryCards = ({
    total = 0,
    active = 0,
    done = 0
} = {}) => {

    const percent = total > 0
        ? Math.round((done / total) * 100)
        : 0;

    statTotalEl.textContent = total;
    statActiveEl.textContent = active;
    statDoneEl.textContent = done;
    statProgressEl.textContent = `${percent}%`;
};

// Badge prioritas
const getPriorityClass = (priority) => {
    if (priority === 'Tinggi') {
        return 'pill pill-high';
    }

    if (priority === 'Rendah') {
        return 'pill pill-low';
    }

    return 'pill pill-medium';
};

// Render daftar tugas secara aman
// Lab Challenge: Penanda Tenggat Waktu
const isOverdue = (task) => {
    const now = new Date();

    const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0')
    ].join('-');

    return !task.is_done &&
        Boolean(task.due_date) &&
        task.due_date < today;
};
const renderTasks = (tasks) => {
    if (tasks.length === 0) {
        setViewState(
            'empty',
            'Tidak ada tugas pada filter atau kata kunci ini.'
        );
        return;
    }

    setViewState('success');

    const fragment = document.createDocumentFragment();

    tasks.forEach((task) => {
        const isDone = Boolean(task.is_done);

        const li = document.createElement('li');
        li.className = isDone
            ? 'task-item is-done'
            : 'task-item';

        li.dataset.id = task.id;
        if (isOverdue(task)) {
            li.classList.add('is-overdue');
        }

        // Bagian kiri
        const left = document.createElement('div');
        left.className = 'task-left';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'task-check';
        checkbox.checked = isDone;
        checkbox.dataset.action = 'toggle';

        checkbox.setAttribute(
            'aria-label',
            `Tandai selesai: ${task.title}`
        );

        const info = document.createElement('div');

        const titleEl = document.createElement('div');
        titleEl.className = 'task-title';

        // textContent mencegah eksekusi HTML berbahaya
        titleEl.textContent = task.title;

        const meta = document.createElement('div');
        meta.className = 'task-meta';

        const catPill = document.createElement('span');
        catPill.className = 'pill';
        catPill.textContent = task.category;

        const prioPill = document.createElement('span');
        prioPill.className = getPriorityClass(task.priority);
        prioPill.textContent = task.priority;

        meta.append(catPill, prioPill);

        if (task.due_date) {
            const duePill = document.createElement('span');
            duePill.className = 'pill';
            duePill.textContent = `Tenggat: ${task.due_date}`;

            meta.appendChild(duePill);
        }

        if (isOverdue(task)) {
            const overdueBadge = document.createElement('span');
            overdueBadge.className = 'pill pill-overdue';
            overdueBadge.textContent = 'Terlambat';
            
            meta.appendChild(overdueBadge);
        }
        info.append(titleEl, meta);
        left.append(checkbox, info);

        // Bagian kanan
        const actions = document.createElement('div');
        actions.className = 'task-actions';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'btn btn-secondary btn-sm';
        editBtn.dataset.action = 'edit';
        editBtn.textContent = 'Edit';

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-danger btn-sm';
        delBtn.dataset.action = 'delete';
        delBtn.textContent = 'Hapus';

        actions.append(editBtn, delBtn);

        li.append(left, actions);
        fragment.appendChild(li);
    });

    taskListEl.replaceChildren(fragment);
};

// GET - Memuat daftar tugas
const loadTasks = async () => {
    const requestId = ++latestRequestId;

    const params = new URLSearchParams({
        q: searchInputEl.value.trim(),
        status: currentFilter
    });

    setViewState('loading');

    try {
        const result = await apiRequest(
            `${API_BASE}?${params.toString()}`
        );

        if (requestId !== latestRequestId) return;

        currentTasks = result.data || [];

        connBadgeEl.textContent = 'API: Terhubung';
        connBadgeEl.classList.remove('offline');

        updateSummaryCards(result.summary);
        renderTasks(currentTasks);

    } catch (err) {
        if (requestId !== latestRequestId) return;

        connBadgeEl.textContent = 'API: Terputus';
        connBadgeEl.classList.add('offline');

        setViewState(
            'error',
            `Gagal memuat tugas: ${err.message}`
        );
    }
};

// Reset formulir
const resetFormMode = () => {
    taskFormEl.reset();
    taskIdInput.value = '';
    priorityInput.value = 'Sedang';

    titleInput.classList.remove('is-invalid');
    titleErrorEl.textContent = '';

    formHeadingEl.textContent = 'Tambah Tugas Baru';
    btnSubmitEl.textContent = 'Simpan Tugas';

    btnCancelEditEl.classList.add('hidden');
};

// Validasi judul secara real-time
titleInput.addEventListener('input', () => {
    const len = titleInput.value.trim().length;
    const invalid = len > 0 && (len < 3 || len > 150);

    titleInput.classList.toggle('is-invalid', invalid);

    titleErrorEl.textContent = invalid
        ? 'Judul harus 3-150 karakter.'
        : '';
});

// POST dan PUT melalui formulir
taskFormEl.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (btnSubmitEl.disabled) return;

    const title = titleInput.value.trim();

    if (title.length < 3 || title.length > 150) {
        titleInput.classList.add('is-invalid');
        titleErrorEl.textContent = 'Judul tugas harus 3-150 karakter.';
        titleInput.focus();

        return;
    }

    const payload = {
        title,
        category: categoryInput.value,
        priority: priorityInput.value,
        due_date: dueInput.value || null
    };

    const editId = taskIdInput.value;
    const isEditMode = Boolean(editId);

    btnSubmitEl.disabled = true;

    btnSubmitEl.textContent = isEditMode
        ? 'Menyimpan...'
        : 'Menambahkan...';

    try {
        const result = await apiRequest(
            isEditMode ? `${API_BASE}/${editId}` : API_BASE,
            {
                method: isEditMode ? 'PUT' : 'POST',
                body: JSON.stringify(payload)
            }
        );

        showToast(result.pesan || 'Tugas berhasil disimpan!');

        resetFormMode();
        await loadTasks();

    } catch (err) {
        showToast(err.message, true);

    } finally {
        btnSubmitEl.disabled = false;

        btnSubmitEl.textContent = taskIdInput.value
            ? 'Simpan Perubahan'
            : 'Simpan Tugas';
    }
});

btnCancelEditEl.addEventListener('click', resetFormMode);

// Event Delegation
taskListEl.addEventListener('click', async (e) => {
    const actionEl = e.target.closest('[data-action]');

    if (!actionEl) return;

    const li = actionEl.closest('.task-item');

    if (!li) return;

    const id = Number(li.dataset.id);

    const task = currentTasks.find(
        (item) => Number(item.id) === id
    );

    if (!task) return;

    const action = actionEl.dataset.action;

    // Toggle status
    if (action === 'toggle') {
        actionEl.disabled = true;

        try {
            await apiRequest(`${API_BASE}/${id}`, {
                method: 'PUT',
                body: JSON.stringify({
                    is_done: actionEl.checked
                })
            });

            showToast(
                actionEl.checked
                    ? 'Tugas ditandai selesai!'
                    : 'Tugas diaktifkan kembali.'
            );

            await loadTasks();

        } catch (err) {
            // Rollback jika API gagal
            actionEl.checked = !actionEl.checked;
            showToast(err.message, true);

        } finally {
            actionEl.disabled = false;
        }

    // Mode edit
    } else if (action === 'edit') {
        if (btnSubmitEl.disabled) return;

        taskIdInput.value = task.id;
        titleInput.value = task.title;
        categoryInput.value = task.category;
        priorityInput.value = task.priority;
        dueInput.value = task.due_date || '';

        titleInput.classList.remove('is-invalid');
        titleErrorEl.textContent = '';

        formHeadingEl.textContent = `Edit Tugas #${task.id}`;
        btnSubmitEl.textContent = 'Simpan Perubahan';

        btnCancelEditEl.classList.remove('hidden');

        titleInput.focus();

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });

    // Membuka modal hapus
    } else if (action === 'delete') {
        if (btnConfirmDelEl.disabled) return;

        pendingDeleteId = id;

        deleteModalText.textContent =
            `Hapus tugas "${task.title}" secara permanen dari database?`;

        deleteModalEl.classList.remove('hidden');
    }
});

// Menutup modal
const closeDeleteModal = () => {
    pendingDeleteId = null;
    deleteModalEl.classList.add('hidden');
};

btnCancelDelEl.addEventListener('click', closeDeleteModal);

// Menutup modal melalui backdrop
deleteModalEl.addEventListener('click', (e) => {
    if (e.target === deleteModalEl) {
        closeDeleteModal();
    }
});

// Menutup modal menggunakan Escape
window.addEventListener('keydown', (e) => {
    if (
        e.key === 'Escape' &&
        !deleteModalEl.classList.contains('hidden')
    ) {
        closeDeleteModal();
    }
});

// DELETE - Konfirmasi hapus
btnConfirmDelEl.addEventListener('click', async () => {
    if (!pendingDeleteId || btnConfirmDelEl.disabled) return;

    const deleteId = pendingDeleteId;
    btnConfirmDelEl.disabled = true;

    try {
        const result = await apiRequest(
            `${API_BASE}/${deleteId}`,
            {
                method: 'DELETE'
            }
        );

        closeDeleteModal();

        showToast(result.pesan || 'Tugas berhasil dihapus.');

        if (String(taskIdInput.value) === String(deleteId)) {
            resetFormMode();
        }

        await loadTasks();

    } catch (err) {
        showToast(err.message, true);

    } finally {
        btnConfirmDelEl.disabled = false;
    }
});

// Live Search dengan Debounce 300ms
searchInputEl.addEventListener('input', () => {
    clearTimeout(searchTimer);
    latestRequestId++;

    searchTimer = setTimeout(loadTasks, 300);
});

// Filter status
filterGroupEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');

    if (!btn) return;

    clearTimeout(searchTimer);

    currentFilter = btn.dataset.status;

    filterGroupEl.querySelectorAll('.filter-btn')
        .forEach((b) => {
            b.classList.toggle('active', b === btn);
        });

    loadTasks();
});

// Memuat data ketika halaman dibuka
setViewState('idle');
loadTasks();