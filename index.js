/**
 * KOU Racing End-to-End Binary Telemetry Gateway
 * Captures RAW BINARY UDP packets, broadcasts them directly over WebSockets,
 * and asynchronously saves them to InfluxDB.
 */

require('dotenv').config();
const dgram = require('dgram');
const { WebSocketServer } = require('ws');
const { InfluxDB, Point } = require('@influxdata/influxdb-client');

const UDP_PORT = 5000;
const WS_PORT = 3005;

// InfluxDB Configuration
const INFLUX_TOKEN = process.env.INFLUX_TOKEN;
const INFLUX_ORG = process.env.INFLUX_ORG || 'KOURACING';
const INFLUX_BUCKET = process.env.INFLUX_BUCKET || 'telemetry_data';
const INFLUX_URL = process.env.INFLUX_URL || 'http://influxdb:8086';

const influxClient = new InfluxDB({ url: INFLUX_URL, token: INFLUX_TOKEN });
const writeApi = influxClient.getWriteApi(INFLUX_ORG, INFLUX_BUCKET, 'ns', {
    batchSize: 100,
    flushInterval: 500,
    maxBufferLines: 50000,
});

// Create WebSocket server
const wss = new WebSocketServer({ port: WS_PORT }, () => {
    console.log(`[WEBSOCKET] End-to-End Binary WebSocket server listening on port ${WS_PORT}`);
});

wss.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`[WEBSOCKET] Port ${WS_PORT} is already in use. Exiting for systemd restart...`);
    } else {
        console.error('[WEBSOCKET] Server error:', err);
    }
    process.exit(1);
});

wss.on('connection', (ws) => {
    console.log(`[WEBSOCKET] Client connected. Total clients: ${wss.clients.size}`);
    ws.on('error', console.error);
    ws.on('close', () => {
        console.log(`[WEBSOCKET] Client disconnected. Total clients: ${wss.clients.size}`);
    });
});

// Create UDP Server
const udpServer = dgram.createSocket('udp4');

udpServer.on('listening', () => {
    console.log(`[UDP] Binary Listener active on port ${UDP_PORT}`);
});

let lastSequenceId = -1;

udpServer.on('message', (msg) => {
    try {
        // Validation: Ensure the packet is exactly 28 bytes
        if (msg.length !== 28) {
            console.warn(`[UDP] Received unexpected packet size: ${msg.length} bytes. Ignored.`);
            return;
        }

        const sequenceId = msg.readUInt32LE(0);
        if (sequenceId <= lastSequenceId && (lastSequenceId - sequenceId < 1000)) {
            return; // Drop out of order packets
        }
        lastSequenceId = sequenceId;

        // 1. ROUTING: Broadcast directly to all clients without any modifications
        if (wss.clients.size > 0) {
            wss.clients.forEach((client) => {
                if (client.readyState === 1) { // WebSocket.OPEN
                    client.send(msg, { binary: true });
                }
            });
        }

        // 2. STORAGE: Parse binary and save to InfluxDB asynchronously
        // We do this AFTER sending to minimize websocket latency
        const rpm = msg.readFloatLE(4);
        const speed = msg.readFloatLE(8);
        const motor_temp = msg.readFloatLE(12);
        const battery_voltage = msg.readFloatLE(16);
        const throttle = msg.readFloatLE(20);
        const fault = msg.readUInt32LE(24);

        const telemetryPoint = new Point('telemetry')
            .floatField('rpm', rpm)
            .floatField('speed', speed)
            .floatField('motor_temp', motor_temp)
            .floatField('battery_voltage', battery_voltage)
            .floatField('throttle', throttle)
            .booleanField('fault', fault === 1);

        writeApi.writePoint(telemetryPoint);

    } catch (error) {
        console.error("[UDP ERROR] Failed to process packet.", error);
    }
});

udpServer.bind(UDP_PORT, '0.0.0.0');

// Graceful Shutdown
async function shutdown() {
    console.log("\n[SYSTEM] Shutting down...");
    wss.close();
    udpServer.close();
    try {
        await writeApi.flush();
        await writeApi.close();
        console.log('[INFLUXDB] Buffer flushed and closed.');
    } catch (e) {
        console.error('[INFLUXDB] Error closing connection:', e);
    }
    process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
