const WebSocket = require('ws');

const ws = new WebSocket('wss://kouracing.motostud.io');

ws.on('open', function open() {
  console.log('connected');
});

ws.on('message', function message(data) {
  // data should be a Buffer of length 28
  if (data.length === 28) {
      console.log('Received 28-byte binary buffer');
      const seq = data.readUInt32LE(0);
      const rpm = data.readFloatLE(4);
      const speed = data.readFloatLE(8);
      const temp = data.readFloatLE(12);
      const volt = data.readFloatLE(16);
      const throttle = data.readFloatLE(20);
      const fault = data.readUInt32LE(24);
      console.log(`Parsed -> Seq: ${seq}, RPM: ${rpm.toFixed(1)}, Speed: ${speed.toFixed(1)}, Temp: ${temp.toFixed(1)}, Volt: ${volt.toFixed(1)}, Throttle: ${throttle.toFixed(2)}, Fault: ${fault}`);
  } else {
      console.log('Received unexpected data size:', data.length);
  }
});

ws.on('error', console.error);

// stop after 2 seconds
setTimeout(() => {
    ws.close();
    process.exit(0);
}, 2000);
