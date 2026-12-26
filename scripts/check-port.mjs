import net from 'node:net';

const port = Number.parseInt(process.argv[2] ?? process.env.PORT ?? '5173', 10);
if (!Number.isFinite(port) || port < 1 || port > 65535) {
  console.error(`Invalid port: ${process.argv[2]}`);
  process.exit(2);
}

const probeHost = (host) =>
  new Promise((resolve) => {
    const socket = net.createConnection({ port, host });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
  });

const inUse = (await probeHost('127.0.0.1')) || (await probeHost('::1'));
if (inUse) {
  console.log(`PORT_IN_USE http://localhost:${port}`);
  process.exit(1);
}
console.log(`PORT_FREE ${port}`);
process.exit(0);
