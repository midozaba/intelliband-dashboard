// serial.js - Web Serial API connection to ESP32

let port = null;
let reader = null;
let keepReading = true;
let isConnected = false;

async function connectSerial() {
    const btnBox = document.getElementById('btn-connect');
    const deviceStatus = document.getElementById('device-status');
    const statusText = document.getElementById('status-text');
    const statusDot = document.getElementById('status-dot');
    
    if (isConnected) {
        // Disconnect logic
        keepReading = false;
        if (reader) await reader.cancel();
        if (port) await port.close();
        
        isConnected = false;
        btnBox.innerText = 'Connect ESP32';
        deviceStatus.innerText = 'Offline';
        statusText.innerText = 'Disconnected';
        statusDot.className = 'status-dot disconnected';
        return;
    }

    try {
        // Request specific serial port
        port = await navigator.serial.requestPort();
        await port.open({ baudRate: 115200 }); // standard high-speed baud
        
        isConnected = true;
        keepReading = true;
        btnBox.innerText = 'Disconnect ESP32';
        deviceStatus.innerText = 'Connected via USB';
        statusText.innerText = 'Connected';
        statusDot.className = 'status-dot connected';
        
        // Begin read loop
        readDataLoop();
    } catch (err) {
        console.error('Serial port error:', err);
        alert('Failed to connect to generic serial port. Ensure nothing else is using it.');
    }
}

async function readDataLoop() {
    // Pipe bytes through a TextDecoderStream
    const textDecoder = new TextDecoderStream();
    const readableStreamClosed = port.readable.pipeTo(textDecoder.writable);
    reader = textDecoder.readable.getReader();
    
    let buffer = '';
    
    try {
        while (keepReading) {
            const { value, done } = await reader.read();
            if (done) {
                // Reader been canceled
                break;
            }
            
            if (value) {
                buffer += value;
                let lines = buffer.split('\n');
                
                // Pop the last incomplete line and leave it in the buffer
                buffer = lines.pop(); 
                
                for (let line of lines) {
                    parseData(line.trim());
                }
            }
        }
    } catch (error) {
         console.warn('Read loop error / Device disconnected', error);
         handleDisconnect();
    } finally {
        reader.releaseLock();
    }
}

function parseData(line) {
    if (!line) return;
    
    try {
        // We expect stringified JSON: {"acc": 1.1, "gyro": 20, "risk": "SAFE", "score": 15}
        const data = JSON.parse(line);
        if (data && typeof data.acc === 'number' && typeof data.gyro === 'number') {
             UI.updateUI(data.acc, data.gyro, data.risk, data.score);
             ChartEngine.updateChart(data.acc, data.gyro);
        }
    } catch (e) {
        // Non-JSON or incomplete line, just logging to console
    }
}

function handleDisconnect() {
    isConnected = false;
    document.getElementById('btn-connect').innerText = 'Connect ESP32';
    document.getElementById('device-status').innerText = 'Connection Lost';
    document.getElementById('status-text').innerText = 'Disconnected';
    document.getElementById('status-dot').className = 'status-dot disconnected';
}

window.SerialAPI = { connectSerial };
