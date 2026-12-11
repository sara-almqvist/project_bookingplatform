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

// Kontrollera inloggningsstatus vid start
if (token) {
  await showApp();
}

// 1. Logga in och spara JWT
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;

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
    option.textContent = room.name || room._id; // Visar rummets namn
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
