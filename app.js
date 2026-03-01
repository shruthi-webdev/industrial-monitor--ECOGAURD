// ======================================================================
// ECOGUARD - Realistic Synthetic Data Engine & Application Logic
// ======================================================================

// --- DATA STORE ---
let registeredUsers = [
    { name: "Admin", password: "123", role: "Senior Engineer", phone: "555-0199", emergency: "555-0100" }
];
let currentUser = { name: '', role: '', phone: '', emergency: '' };

// --- ZONE DEFINITIONS ---
const ZONES = [
    { id: 'zone-a', name: 'Factory Unit A', type: 'Heavy Machinery', baseAQI: 95, baseNoise: 72, basePM25: 38, basePM10: 65 },
    { id: 'zone-b', name: 'Chemical Plant B', type: 'Chemical Processing', baseAQI: 130, baseNoise: 58, basePM25: 52, basePM10: 78 },
    { id: 'zone-c', name: 'Assembly Line C', type: 'Light Manufacturing', baseAQI: 65, baseNoise: 80, basePM25: 22, basePM10: 40 },
    { id: 'zone-d', name: 'Power Station D', type: 'Energy Generation', baseAQI: 145, baseNoise: 55, basePM25: 58, basePM10: 90 },
    { id: 'zone-e', name: 'Warehouse E', type: 'Storage & Logistics', baseAQI: 42, baseNoise: 45, basePM25: 15, basePM10: 28 },
    { id: 'zone-f', name: 'Residential Buffer F', type: 'Boundary Zone', baseAQI: 55, baseNoise: 50, basePM25: 18, basePM10: 32 }
];

// --- REALISTIC DATA ENGINE ---
const DataEngine = {
    prevValues: {},
    history: { pm25: [], pm10: [], noise: [], aqi: [], co: [], no2: [], so2: [], o3: [] },
    historyLabels: [],

    getTimeMultiplier() {
        const h = new Date().getHours();
        // Rush hours: 8-10 AM, 5-7 PM = high pollution
        if (h >= 8 && h <= 10) return 1.3 + Math.sin(h * 0.5) * 0.1;
        if (h >= 17 && h <= 19) return 1.25 + Math.sin(h * 0.3) * 0.1;
        // Night: low
        if (h >= 22 || h <= 5) return 0.6 + Math.sin(h * 0.2) * 0.05;
        // Daytime normal
        return 1.0 + Math.sin(h * 0.4) * 0.08;
    },

    getWeather() {
        const h = new Date().getHours();
        const tempBase = 28 + 8 * Math.sin((h - 6) * Math.PI / 12);
        return {
            temperature: Math.round((tempBase + (Math.random() - 0.5) * 2) * 10) / 10,
            humidity: Math.round(55 + 20 * Math.cos((h - 14) * Math.PI / 12) + (Math.random() - 0.5) * 5),
            windSpeed: Math.round((8 + 6 * Math.sin(h * 0.3) + Math.random() * 3) * 10) / 10,
            windDir: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.floor(Date.now() / 60000) % 8]
        };
    },

    smoothValue(key, target, maxDelta) {
        const prev = this.prevValues[key] || target;
        const delta = (Math.random() - 0.5) * maxDelta * 2;
        const newVal = prev + (target - prev) * 0.1 + delta;
        this.prevValues[key] = newVal;
        return newVal;
    },

    getZoneData(zone) {
        const tm = this.getTimeMultiplier();
        const weather = this.getWeather();
        const humidityFactor = 1 + (weather.humidity - 50) * 0.003;
        const windFactor = Math.max(0.7, 1 - weather.windSpeed * 0.015);

        const aqi = Math.round(Math.max(10, this.smoothValue(zone.id + '_aqi', zone.baseAQI * tm * humidityFactor * windFactor, 3)));
        const pm25 = Math.round(Math.max(2, this.smoothValue(zone.id + '_pm25', zone.basePM25 * tm * humidityFactor * windFactor, 2)) * 10) / 10;
        const pm10 = Math.round(Math.max(5, this.smoothValue(zone.id + '_pm10', zone.basePM10 * tm * windFactor, 3)) * 10) / 10;
        const noise = Math.round(Math.max(30, this.smoothValue(zone.id + '_noise', zone.baseNoise * (tm > 1 ? 1 + (tm - 1) * 0.3 : 0.85 + tm * 0.15), 1.5)) * 10) / 10;
        const co = Math.round(Math.max(0.2, this.smoothValue(zone.id + '_co', (zone.baseAQI * 0.02) * tm * windFactor, 0.15)) * 100) / 100;
        const no2 = Math.round(Math.max(5, this.smoothValue(zone.id + '_no2', (zone.baseAQI * 0.35) * tm * windFactor, 1.5)) * 10) / 10;
        const so2 = Math.round(Math.max(2, this.smoothValue(zone.id + '_so2', (zone.baseAQI * 0.15) * tm * windFactor, 0.8)) * 10) / 10;
        const o3 = Math.round(Math.max(10, this.smoothValue(zone.id + '_o3', 40 + 30 * Math.sin(new Date().getHours() * 0.3), 2)) * 10) / 10;

        return { aqi, pm25, pm10, noise, co, no2, so2, o3 };
    },

    getAggregated() {
        let totals = { aqi: 0, pm25: 0, pm10: 0, noise: 0, co: 0, no2: 0, so2: 0, o3: 0 };
        const allZoneData = ZONES.map(z => {
            const d = this.getZoneData(z);
            for (let k in totals) totals[k] += d[k];
            return { ...z, data: d };
        });
        const n = ZONES.length;
        for (let k in totals) totals[k] = Math.round(totals[k] / n * 10) / 10;
        totals.aqi = Math.round(totals.aqi);
        return { averages: totals, zones: allZoneData, weather: this.getWeather() };
    },

    pushHistory(data) {
        const now = new Date();
        const label = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') + ':' + String(now.getSeconds()).padStart(2, '0');
        this.historyLabels.push(label);
        for (let k of ['pm25', 'pm10', 'noise', 'aqi', 'co', 'no2', 'so2', 'o3']) {
            this.history[k].push(data[k]);
        }
        const maxLen = 40;
        if (this.historyLabels.length > maxLen) {
            this.historyLabels.shift();
            for (let k in this.history) this.history[k].shift();
        }
    },

    initHistory() {
        const now = new Date();
        for (let i = 39; i >= 0; i--) {
            const t = new Date(now.getTime() - i * 5000);
            const h = t.getHours();
            const tm = (h >= 8 && h <= 10) ? 1.3 : (h >= 17 && h <= 19) ? 1.25 : (h >= 22 || h <= 5) ? 0.6 : 1.0;
            const label = String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0') + ':' + String(t.getSeconds()).padStart(2, '0');
            this.historyLabels.push(label);
            this.history.pm25.push(Math.round((35 + Math.random() * 15) * tm * 10) / 10);
            this.history.pm10.push(Math.round((55 + Math.random() * 20) * tm * 10) / 10);
            this.history.noise.push(Math.round((60 + Math.random() * 12) * 10) / 10);
            this.history.aqi.push(Math.round((80 + Math.random() * 40) * tm));
            this.history.co.push(Math.round((1.5 + Math.random() * 1) * 100) / 100);
            this.history.no2.push(Math.round((25 + Math.random() * 15) * 10) / 10);
            this.history.so2.push(Math.round((10 + Math.random() * 8) * 10) / 10);
            this.history.o3.push(Math.round((35 + Math.random() * 20) * 10) / 10);
        }
    }
};

// --- ALERT ENGINE ---
const AlertEngine = {
    alerts: [],
    templates: [
        { type: 'critical', icon: 'fa-triangle-exclamation', msgs: [
            { title: 'PM2.5 Spike Detected', desc: 'Concentration exceeded 60 µg/m³ threshold' },
            { title: 'AQI Critical Level', desc: 'Air Quality Index above 150 - Unhealthy' },
            { title: 'CO Level Dangerous', desc: 'Carbon monoxide exceeding safe limits' },
            { title: 'SO₂ Emission Surge', desc: 'Sulfur dioxide levels critically high' }
        ]},
        { type: 'warning', icon: 'fa-circle-exclamation', msgs: [
            { title: 'Noise Warning', desc: 'Sound levels approaching 85 dB limit' },
            { title: 'PM10 Elevated', desc: 'Particulate matter rising above moderate range' },
            { title: 'NO₂ Increasing', desc: 'Nitrogen dioxide trending upward' },
            { title: 'Humidity Impact Alert', desc: 'High humidity amplifying pollutant readings' }
        ]},
        { type: 'info', icon: 'fa-circle-info', msgs: [
            { title: 'Sensor Calibration Complete', desc: 'All sensors recalibrated successfully' },
            { title: 'Wind Pattern Shift', desc: 'Prevailing winds changing - monitoring impact' },
            { title: 'Scheduled Maintenance', desc: 'Zone sensor check in 2 hours' },
            { title: 'Data Sync Complete', desc: 'Cloud storage synchronized with local sensors' }
        ]}
    ],

    init() {
        for (let i = 0; i < 5; i++) this.generate();
    },

    generate() {
        const cat = this.templates[Math.floor(Math.random() * this.templates.length)];
        const msg = cat.msgs[Math.floor(Math.random() * cat.msgs.length)];
        const zone = ZONES[Math.floor(Math.random() * ZONES.length)];
        const now = new Date();
        const time = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
        this.alerts.unshift({
            type: cat.type, icon: cat.icon,
            title: msg.title, desc: msg.desc + ' — ' + zone.name,
            time: time, zone: zone.name
        });
        if (this.alerts.length > 15) this.alerts.pop();
    }
};

// --- AI RECOMMENDATIONS ---
const AIRecommendations = {
    worker: [
        'High Noise Detected in Sector 4. <strong>Action:</strong> Ensure ear protection is worn. Reduce machinery load if shifts exceed 4 hours.',
        'PM2.5 levels elevated near exhaust vents. <strong>Action:</strong> Activate auxiliary filtration systems and use N95 masks in affected zones.',
        'CO levels trending upward in Zone B. <strong>Action:</strong> Increase ventilation and limit exposure time to 2-hour intervals.',
        'Noise pattern analysis shows peak during shift change. <strong>Action:</strong> Stagger machinery startup sequence to reduce cumulative noise.',
        'Temperature and humidity combination increasing pollutant density. <strong>Action:</strong> Deploy misting systems to suppress airborne particles.'
    ],
    resident: [
        'Air Quality dropping in industrial zone. <strong>Action:</strong> Close windows facing North. Avoid outdoor activities for the next 2 hours.',
        'Wind direction shifting pollutants toward residential area. <strong>Action:</strong> Stay indoors and activate air purifiers if available.',
        'Overnight PM10 levels expected to rise. <strong>Action:</strong> Seal windows before 10 PM and run indoor air circulation.',
        'Noise from industrial operations exceeding buffer zone limits. <strong>Action:</strong> Report to environmental officer if persistent beyond 30 minutes.',
        'Weekend maintenance at Plant D may cause temporary SO₂ spikes. <strong>Action:</strong> Limit outdoor activities between 9 AM - 1 PM Saturday.'
    ],
    getRandom(role) {
        const list = (role === 'Worker' || role === 'Senior Engineer') ? this.worker : this.resident;
        return list[Math.floor(Math.random() * list.length)];
    }
};

// --- AUTH NAVIGATION ---
function showLogin() {
    document.getElementById('auth-selection').style.display = 'none';
    document.getElementById('signup-form').style.display = 'none';
    document.getElementById('login-form').style.display = 'block';
}
function showSignup() {
    document.getElementById('auth-selection').style.display = 'none';
    document.getElementById('login-form').style.display = 'none';
    document.getElementById('signup-form').style.display = 'block';
}
function showSelection() {
    document.getElementById('login-form').style.display = 'none';
    document.getElementById('signup-form').style.display = 'none';
    document.getElementById('auth-selection').style.display = 'flex';
}

// --- LOGIN/SIGNUP ---
document.getElementById('login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    const name = document.getElementById('login-name').value;
    const pass = document.getElementById('login-password').value;
    const user = registeredUsers.find(u => u.name === name && u.password === pass);
    if (user) { currentUser = user; enterApp(); }
    else { alert("Invalid credentials. Try 'Admin' / '123' or create a new account."); }
});

document.getElementById('signup-form').addEventListener('submit', function (e) {
    e.preventDefault();
    const newUser = {
        name: document.getElementById('signup-name').value,
        role: document.getElementById('signup-role').value,
        phone: document.getElementById('signup-phone').value,
        emergency: document.getElementById('signup-emergency').value,
        password: document.getElementById('signup-password').value
    };
    registeredUsers.push(newUser);
    alert("Account created! Please login with your new credentials.");
    showLogin();
});

// --- APP ENTRY ---
function enterApp() {
    document.getElementById('display-name').textContent = currentUser.name;
    document.getElementById('display-role').textContent = currentUser.role;
    document.getElementById('setting-phone').value = currentUser.phone;
    document.getElementById('setting-emergency').value = currentUser.emergency;
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app-container').classList.add('active');

    // Init
    DataEngine.initHistory();
    AlertEngine.init();
    initCharts();
    updateAll();
    setInterval(updateAll, 3000);
    setInterval(() => { AlertEngine.generate(); renderAlerts(); }, 12000);
    setInterval(() => {
        document.getElementById('ai-text').innerHTML = AIRecommendations.getRandom(currentUser.role);
    }, 15000);
    document.getElementById('ai-text').innerHTML = AIRecommendations.getRandom(currentUser.role);
}

// --- NAVIGATION ---
function showPage(pageId) {
    document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active-view'));
    document.getElementById(pageId + '-view').classList.add('active-view');
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    const navEl = document.getElementById('nav-' + pageId);
    if (navEl) navEl.classList.add('active');
    if (pageId === 'analytics' && window.mainChart) mainChart.resize();
}

// --- AQI STATUS HELPERS ---
function getAQIStatus(aqi) {
    if (aqi <= 50) return { label: 'Good', cls: 'status-good', color: '#10b981' };
    if (aqi <= 100) return { label: 'Moderate', cls: 'status-moderate', color: '#f59e0b' };
    if (aqi <= 150) return { label: 'Unhealthy', cls: 'status-unhealthy', color: '#f97316' };
    return { label: 'Hazardous', cls: 'status-hazardous', color: '#ef4444' };
}
function getZoneClass(aqi) {
    if (aqi <= 50) return 'zone-good';
    if (aqi <= 100) return 'zone-moderate';
    if (aqi <= 150) return 'zone-unhealthy';
    return 'zone-hazardous';
}
function getZoneStatusClass(aqi) {
    if (aqi <= 50) return 'good';
    if (aqi <= 100) return 'moderate';
    if (aqi <= 150) return 'unhealthy';
    return 'hazardous';
}

// --- CHARTS ---
let mainChart, noiseBarChart, doughnutChart;
const chartColors = {
    pm25: { border: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
    pm10: { border: '#f97316', bg: 'rgba(249,115,22,0.1)' },
    noise: { border: '#10b981', bg: 'rgba(16,185,129,0.1)' },
    aqi: { border: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
    co: { border: '#8b5cf6', bg: 'rgba(139,92,246,0.1)' },
    no2: { border: '#f59e0b', bg: 'rgba(245,158,11,0.1)' }
};
const chartDefaults = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { labels: { color: '#8896ab', font: { family: 'Inter', weight: '600', size: 11 }, padding: 16, usePointStyle: true, pointStyle: 'circle' } } },
    scales: { y: { grid: { color: 'rgba(148,163,184,0.08)' }, ticks: { color: '#8896ab', font: { family: 'Inter', size: 11 } } }, x: { grid: { color: 'rgba(148,163,184,0.05)' }, ticks: { color: '#8896ab', font: { family: 'Inter', size: 10 }, maxRotation: 0 } } },
    animation: { duration: 800 }
};

function initCharts() {
    const ctx1 = document.getElementById('mainChart').getContext('2d');
    mainChart = new Chart(ctx1, {
        type: 'line',
        data: {
            labels: DataEngine.historyLabels,
            datasets: [
                { label: 'PM 2.5 (µg/m³)', data: DataEngine.history.pm25, borderColor: chartColors.pm25.border, backgroundColor: chartColors.pm25.bg, borderWidth: 2, tension: 0.4, fill: true, pointRadius: 0 },
                { label: 'PM 10 (µg/m³)', data: DataEngine.history.pm10, borderColor: chartColors.pm10.border, backgroundColor: chartColors.pm10.bg, borderWidth: 2, tension: 0.4, fill: true, pointRadius: 0 },
                { label: 'AQI', data: DataEngine.history.aqi, borderColor: chartColors.aqi.border, backgroundColor: chartColors.aqi.bg, borderWidth: 2, tension: 0.4, fill: true, pointRadius: 0 }
            ]
        },
        options: chartDefaults
    });

    const ctx2 = document.getElementById('noiseChart').getContext('2d');
    noiseBarChart = new Chart(ctx2, {
        type: 'bar',
        data: {
            labels: ZONES.map(z => z.name.split(' ').slice(0, 2).join(' ')),
            datasets: [{ label: 'Noise (dB)', data: ZONES.map(() => 60), backgroundColor: ZONES.map(() => 'rgba(16,185,129,0.4)'), borderColor: ZONES.map(() => '#10b981'), borderWidth: 1, borderRadius: 6 }]
        },
        options: { ...chartDefaults, plugins: { ...chartDefaults.plugins, legend: { display: false } }, scales: { ...chartDefaults.scales, y: { ...chartDefaults.scales.y, max: 100 } } }
    });

    const ctx3 = document.getElementById('doughnutChart').getContext('2d');
    doughnutChart = new Chart(ctx3, {
        type: 'doughnut',
        data: {
            labels: ['PM 2.5', 'PM 10', 'CO', 'NO₂', 'SO₂', 'O₃'],
            datasets: [{ data: [30, 25, 10, 15, 8, 12], backgroundColor: ['#ef4444', '#f97316', '#8b5cf6', '#f59e0b', '#14b8a6', '#3b82f6'], borderWidth: 0, hoverOffset: 8 }]
        },
        options: { responsive: true, maintainAspectRatio: false, cutout: '65%', plugins: { legend: { position: 'bottom', labels: { color: '#8896ab', font: { family: 'Inter', size: 11 }, padding: 12, usePointStyle: true } } } }
    });
}

// --- UPDATE ALL ---
function updateAll() {
    const snapshot = DataEngine.getAggregated();
    const avg = snapshot.averages;
    const w = snapshot.weather;
    DataEngine.pushHistory(avg);

    // KPI Cards
    updateKPI('aqi', avg.aqi, '', getAQIStatus(avg.aqi));
    updateKPI('pm25', avg.pm25, ' µg/m³');
    updateKPI('pm10', avg.pm10, ' µg/m³');
    updateKPI('noise', avg.noise, ' dB');
    updateKPI('co', avg.co, ' ppm');
    updateKPI('no2', avg.no2, ' ppb');
    updateKPI('so2', avg.so2, ' ppb');
    updateKPI('o3', avg.o3, ' ppb');

    // Weather
    document.getElementById('w-temp').textContent = w.temperature + '°C';
    document.getElementById('w-humidity').textContent = w.humidity + '%';
    document.getElementById('w-wind').textContent = w.windSpeed + ' km/h ' + w.windDir;
    document.getElementById('w-pressure').textContent = Math.round(1013 + Math.sin(Date.now()/100000)*5) + ' hPa';

    // Time
    const now = new Date();
    document.getElementById('last-update-time').textContent = 'Last update: ' + now.toLocaleTimeString();

    // Gauge
    updateGauge(avg.aqi);

    // Alert count
    const critCount = AlertEngine.alerts.filter(a => a.type === 'critical').length;
    document.getElementById('alert-count').textContent = critCount;
    const navBadge = document.getElementById('alert-badge');
    if (navBadge) navBadge.textContent = AlertEngine.alerts.length;

    // Charts
    if (mainChart) { mainChart.data.labels = DataEngine.historyLabels; mainChart.update('none'); }
    if (noiseBarChart) {
        const noiseData = snapshot.zones.map(z => z.data.noise);
        const noiseBg = noiseData.map(n => n > 80 ? 'rgba(239,68,68,0.4)' : n > 65 ? 'rgba(245,158,11,0.4)' : 'rgba(16,185,129,0.4)');
        const noiseBorder = noiseData.map(n => n > 80 ? '#ef4444' : n > 65 ? '#f59e0b' : '#10b981');
        noiseBarChart.data.datasets[0].data = noiseData;
        noiseBarChart.data.datasets[0].backgroundColor = noiseBg;
        noiseBarChart.data.datasets[0].borderColor = noiseBorder;
        noiseBarChart.update('none');
    }
    if (doughnutChart) {
        doughnutChart.data.datasets[0].data = [avg.pm25, avg.pm10, avg.co * 20, avg.no2, avg.so2, avg.o3];
        doughnutChart.update('none');
    }

    // Zones
    renderZones(snapshot.zones);

    // Pipeline status
    updatePipeline(avg);
}

function updateKPI(id, value, suffix, statusObj) {
    const el = document.getElementById('kpi-' + id);
    if (el) el.textContent = value + (suffix || '');
    if (statusObj) {
        const statusEl = document.getElementById('status-' + id);
        if (statusEl) { statusEl.textContent = statusObj.label; statusEl.className = 'status-pill ' + statusObj.cls; }
    }
}

function updateGauge(aqi) {
    const gauge = document.getElementById('gauge-arc');
    if (!gauge) return;
    const maxAQI = 300;
    const pct = Math.min(aqi / maxAQI, 1);
    const angle = pct * 180;
    const rad = (angle - 180) * Math.PI / 180;
    const r = 70;
    const cx = 90, cy = 90;
    const x = cx + r * Math.cos(rad);
    const y = cy + r * Math.sin(rad);
    const largeArc = angle > 180 ? 1 : 0;
    const d = `M ${cx - r} ${cy} A ${r} ${r} 0 ${largeArc} 1 ${x} ${y}`;
    gauge.setAttribute('d', d);
    const status = getAQIStatus(aqi);
    gauge.setAttribute('stroke', status.color);
    const valEl = document.getElementById('gauge-val');
    if (valEl) { valEl.textContent = aqi; valEl.style.color = status.color; }
}

function renderZones(zones) {
    const container = document.getElementById('zone-grid');
    if (!container) return;
    container.innerHTML = zones.map(z => {
        const s = getAQIStatus(z.data.aqi);
        return `<div class="zone-card ${getZoneClass(z.data.aqi)}">
            <div class="zone-status ${getZoneStatusClass(z.data.aqi)}"></div>
            <div class="zone-name">${z.name}</div>
            <div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:10px">${z.type}</div>
            <div class="zone-stats">
                <div class="zone-stat"><div class="zone-stat-value" style="color:${s.color}">${z.data.aqi}</div>AQI</div>
                <div class="zone-stat"><div class="zone-stat-value">${z.data.noise} dB</div>Noise</div>
                <div class="zone-stat"><div class="zone-stat-value">${z.data.pm25}</div>PM 2.5</div>
                <div class="zone-stat"><div class="zone-stat-value">${z.data.co} ppm</div>CO</div>
            </div>
        </div>`;
    }).join('');
}

function renderAlerts() {
    const container = document.getElementById('alert-list');
    if (!container) return;
    container.innerHTML = AlertEngine.alerts.map(a => `
        <div class="alert-item ${a.type}">
            <div class="alert-icon"><i class="fa-solid ${a.icon}"></i></div>
            <div class="alert-content"><h4>${a.title}</h4><p>${a.desc}</p></div>
            <div class="alert-time">${a.time}</div>
        </div>
    `).join('');
}

function updatePipeline(data) {
    const steps = document.querySelectorAll('.pipeline-icon');
    steps.forEach((s, i) => {
        s.classList.add('active');
        setTimeout(() => s.classList.remove('active'), 1500 + i * 400);
    });
    const pipeStatus = document.getElementById('pipe-status');
    if (pipeStatus) {
        const status = getAQIStatus(data.aqi);
        pipeStatus.textContent = `Current AQI: ${data.aqi} (${status.label}) — ${data.aqi > 100 ? 'Mitigation actions activated' : 'System nominal, monitoring active'}`;
    }
}

// --- SETTINGS ---
function resetSmartBox(btn) {
    const orig = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Resetting...';
    btn.style.opacity = '0.7';
    setTimeout(() => {
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Reset Complete';
        btn.style.borderColor = 'var(--accent-green)'; btn.style.color = 'var(--accent-green)';
        setTimeout(() => { btn.innerHTML = orig; btn.style.borderColor = 'var(--accent-red)'; btn.style.color = 'var(--accent-red)'; btn.style.opacity = '1'; }, 2000);
    }, 2000);
}
