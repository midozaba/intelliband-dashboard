// ui.js - Handles DOM updates, SVG gauge, table, and alarm

// Audio context management
let audioCtx = null;
let isAlarmPlaying = false;
let isMuted = false;

// Session Tracking
let sessionStats = {
    totalEvents: 0,
    highestRisk: 0,
    accSum: 0,
    dangerEvents: 0,
    startTime: Date.now()
};
let eventHistory = [];
let lastRiskState = 'SAFE';

function toggleSound() {
    isMuted = !isMuted;
    if (isMuted) stopAlarm();
    return isMuted;
}

function initAudio() {
    if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContext();
    }
}

function playAlarm() {
    if (isAlarmPlaying || isMuted) return;
    initAudio();
    
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    
    isAlarmPlaying = true;
    
    // Create rhythmic beep pattern using setInterval
    window.alarmInterval = setInterval(() => {
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        osc.type = 'square';
        osc.frequency.setValueAtTime(800, audioCtx.currentTime); // 800Hz beep tone
        
        // Volume envelope (0.2s beep)
        gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.5, audioCtx.currentTime + 0.02);
        gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime + 0.15);
        gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.2);
        
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        osc.start();
        osc.stop(audioCtx.currentTime + 0.25);
    }, 500); // Repeat every 500ms
}

function stopAlarm() {
    if (!isAlarmPlaying) return;
    clearInterval(window.alarmInterval);
    isAlarmPlaying = false;
}

function updateUI(acc, gyro, risk, score) {
    // Session Stats Update
    sessionStats.totalEvents++;
    if (score > sessionStats.highestRisk) sessionStats.highestRisk = score;
    sessionStats.accSum += acc;
    
    if (risk === 'DANGER' && lastRiskState !== 'DANGER') {
        sessionStats.dangerEvents++;
        updateDangerBadge();
        
        // Notify Onyx AI Assistant
        if (window.Onyx && window.Onyx.notifyDanger) {
            window.Onyx.notifyDanger();
        }
    }
    lastRiskState = risk;

    const avgAcc = sessionStats.accSum / sessionStats.totalEvents;
    const duration = Math.floor((Date.now() - sessionStats.startTime) / 1000);
    const mins = String(Math.floor(duration / 60)).padStart(2, '0');
    const secs = String(duration % 60).padStart(2, '0');

    // Update Stats Card if present
    const statTotalEl = document.getElementById('stat-total-events');
    if (statTotalEl) {
        statTotalEl.innerText = sessionStats.totalEvents;
        document.getElementById('stat-high-score').innerText = sessionStats.highestRisk + '%';
        document.getElementById('stat-avg-acc').innerText = avgAcc.toFixed(2);
        document.getElementById('stat-duration').innerText = mins + ':' + secs;
    }

    // 1. Update live text metrics
    const accElVal = document.getElementById('acc-val');
    const gyroElVal = document.getElementById('gyro-val');
    if(accElVal && gyroElVal) {
        accElVal.innerText = acc.toFixed(2);
        gyroElVal.innerText = Math.round(gyro);
        
        // Add visual flash class to metric values to highlight update
        accElVal.classList.remove('updated');
        void accElVal.offsetWidth; // trigger reflow
        accElVal.classList.add('updated');
    }
    
    // 2. Update Risk Badge & Score
    const riskBadge = document.getElementById('risk-badge');
    const gaugeFill = document.getElementById('risk-gauge-fill');
    const scoreVal = document.getElementById('risk-score-val');
    const appBody = document.getElementById('app-body');
    const dangerOverlay = document.getElementById('danger-overlay');
    const riskCard = document.getElementById('risk-card');
    
    scoreVal.innerText = score;
    
    // Reset classes
    riskBadge.classList.remove('safe', 'warning', 'danger');
    gaugeFill.classList.remove('safe', 'warning', 'danger');
    
    // Apply new class
    const riskLower = risk.toLowerCase();
    riskBadge.classList.add(riskLower);
    gaugeFill.classList.add(riskLower);
    riskBadge.innerText = risk.toUpperCase();
    
    // Calculate SVG Stroke Dashoffset for 0-100%
    // Circumference defined in CSS is ~251.32 (radius 40, 2*pi*40)
    const circumference = 251.32;
    const offset = circumference - (score / 100) * circumference;
    gaugeFill.style.strokeDashoffset = offset;
    
    // 3. Danger State Audio & Visuals
    if (risk === 'DANGER') {
        appBody.classList.add('danger-shake');
        dangerOverlay.classList.add('active');
        riskCard.classList.add('danger-pulse');
        playAlarm();
    } else {
        appBody.classList.remove('danger-shake');
        dangerOverlay.classList.remove('active');
        riskCard.classList.remove('danger-pulse');
        stopAlarm();
    }
    
    // 4. Update History Table
    addToHistory(acc, gyro, risk, score);
}

function updateDangerBadge() {
    const badge = document.getElementById('danger-badge');
    if (badge) {
        badge.innerText = sessionStats.dangerEvents;
        badge.classList.remove('bounce');
        void badge.offsetWidth; // trigger reflow
        badge.classList.add('bounce');
    }
}

function addToHistory(acc, gyro, risk, score) {
    const tbody = document.getElementById('history-tbody');
    const tr = document.createElement('tr');
    
    const now = new Date();
    // Format timestamp
    const timeStr = now.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute:'2-digit', second:'2-digit' });
    const riskClass = risk.toLowerCase();
    
    tr.innerHTML = `
        <td>${timeStr}</td>
        <td><span class="history-risk ${riskClass}">${risk}</span></td>
        <td>${score}%</td>
        <td>${acc.toFixed(2)}</td>
        <td>${Math.round(gyro)}</td>
    `;
    
    if (tbody) {
        tbody.prepend(tr); // Insert at top
        // Enforce max 10 rows per spec
        while (tbody.children.length > 10) {
            tbody.removeChild(tbody.lastChild);
        }
    }

    // Add to internal array for Export and Mini Chart
    eventHistory.unshift({ time: timeStr, risk, score, acc, gyro });
    
    updateMiniChart();
}

function updateMiniChart() {
    const miniChart = document.getElementById('risk-mini-chart');
    if (!miniChart) return;
    miniChart.innerHTML = '';
    
    // Take up to 10 and reverse so oldest is on the left
    const recent = eventHistory.slice(0, 10).reverse();
    
    recent.forEach(evt => {
        const bar = document.createElement('div');
        bar.className = 'mini-bar';
        const height = Math.max(10, evt.score);
        bar.style.height = height + '%';
        
        if (evt.risk === 'DANGER') bar.style.backgroundColor = 'var(--danger-color)';
        else if (evt.risk === 'WARNING') bar.style.backgroundColor = 'var(--warning-color)';
        else bar.style.backgroundColor = 'var(--safe-color)';
        
        miniChart.appendChild(bar);
    });
}

function exportPDF() {
    if (!window.jspdf) {
        alert("jsPDF library not loaded.");
        return;
    }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("IntelliBand Event Report", 20, 20);
    
    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    const now = new Date().toLocaleString();
    doc.text(`Exported on: ${now}`, 20, 30);
    
    doc.text(`Total Events Recorded: ${sessionStats.totalEvents}`, 20, 45);
    doc.text(`Highest Risk Score: ${sessionStats.highestRisk}%`, 20, 52);
    doc.text(`DANGER Events count: ${sessionStats.dangerEvents}`, 20, 59);
    
    doc.line(20, 65, 190, 65);
    
    doc.setFont("helvetica", "bold");
    doc.text("Time", 20, 75);
    doc.text("Risk", 70, 75);
    doc.text("Score", 110, 75);
    doc.text("Accel (g)", 140, 75);
    doc.text("Gyro (d/s)", 170, 75);
    
    doc.setFont("helvetica", "normal");
    let y = 85;
    
    // Export full history up to 50 items
    eventHistory.slice(0, 50).forEach(evt => {
        if (y > 280) {
            doc.addPage();
            y = 20;
        }
        doc.text(evt.time, 20, y);
        doc.text(evt.risk, 70, y);
        doc.text(evt.score + "%", 110, y);
        doc.text(evt.acc.toFixed(2), 140, y);
        doc.text(Math.round(evt.gyro).toString(), 170, y);
        y += 10;
    });
    
    doc.save("IntelliBand-Report.pdf");
}

// Expose updateUI and features globally
window.UI = { updateUI, toggleSound, exportPDF };
