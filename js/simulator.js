// simulator.js - Mock data generator for testing without ESP32

let simInterval = null;
let isSimulating = false;

// 0: SAFE, 1: WARNING, 2: DANGER, 3: SAFE
function getSimulatedData() {
    let acc, gyro, score, risk;
    
    // Auto cycle logic: cycle every ~5 seconds
    const phase = Math.floor(Date.now() / 5000) % 4;
    
    if (phase === 0 || phase === 3) {
        // SAFE: acc 0.97–1.02g, gyro 1–10°/s, score 10–20%
        acc = 0.97 + Math.random() * 0.05;
        gyro = 1 + Math.random() * 9;
        score = Math.floor(10 + Math.random() * 11);
        risk = 'SAFE';
    } else if (phase === 1) {
        // WARNING: acc 1.1–1.4g, gyro 30–120°/s, score 40–70%
        acc = 1.1 + Math.random() * 0.3;
        gyro = 30 + Math.random() * 90;
        score = Math.floor(40 + Math.random() * 31);
        risk = 'WARNING';
    } else {
        // DANGER: acc 1.5–2.5g, gyro 150–350°/s, score 80–100%
        acc = 1.5 + Math.random() * 1.0;
        gyro = 150 + Math.random() * 200;
        score = Math.floor(80 + Math.random() * 21);
        risk = 'DANGER';
    }
    
    return { acc, gyro, risk, score };
}

function toggleSimulation() {
    const btnBox = document.getElementById('btn-simulate');
    const deviceStatus = document.getElementById('device-status');
    const statusText = document.getElementById('status-text');
    const statusDot = document.getElementById('status-dot');
    
    if (isSimulating) {
        // Stop simulation
        clearInterval(simInterval);
        isSimulating = false;
        
        // Reset UI attributes
        btnBox.innerText = 'Start Simulation';
        btnBox.classList.remove('running');
        deviceStatus.innerText = 'Offline';
        statusText.innerText = 'Disconnected';
        statusDot.className = 'status-dot disconnected';
        
        // Reset UI gauges visually
        UI.updateUI(0, 0, 'SAFE', 0); 
    } else {
        // Start simulation
        isSimulating = true;
        
        // Configure UI attributes for running state
        btnBox.innerText = 'Stop Simulation';
        btnBox.classList.add('running');
        deviceStatus.innerText = 'Simulating...';
        statusText.innerText = 'Simulated Data';
        statusDot.className = 'status-dot connected'; 
        
        // Emit data every 500ms
        simInterval = setInterval(() => {
            const data = getSimulatedData();
            // Route data to UI and Chart
            UI.updateUI(data.acc, data.gyro, data.risk, data.score);
            ChartEngine.updateChart(data.acc, data.gyro);
        }, 500); 
    }
}

// Expose globally
window.Simulator = { toggleSimulation };
