const BASE_URL = 'http://localhost:3000'; // Anpassa efter dina routes
let socket;
let token = localStorage.getItem('token');

const authSection = document.getElementById('auth-section');
const appSection = document.getElementById('app-section');
const loginForm = document.getElementById('login-form');
const bookingForm = document.getElementById('booking-form');
const roomSelect = document.getElementById('room-select');
const bookingList = document.getElementById('booking-list');
const notifications = document.getElementById('notifications');
const loginBox = document.getElementById('login-box');
const registerBox = document.getElementById('register-box');
const registerForm = document.getElementById('register-form');

// Kontrollera inloggningsstatus vid start
if (token) {
  await showApp();
}

// 1. Logga in och spara JWT
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('login-username').value;
  const password = document.getElementById('login-password').value;

  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  const data = await res.json();

  if (res.ok && data.token) {
    token = data.token;
    localStorage.setItem('token', token); // Spara i webbläsaren
    await showApp();
  } else {
    alert(data.message || 'Inloggning misslyckades');
  }
});

// Logga ut
document.getElementById('logout-btn').addEventListener('click', () => {
  localStorage.removeItem('token');
  token = null;
  if (socket) socket.disconnect();
  authSection.classList.remove('hidden');
  appSection.classList.add('hidden');
});

// Växla till registreringsvyn
document.getElementById('show-register-btn').addEventListener('click', () => {
  loginBox.classList.add('hidden');
  registerBox.classList.remove('hidden');
});

// Växla tillbaka till inloggningsvyn
document.getElementById('show-login-btn').addEventListener('click', () => {
  registerBox.classList.add('hidden');
  loginBox.classList.remove('hidden');
});

// Hantera registrering
registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const userData = {
    username: document.getElementById('register-username').value,
    password: document.getElementById('register-password').value,
  };

  const res = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData),
  });

  const data = await res.json();

  if (res.ok) {
    // Om din backend skickar tillbaka en token direkt vid registrering:
    if (data.token) {
      token = data.token;
      localStorage.setItem('token', token);
      await showApp();
    } else {
      // Annars, skicka användaren till inloggningen
      alert('Kontot är skapat! Du kan nu logga in.');
      registerForm.reset();
      registerBox.classList.add('hidden');
      loginBox.classList.remove('hidden');
    }
  } else {
    alert(data.message || data.error || 'Kunde inte registrera konto');
  }
});

// Visa appen och starta anslutningar
async function showApp() {
  authSection.classList.add('hidden');
  appSection.classList.remove('hidden');
  connectSocket();
  await loadRooms();
  await loadBookings();
}

// 2. Anslut Socket.IO med JWT
function connectSocket() {
  socket = io('http://localhost:3000', {
    auth: { token },
  });

  socket.on('booking:created', async (data) => {
    showNotification(data.message);
    await loadBookings();
  });

  socket.on('booking:updated', async (data) => {
    showNotification(data.message);
    await loadBookings();
  });

  socket.on('booking:deleted', async (data) => {
    showNotification(data.message);
    await loadBookings();
  });
}

// Hämta tillgängliga rum till rullgardinsmenyn
async function loadRooms() {
  const res = await fetch(`${BASE_URL}/rooms`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) return;
  const rooms = await res.json();

  roomSelect.innerHTML = '<option value="">-- Välj ett rum --</option>';
  rooms.forEach((room) => {
    const option = document.createElement('option');
    option.value = room._id; // Skickar ObjectId som värde
    const name = room.name || 'Namnlöst rum';
    const capacity = room.capacity
      ? `${room.capacity} platser`
      : 'Okänd kapacitet';
    const type = room.type ? ` – ${room.type}` : '';
    option.textContent = `${name} (${capacity}${type})`;
    roomSelect.appendChild(option);
  });
}

// Hämta bokningar
async function loadBookings() {
  const res = await fetch(`${BASE_URL}/bookings?upcoming=true`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) {
    alert('Sessionen har gått ut, logga in igen.');
    return;
  }

  // Plocka ut bookings-arrayen ur ditt JSON-svar { page, limit, bookings }
  const data = await res.json();
  const bookings = data.bookings || [];

  bookingList.innerHTML = '';

  bookings.forEach((b) => {
    const li = document.createElement('li');

    // Eftersom du kör .populate('roomId', 'name') och .populate('userId', 'username')
    const roomName = b.roomId?.name || 'Okänt rum';
    const username = b.userId?.username || 'Okänd användare';

    const start = new Date(b.startTime).toLocaleString('sv-SE', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
    const end = new Date(b.endTime).toLocaleTimeString('sv-SE', {
      timeStyle: 'short',
    });

    li.textContent = `${roomName} (${start} – ${end}) – Bokat av ${username}`;
    bookingList.appendChild(li);
  });
}

// 4. Skapa bokning med Bearer-token
bookingForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const bookingData = {
    roomId: roomSelect.value,
    startTime: new Date(
      document.getElementById('start-time').value
    ).toISOString(),
    endTime: new Date(document.getElementById('end-time').value).toISOString(),
  };

  const res = await fetch(`${BASE_URL}/bookings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(bookingData),
  });

  if (!res.ok) {
    const err = await res.json();
    alert(err.message || 'Kunde inte skapa bokning');
    return;
  }

  bookingForm.reset();
});

function showNotification(text) {
  const div = document.createElement('div');
  div.className = 'notis';
  div.textContent = text;
  notifications.prepend(div);
}
