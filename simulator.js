const dgram = require('dgram');
const client = dgram.createSocket('udp4');

const PORT = 5000;
const HOST = '127.0.0.1';

let sequenceId = 0;

console.log(`[SIMULATOR] Starting 60Hz BINARY telemetry simulator sending to ${HOST}:${PORT}...`);
console.log(`[SIMULATOR] Press Ctrl+C to stop.`);

// State variables for smooth generation
let t = 0; // time variable
let baseTemp = 60;
let batteryVoltage = 410; // starts full

setInterval(() => {
    sequenceId++;
    t += 0.016; // 60Hz step

    // Organic Race Simulation using combined sine waves
    const trackProfile = Math.sin(t * 0.1) * 0.5 + Math.sin(t * 0.3) * 0.3 + Math.sin(t * 0.7) * 0.2;

    let speed = 105 + (trackProfile * 45) + (Math.random() * 1.5 - 0.75);
    
    const throttleProfile = Math.sin(t * 0.1 + 0.5) * 0.5 + Math.sin(t * 0.3 + 0.3) * 0.3 + Math.sin(t * 0.7 + 0.1) * 0.2;
    let throttleRaw = 60 + (throttleProfile * 50) + (Math.random() * 4);
    let throttle = Math.min(100, Math.max(0, throttleRaw)) / 100; // 0.0 to 1.0
    
    let gear = Math.max(1, Math.ceil(speed / 30));
    let rpmBase = (speed / (gear * 30)) * 12000;
    if (rpmBase < 4000) rpmBase = 4000;
    let rpm = rpmBase + (throttle * 1500) + (Math.random() * 150 - 75);
    if (rpm > 14000) rpm = 14000 + Math.random() * 200;
    
    const targetTemp = 75 + (rpm / 14000) * 35;
    baseTemp += (targetTemp - baseTemp) * 0.005;
    let motorTemp = baseTemp + (Math.random() * 0.4 - 0.2);

    const voltageSag = throttle * 8;
    batteryVoltage -= (throttle * 0.005);
    if (batteryVoltage < 300) batteryVoltage = 300;
    let batteryV = batteryVoltage - voltageSag + (Math.random() * 0.5 - 0.25);
    
    let fault = 0;

    // Rare fault logic
    if (Math.random() < 0.0001) {
        fault = 1;
    }

    // PACK INTO BINARY (28 bytes)
    // 0-3: sequence_id (Uint32)
    // 4-7: rpm (Float32)
    // 8-11: speed (Float32)
    // 12-15: motor_temp (Float32)
    // 16-19: battery_voltage (Float32)
    // 20-23: throttle (Float32)
    // 24-27: fault (Uint32)
    const buffer = Buffer.allocUnsafe(28);
    buffer.writeUInt32LE(sequenceId, 0);
    buffer.writeFloatLE(rpm, 4);
    buffer.writeFloatLE(speed, 8);
    buffer.writeFloatLE(motorTemp, 12);
    buffer.writeFloatLE(batteryV, 16);
    buffer.writeFloatLE(throttle, 20);
    buffer.writeUInt32LE(fault, 24);

    client.send(buffer, 0, buffer.length, PORT, HOST, (err) => {
        if (err) {
            console.error('[SIMULATOR ERROR]', err);
        } else if (sequenceId % 60 === 0) {
            console.log(`[SIMULATOR] Sent Packet #${sequenceId}: Speed=${speed.toFixed(1)} km/h, RPM=${rpm.toFixed(0)}, Temp=${motorTemp.toFixed(1)}°C`);
        }
    });

}, 16); // ~60 Hz
