const users = [
    { username: 'superadmin', displayName: 'SUPER ADMIN' },
    { username: 'jafar', displayName: 'Jafar Sodiq S.Sos' },
    { username: 'aulia', displayName: 'Aulia Rahman' },
    { username: 'atma', displayName: 'Atmawijaya Isolihin S.P' },
    { username: 'raudah', displayName: 'Raudah S.E' },
    { username: 'darlan', displayName: 'Darlansyah' }
];
const passwordValue = 'kuaro1234';

const form = document.getElementById('loginForm');
const errorMessage = document.getElementById('errorMessage');

form.addEventListener('submit', function(event) {
    event.preventDefault();

    const username = document.getElementById('username').value.trim().toLowerCase();
    const password = document.getElementById('password').value.trim();

    if (!username || !password) {
        showError('Isi nama pengguna dan kata sandi terlebih dahulu.');
        return;
    }

    const user = users.find(item => item.username === username);
    if (!user || password !== passwordValue) {
        showError('Nama pengguna atau kata sandi salah.');
        return;
    }

    sessionStorage.setItem('currentUser', JSON.stringify(user));
    window.location.href = 'dashboard.html';
});

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.style.display = 'block';
}
