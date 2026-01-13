// Початковий баланс
let userBalance = 400.00;
const UNLOCK_PRICE = 15.00; // Ціна розблокування

// Дані про самокати (додано pricePerMin)
const scooters = [
    { 
        id: 1001, 
        model: "Xiaomi Pro 2", 
        battery: 85, 
        coords: [49.8415, 24.0305], 
        address: "пл. Ринок, 1",
        pricePerMin: 2.50,
        status: "available",
        parts: { wheels: "OK", brakes: "OK" }
    },
    { 
        id: 1002, 
        model: "Ninebot Max", 
        battery: 15, 
        coords: [49.8400, 24.0220], 
        address: "вул. Університетська",
        pricePerMin: 3.00,
        status: "maintenance",
        parts: { wheels: "OK", brakes: "Low Battery" }
    },
    { 
        id: 1003, 
        model: "Bolt Custom", 
        battery: 92, 
        coords: [49.8440, 24.0262], 
        address: "пр. Свободи, 28",
        pricePerMin: 3.50,
        status: "rented", 
        parts: { wheels: "OK", brakes: "OK" }
    },
    { 
        id: 1004, 
        model: "Xiaomi M365", 
        battery: 64, 
        coords: [49.8350, 24.0350], 
        address: "пл. Соборна",
        pricePerMin: 2.00,
        status: "available", 
        parts: { wheels: "Worn", brakes: "OK" }
    },
    { 
        id: 1005, 
        model: "Ninebot ES4", 
        battery: 100, 
        coords: [49.8385, 24.0400], 
        address: "вул. Пекарська",
        pricePerMin: 2.50,
        status: "available", 
        parts: { wheels: "OK", brakes: "OK" }
    }
];

let map;
let markers = {};

function initMap() {
    map = L.map('map').setView([49.8410, 24.0300], 14);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
        maxZoom: 19
    }).addTo(map);

    addMarkers();
}

function addMarkers() {
    const scooterIcon = L.divIcon({
        className: 'custom-div-icon',
        html: "<div style='background-color:#00e676; width:12px; height:12px; border-radius:50%; border:2px solid white; box-shadow:0 0 10px #00e676;'></div>",
        iconSize: [15, 15],
        iconAnchor: [7, 7]
    });

    scooters.forEach(scooter => {
        if(scooter.status === 'rented') return;

        const marker = L.marker(scooter.coords, {icon: scooterIcon}).addTo(map);
        marker.bindPopup(`
            <b>${scooter.model}</b><br>
            Заряд: ${scooter.battery}%<br>
            Ціна: ${scooter.pricePerMin} грн/хв<br>
            <button onclick="scrollToCard(${scooter.id})" style="margin-top:5px; background:#00e676; border:none; border-radius:4px; cursor:pointer;">Знайти</button>
        `);
        markers[scooter.id] = marker;
    });
}

function renderScooters(filterMode) {
    const grid = document.getElementById('scooter-grid');
    grid.innerHTML = '';

    scooters.forEach(scooter => {
        if (filterMode === 'available' && scooter.status !== 'available') return;

        const card = document.createElement('div');
        card.className = 'card';
        card.id = `card-${scooter.id}`;

        let statusConfig = {
            available: { 
                text: "Вільний", class: "free", 
                btn: `<button class="btn-card btn-rent" onclick="openRentModal(${scooter.id})">Орендувати</button>` 
            },
            rented: { 
                text: "В оренді", class: "busy", 
                btn: `<button class="btn-card btn-rent" disabled>Зайнятий</button>` 
            },
            maintenance: { 
                text: "Сервіс", class: "fix", 
                btn: `<button class="btn-card btn-service" onclick="showToast('Заявку на ремонт відправлено! 🛠️')">Тех. підтримка</button>` 
            }
        };

        const config = statusConfig[scooter.status];
        
        let battColor = '#00e676';
        if(scooter.battery < 50) battColor = '#ffab40';
        if(scooter.battery < 20) battColor = '#ff5252';

        card.innerHTML = `
            <div class="card-top">
                <span class="scooter-id">#${scooter.id}</span>
                <span class="badge ${config.class}">${config.text}</span>
            </div>
            <h3 class="card-title">${scooter.model}</h3>
            
            <div class="battery-container">
                <div class="battery-fill" style="width: ${scooter.battery}%; background: ${battColor}"></div>
            </div>

            <div class="card-stats">
                <div class="stat-item"><i class="fa-solid fa-bolt"></i> ${scooter.battery}%</div>
                <div class="stat-item"><i class="fa-solid fa-location-dot"></i> ${scooter.address}</div>
            </div>
            <!-- Рядок з ціною -->
            <div class="price-row">
                <i class="fa-solid fa-tag"></i> ${scooter.pricePerMin.toFixed(2)} ₴/хв
            </div>

            ${config.btn}
        `;
        grid.appendChild(card);
    });
}

function filterScooters(mode, btnElement) {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btnElement.classList.add('active');
    renderScooters(mode);
}

window.scrollToCard = function(id) {
    const el = document.getElementById(`card-${id}`);
    if(el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.style.borderColor = '#00e676';
        setTimeout(() => el.style.borderColor = 'rgba(255,255,255,0.05)', 2000);
    }
}

/* --- ОРЕНДА ТА БАЛАНС --- */
let currentRentId = null;

function openRentModal(id) {
    currentRentId = id;
    const modal = document.getElementById('modal-rent');
    const scooter = scooters.find(s => s.id === id);
    
    document.getElementById('rent-title').innerText = `${scooter.model}`;
    document.getElementById('rent-desc').innerText = `Тариф: ${scooter.pricePerMin} грн/хв | Розблокування: ${UNLOCK_PRICE} грн`;
    document.getElementById('confirm-rent-btn').innerText = `Сплатити ${UNLOCK_PRICE} ₴ і поїхати`;
    
    modal.style.display = 'flex';
    
    document.getElementById('confirm-rent-btn').onclick = function() {
        performRent(id);
    };
}

function performRent(id) {
    // 1. Перевірка балансу
    if (userBalance < UNLOCK_PRICE) {
        showToast("❌ Недостатньо коштів на балансі!");
        closeModal('modal-rent');
        return;
    }

    // 2. Зняття грошей
    userBalance -= UNLOCK_PRICE;
    updateBalanceDisplay();

    // 3. Зміна статусу
    const scooter = scooters.find(s => s.id === id);
    scooter.status = 'rented';
    
    closeModal('modal-rent');
    renderScooters('all'); 
    
    if(markers[id]) {
        map.removeLayer(markers[id]);
        delete markers[id];
    }
    
    showToast(`Успішно! Знято ${UNLOCK_PRICE} грн. Гарної поїздки! 🛴`);
}

function updateBalanceDisplay() {
    document.getElementById('balance-display').innerText = userBalance.toFixed(2);
}

function openQRModal() {
    document.getElementById('modal-qr').style.display = 'flex';
    document.getElementById('qr-input').value = '';
    document.getElementById('qr-input').focus();
}

function processQR() {
    const inputVal = document.getElementById('qr-input').value;
    const id = parseInt(inputVal);
    const scooter = scooters.find(s => s.id === id);

    if (!scooter) {
        showToast("Помилка: Самокат не знайдено! ❌");
    } else if (scooter.status !== 'available') {
        showToast("Цей самокат недоступний ⛔");
    } else {
        closeModal('modal-qr');
        openRentModal(id);
    }
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
    }
}

// Гарні повідомлення (Toast)
function showToast(message) {
    const toast = document.getElementById("toast");
    toast.innerText = message;
    toast.className = "toast show";
    setTimeout(() => { toast.className = toast.className.replace("show", ""); }, 3000);
}

document.addEventListener('DOMContentLoaded', () => {
    initMap();
    renderScooters('all');
});