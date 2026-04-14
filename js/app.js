// app.js - Main Application Lifecycle and Event Bindings

document.addEventListener('DOMContentLoaded', () => {
    
    // -- Cross-page core features (Loading, Theme) --
    
    // 1. Loading Screen Fader
    const loadingScreen = document.getElementById('loading-screen');
    if (loadingScreen) {
        setTimeout(() => {
            loadingScreen.classList.add('fade-out');
            setTimeout(() => { loadingScreen.style.display = 'none'; }, 500); // Wait for transition
        }, 2000); // 2 second delay as specified
    }

    // 2. Theme Management
    const themeBtn = document.getElementById('btn-theme');
    const rootClass = document.documentElement.classList; // or body
    
    // Load preference
    if (localStorage.getItem('theme') === 'light') {
        document.documentElement.classList.add('light-mode');
        document.body.classList.add('light-mode');
    }

    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            document.documentElement.classList.toggle('light-mode');
            document.body.classList.toggle('light-mode');
            
            if (document.body.classList.contains('light-mode')) {
                localStorage.setItem('theme', 'light');
            } else {
                localStorage.setItem('theme', 'dark');
            }
        });
    }

    // -- Dashboard Specific Features -- 
    if (typeof UI !== 'undefined') {

        // Sound Toggle
        const soundBtn = document.getElementById('btn-sound');
        if (soundBtn) {
            soundBtn.addEventListener('click', () => {
                const isMuted = UI.toggleSound();
                soundBtn.innerText = isMuted ? '🔇' : '🔊';
            });
        }

        // Export PDF
        const exportBtn = document.getElementById('btn-export');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                UI.exportPDF();
            });
        }
    
        // Initialize Chart.js Visualization Engine
        if (typeof ChartEngine !== 'undefined') {
            ChartEngine.initChart();
        }
        
        // Set default UI State (Zero-state)
        UI.updateUI(0, 0, 'SAFE', 0);
        
        // Bind Simulator Start/Stop Button
        const simulateBtn = document.getElementById('btn-simulate');
        if (simulateBtn) {
            simulateBtn.addEventListener('click', () => {
                // Web Browsers enforce a user-gesture requirement to play audio.
        // We initialize/resume a dummy AudioContext here to unlock sound for alarms.
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) {
            let dummyCtx = new AudioContext();
            dummyCtx.resume().catch(e => console.warn('Audio resume error', e));
        }
        
        Simulator.toggleSimulation();
    });
}
    
        // Bind Hardware Serial Web Connect Button
        const connectBtn = document.getElementById('btn-connect');
        if (connectBtn) {
            // Feature detection for Web Serial API
            if ('serial' in navigator) {
                connectBtn.addEventListener('click', async () => {
                    if (typeof SerialAPI !== 'undefined') {
                        await SerialAPI.connectSerial();
                    }
                });
            } else {
                // Fallback UI for gracefully handling unsupported browsers (Safari/Firefox)
                connectBtn.title = "Not supported in this browser";
                connectBtn.style.opacity = '0.5';
                connectBtn.style.cursor = 'not-allowed';
                connectBtn.addEventListener('click', () => {
                    alert('The Web Serial API is currently only supported in Chrome, Edge, and Opera desktop browsers.');
                });
            }
        }
    } // End Dashboard Specific
});
