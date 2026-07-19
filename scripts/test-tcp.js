// Test raw TCP connectivity to Supabase pooler
const net = require('net');

const host = 'aws-0-eu-west-1.pooler.supabase.com';

function testPort(port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(5000);
    socket.on('connect', () => {
      console.log(`✅ Port ${port}: TCP CONNECTED`);
      socket.destroy();
      resolve({ port, ok: true });
    });
    socket.on('error', (e) => {
      console.log(`❌ Port ${port}: FAILED — ${e.message}`);
      resolve({ port, ok: false, err: e.message });
    });
    socket.on('timeout', () => {
      console.log(`⏱  Port ${port}: TIMEOUT`);
      socket.destroy();
      resolve({ port, ok: false, err: 'timeout' });
    });
    socket.connect(port, host);
  });
}

async function main() {
  console.log(`Testing connectivity to: ${host}\n`);
  await testPort(6543);
  await testPort(5432);
}

main();
