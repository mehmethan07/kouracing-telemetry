# KOU Racing Telemetry Gateway

A high-performance Node.js telemetry gateway for the KOU Racing Formula Student Electric vehicle. It captures real-time UDP telemetry, broadcasts it instantly via WebSockets, and stores it in InfluxDB for time-series analysis.

## Features

- **Blazing Fast:** Operates on raw binary payloads without JSON parsing overhead.
- **Real-Time Broadcasting:** Native WebSocket server (`ws`) broadcasts telemetry to dashboards at sub-millisecond latency.
- **Time-Series Storage:** Asynchronous InfluxDB integration for historical data analysis.
- **UDP Ingestion:** Listens for high-frequency telemetry data on UDP port 5000.

## Tech Stack

- **Runtime:** Node.js
- **Networking:** WebSockets (`ws`), UDP (`dgram`)
- **Database:** InfluxDB Client

## Getting Started

### Prerequisites

- Node.js (v18+)
- InfluxDB (running locally or via Docker)

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables. Create a `.env` file (you can use `.env.example` as a template):
   ```bash
   cp .env.example .env
   ```
   *Make sure to set your `INFLUX_TOKEN`.*

3. Start the gateway:
   ```bash
   node index.js
   ```

## How it works

1. Receives 28-byte binary UDP packets from the vehicle on port 5000.
2. Directly forwards the binary packets to connected WebSocket clients (like the Telemetry Dashboard) on port 3005.
3. Parses the binary data and writes it to InfluxDB in batches for optimal performance.

### Binary Packet Format (28 bytes, Little-Endian)

| Offset | Size | Type    | Field              |
|--------|------|---------|--------------------|
| 0      | 4    | Uint32  | sequence_id        |
| 4      | 4    | Float32 | rpm                |
| 8      | 4    | Float32 | speed (km/h)       |
| 12     | 4    | Float32 | motor_temp (C)     |
| 16     | 4    | Float32 | battery_voltage    |
| 20     | 4    | Float32 | throttle (0.0-1.0) |
| 24     | 4    | Uint32  | fault (0 or 1)     |

## Development Tools

### Simulator

`simulator.js` sends synthetic 28-byte binary UDP packets at ~60 Hz to test the gateway without a real vehicle:

```bash
node simulator.js
```

### Test Client

`test-client.js` connects to the WebSocket server and decodes incoming binary packets to verify the pipeline:

```bash
node test-client.js
```

> **Note:** Update the WebSocket URL in `test-client.js` before running locally (`ws://localhost:3005`).

## Deployment (Raspberry Pi)

### Docker Compose

> **Prerequisite:** The `telemetry-dashboard` repository must be cloned in the parent directory (`../telemetry-dashboard`) before running Docker Compose.

You can run the entire stack (Gateway + InfluxDB + Dashboard) using Docker Compose:

```bash
docker compose up -d --build
```

This will spin up:
- **InfluxDB** on port `8086`
- **Gateway** on UDP `5000` and WebSocket `3005`
- **Dashboard** on port `3005`

### Systemd Service (without Docker)

Copy the service file and enable it:

```bash
sudo cp kouracing-telemetry.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable kouracing-telemetry
sudo systemctl start kouracing-telemetry
```