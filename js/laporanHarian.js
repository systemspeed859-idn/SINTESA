const storageKey = 'sintesa-laporan-harian';

// Remote sync via server proxy. API key disimpan aman di server, bukan di browser.
const reportArea = document.getElementById('reportArea');
const reportForm = document.getElementById('reportForm');
const reportMessage = document.getElementById('reportMessage');
const currentUserText = document.getElementById('currentUser');
const userNote = document.getElementById('userNote');
const logoutButton = document.getElementById('logoutButton');
const reportTableBody = document.querySelector('#reportTable tbody');
const historyCard = document.getElementById('historyCard');
const historyList = document.getElementById('historyList');
const closeHistory = document.getElementById('closeHistory');
const notesCard = document.getElementById('notesCard');
const noteContent = document.getElementById('noteContent');
const closeNotes = document.getElementById('closeNotes');
const remoteStatus = document.getElementById('remoteStatus');

let currentUser = null;
let reports = [];
let remoteEnabled = true;
const REMOTE_API = 'https://sintesa-production.up.railway.app/api/reports';

function loadReports() {
    try {
        const stored = localStorage.getItem(storageKey);
        console.log('Loading reports from localStorage:', stored);
        reports = stored ? JSON.parse(stored) : [];
        console.log('Parsed reports:', reports);
    } catch (error) {
        console.error('Error loading reports:', error);
        reports = [];
    }
}

function saveReports() {
    try {
        localStorage.setItem(storageKey, JSON.stringify(reports));
        console.log('Reports saved to localStorage:', reports);
    } catch (error) {
        console.error('Error saving reports:', error);
    }
}

function getStoredUser() {
    const stored = sessionStorage.getItem('currentUser');
    console.log('Getting stored user from sessionStorage:', stored);
    if (!stored) return null;
    try {
        const user = JSON.parse(stored);
        console.log('Parsed user:', user);
        return user;
    } catch (error) {
        console.error('Error parsing stored user:', error);
        return null;
    }
}

function setAlert(element, message, success = false) {
    element.textContent = message;
    element.className = success ? 'alert success' : 'alert';
    element.style.display = 'block';
    setTimeout(() => {
        element.style.display = 'none';
    }, 4500);
}

function clearForm() {
    reportForm.reset();
    document.getElementById('reportId').value = '';
}

function createId() {
    return 'report-' + Math.random().toString(36).slice(2, 10);
}

function formatCreatedTime(dateString) {
    const parsed = new Date(dateString);
    if (!isNaN(parsed)) {
        return parsed.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    }
    const parts = dateString.split(' ');
    return parts.length ? parts[parts.length - 1] : dateString;
}

function updateRemoteStatus(message, isError = false) {
    if (!remoteStatus) return;
    remoteStatus.textContent = message;
    remoteStatus.style.color = isError ? '#b91c1c' : '#1f2937';
}

async function loadRemoteReports() {
    if (!remoteEnabled) return null;

    try {
        const response = await fetch(REMOTE_API);
        if (!response.ok) {
            throw new Error(`${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        updateRemoteStatus('Sinkronisasi remote berhasil');
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error('loadRemoteReports error:', error);
        updateRemoteStatus('Gagal mengambil data remote', true);
        return null;
    }
}

async function saveRemoteReports() {
    if (!remoteEnabled) return false;

    try {
        const response = await fetch(REMOTE_API, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(reports)
        });

        if (!response.ok) {
            throw new Error(`${response.status} ${response.statusText}`);
        }

        updateRemoteStatus('Remote data berhasil disimpan');
        return true;
    } catch (error) {
        console.error('saveRemoteReports error:', error);
        updateRemoteStatus('Gagal menyimpan data remote', true);
        return false;
    }
}

async function autoSyncRemote() {
    const remoteReports = await loadRemoteReports();
    if (!Array.isArray(remoteReports)) return;
    mergeRemoteReports(remoteReports);
    await saveRemoteReports();
}

function mergeRemoteReports(remoteReports) {
    if (!Array.isArray(remoteReports)) return;

    remoteReports.forEach(remoteReport => {
        const existingIndex = reports.findIndex(item => item.id === remoteReport.id);
        if (existingIndex === -1) {
            reports.push(remoteReport);
            return;
        }

        const localUpdated = new Date(reports[existingIndex].updatedAt);
        const remoteUpdated = new Date(remoteReport.updatedAt);
        if (isNaN(localUpdated) || isNaN(remoteUpdated) || remoteUpdated > localUpdated) {
            reports[existingIndex] = remoteReport;
        }
    });

    saveReports();
    buildReportTable();
}

function isPrivilegedUser() {
    return ['jafar', 'superadmin'].includes(currentUser.username);
}

function userCanView(report) {
    return isPrivilegedUser() || report.username === currentUser.username;
}

function userCanEdit(report) {
    return isPrivilegedUser() || report.username === currentUser.username;
}

function buildReportTable() {
    reportTableBody.innerHTML = '';
    const filteredReports = reports
        .filter(report => userCanView(report))
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    if (!filteredReports.length) {
        reportTableBody.innerHTML = '<tr><td colspan="5" class="empty">Belum ada laporan. Silakan isi laporan baru.</td></tr>';
        return;
    }

    filteredReports.forEach(report => {
        const createdTime = report.createdTime || formatCreatedTime(report.createdAt);
        const statusText = report.updatedAt === report.createdAt ? 'Baru' : 'Diedit';
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${report.displayName}</td>
            <td>${report.date}</td>
            <td>${report.task}</td>
            <td>${statusText}<br><small>Dibuat pada jam ${createdTime}</small></td>
            <td>
                ${userCanEdit(report) ? `<button type="button" class="secondary" data-action="edit" data-id="${report.id}">Edit</button>` : ''}
                <button type="button" data-action="view-note" data-id="${report.id}">Lihat Catatan</button>
                <button type="button" data-action="history" data-id="${report.id}">History</button>
                ${isPrivilegedUser() ? `<button type="button" class="danger" data-action="delete" data-id="${report.id}">Hapus</button>` : ''}
            </td>
        `;
        reportTableBody.appendChild(row);
    });
}

function openHistory(reportId) {
    const report = reports.find(item => item.id === reportId);
    if (!report || !userCanView(report)) return;

    historyList.innerHTML = '';
    if (!report.history || !report.history.length) {
        historyList.innerHTML = '<p>Tidak ada riwayat perubahan untuk laporan ini.</p>';
    } else {
        report.history.forEach((historyItem, index) => {
            const block = document.createElement('div');
            block.className = 'history-item';
            block.innerHTML = `
                <h3>Perubahan ke-${index + 1}</h3>
                <p><strong>Nama:</strong> ${historyItem.displayName}</p>
                <p><strong>Tanggal:</strong> ${historyItem.date}</p>
                <p><strong>Tugas:</strong> ${historyItem.task}</p>
                <p><strong>Catatan:</strong> ${historyItem.notes || '-'}</p>
                <p><strong>Diubah pada:</strong> ${historyItem.updatedAt}</p>
            `;
            historyList.appendChild(block);
        });
    }

    historyCard.classList.remove('hidden');
    notesCard.classList.add('hidden');
}

function openNotes(reportId) {
    const report = reports.find(item => item.id === reportId);
    if (!report || !userCanView(report)) return;

    noteContent.textContent = report.notes || 'Tidak ada catatan untuk laporan ini.';
    notesCard.classList.remove('hidden');
    historyCard.classList.add('hidden');
}

function deleteReport(reportId) {
    if (!isPrivilegedUser()) return;
    const reportIndex = reports.findIndex(item => item.id === reportId);
    if (reportIndex === -1) return;

    const confirmed = confirm('Hapus laporan ini? Tindakan tidak bisa dibatalkan.');
    if (!confirmed) return;

    reports.splice(reportIndex, 1);
    saveReports();
    buildReportTable();
    notesCard.classList.add('hidden');
    historyCard.classList.add('hidden');
    setAlert(reportMessage, 'Laporan berhasil dihapus.', true);
}

function showReportArea(user) {
    reportArea.classList.remove('hidden');
    currentUserText.textContent = `${user.displayName} (${user.username})`;
    userNote.textContent = isPrivilegedUser()
        ? 'Anda dapat melihat semua laporan.'
        : 'Anda hanya dapat melihat laporan Anda sendiri.';
    buildReportTable();
}

function signOut() {
    sessionStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}

const backButton = document.getElementById('backButton');
backButton.addEventListener('click', function() {
    window.location.href = 'dashboard.html';
});

function updateClock() {
    const now = new Date();
    const formatted = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const currentTimeElement = document.getElementById('currentTime');
    if (currentTimeElement) {
        currentTimeElement.textContent = formatted;
    }
}

document.addEventListener('DOMContentLoaded', async function() {
    loadReports();
    updateClock();
    setInterval(updateClock, 1000);
    const storedUser = getStoredUser();
    if (!storedUser) {
        window.location.href = 'index.html';
        return;
    }

    currentUser = storedUser;
    showReportArea(currentUser);

    if (remoteEnabled) {
        await autoSyncRemote();
    }
});

reportForm.addEventListener('submit', async function(event) {
    event.preventDefault();
    const id = document.getElementById('reportId').value;
    const date = document.getElementById('reportDate').value;
    const task = document.getElementById('reportTask').value.trim();
    const notes = document.getElementById('reportNotes').value.trim();

    if (!date || !task) {
        setAlert(reportMessage, 'Tanggal dan tugas wajib diisi.', false);
        return;
    }

    const now = new Date().toLocaleString('id-ID', {
        year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
    });

    if (id) {
        const report = reports.find(item => item.id === id);
        if (!report || !userCanEdit(report)) {
            setAlert(reportMessage, 'Laporan tidak ditemukan atau tidak dapat diedit.', false);
            return;
        }

        const historyItem = {
            displayName: report.displayName,
            date: report.date,
            task: report.task,
            notes: report.notes,
            updatedAt: report.updatedAt
        };
        report.history = report.history || [];
        report.history.unshift(historyItem);
        report.date = date;
        report.task = task;
        report.notes = notes;
        report.updatedAt = now;
        setAlert(reportMessage, 'Laporan berhasil diperbarui.', true);
    } else {
        const newReport = {
            id: createId(),
            username: currentUser.username,
            displayName: currentUser.displayName,
            date,
            task,
            notes,
            createdAt: now,
            updatedAt: now,
            createdTime: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
            history: []
        };
        reports.push(newReport);
        setAlert(reportMessage, 'Laporan berhasil disimpan.', true);
    }

    saveReports();
    if (remoteEnabled) {
        await saveRemoteReports();
    }
    clearForm();
    buildReportTable();
});

logoutButton.addEventListener('click', function() {
    signOut();
});

reportTableBody.addEventListener('click', function(event) {
    const button = event.target.closest('button');
    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;
    if (action === 'edit') {
        const report = reports.find(item => item.id === id);
        if (!report || !userCanEdit(report)) return;
        document.getElementById('reportId').value = report.id;
        document.getElementById('reportDate').value = report.date;
        document.getElementById('reportTask').value = report.task;
        document.getElementById('reportNotes').value = report.notes;
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (action === 'view-note') {
        openNotes(id);
    }
    if (action === 'history') {
        openHistory(id);
    }
    if (action === 'delete') {
        deleteReport(id);
    }
});

closeHistory.addEventListener('click', function() {
    historyCard.classList.add('hidden');
});

closeNotes.addEventListener('click', function() {
    notesCard.classList.add('hidden');
});
