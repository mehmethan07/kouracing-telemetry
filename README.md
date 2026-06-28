# 📡 KOU Racing Telemetry Gateway

A high-performance Node.js telemetry gateway for the KOU Racing Formula Student Electric vehicle. It captures real-time UDP telemetry, broadcasts it instantly via WebSockets, and stores it in InfluxDB for time-series analysis.

## ✨ Features

- **Blazing Fast:** Operates on raw binary payloads without JSON parsing overhead.
- **Real-Time Broadcasting:** Native WebSocket server (`ws`) broadcasts telemetry to dashboards at sub-millisecond latency.
- **Time-Series Storage:** Asynchronous InfluxDB integration for historical data analysis.
- **UDP Ingestion:** Listens for high-frequency telemetry data on UDP port 5000.

## 🛠️ Tech Stack

- **Runtime:** Node.js
- **Networking:** WebSockets (`ws`), UDP (`dgram`)
- **Database:** InfluxDB Client

## 🚀 Getting Started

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
   npm start
   ```
   *(Alternative: `node index.js`)*

## ⚙️ How it works

1. Receives 28-byte binary UDP packets from the vehicle.
2. Directly forwards the binary packets to connected WebSocket clients (like the Telemetry Dashboard).
3. Parses the binary data and writes it to InfluxDB in batches for optimal performance.

## 📦 Deployment (Raspberry Pi)

You can run the entire stack using Docker Compose:
```bash
docker compose up -d --build
```
This will spin up the Gateway, exposing UDP `5000` and WebSocket `3005`.
