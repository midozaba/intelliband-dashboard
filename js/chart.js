// chart.js - Real-time Data Visualization using Chart.js

let motionChart = null;
const MAX_DATA_POINTS = 30; // Keeps last 30 data points as requested

function initChart() {
    const canvas = document.getElementById('motionChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    motionChart = new Chart(ctx, {
        type: 'line',
        data: {
            // Pre-fill empty labels to show static X axis initially
            labels: Array(MAX_DATA_POINTS).fill(''),
            datasets: [
                {
                    label: 'Acceleration (g)',
                    borderColor: '#3b82f6', // Bright Blue
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    borderWidth: 2,
                    pointRadius: 0, // hide dots for smooth line
                    pointHitRadius: 10,
                    tension: 0.3, // smooth curves
                    data: Array(MAX_DATA_POINTS).fill(0),
                    yAxisID: 'y'
                },
                {
                    label: 'Angular Velocity (°/s)',
                    borderColor: '#ff3c3c', // Danger Red
                    backgroundColor: 'rgba(255, 60, 60, 0.1)',
                    borderWidth: 2,
                    pointRadius: 0,
                    pointHitRadius: 10,
                    tension: 0.3,
                    data: Array(MAX_DATA_POINTS).fill(0),
                    yAxisID: 'y1'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                // Set duration to 0 for instantaneous real-time updates
                duration: 0 
            },
            interaction: {
                mode: 'index',
                intersect: false,
            },
            scales: {
                x: {
                    display: false, // Clean look without X grid
                },
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { color: '#94a3b8' },
                    title: { display: true, text: 'Acceleration (g)', color: '#94a3b8' },
                    suggestedMin: 0,
                    suggestedMax: 3
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    grid: { drawOnChartArea: false }, // Prevent overlapping grid lines
                    ticks: { color: '#94a3b8' },
                    title: { display: true, text: 'Angular Vel (°/s)', color: '#94a3b8' },
                    suggestedMin: 0,
                    suggestedMax: 400
                }
            },
            plugins: {
                legend: {
                    labels: { color: '#f8fafc', font: { family: 'Inter' } }
                },
                tooltip: {
                    enabled: true,
                    mode: 'index'
                }
            }
        }
    });
}

function updateChart(acc, gyro) {
    if (!motionChart) return;
    
    const accDataset = motionChart.data.datasets[0].data;
    const gyroDataset = motionChart.data.datasets[1].data;
    
    // Shift data window and append new values
    accDataset.shift();
    accDataset.push(acc);
    
    gyroDataset.shift();
    gyroDataset.push(gyro);
    
    motionChart.update();
}

// Expose module globally
window.ChartEngine = { initChart, updateChart };
