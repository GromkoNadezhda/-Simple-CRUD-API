import cluster from 'cluster';
import os from 'os';
import http from 'http';
import { fork } from 'child_process';
import path from 'path';
import dotenv from 'dotenv';
dotenv.config();

const cpus = os.availableParallelism ? os.availableParallelism() : os.cpus().length;
const numWorkers = Math.max(1, cpus - 1);
const PORT = Number(process.env.PORT) || 4000;
const dataServerScript = path.join(process.cwd(), 'dist', 'data-server.js');

if (cluster.isPrimary) {
    const dataProc = fork(dataServerScript, [], { env: process.env, stdio: 'inherit' });

    const workerPorts = Array.from({ length: numWorkers }, (_, i) => PORT + 1 + i);
    workerPorts.forEach((p) => {
        const env = { ...process.env, PORT: String(p) };
        fork(path.join(process.cwd(), 'dist', 'server.js'), [], { env, stdio: 'inherit' });
    });

    let current = 0;
    const balancer = http.createServer((req, res) => {
        const target = workerPorts[current];
        current = (current + 1) % workerPorts.length;
        const proxy = http.request(
            { hostname: '127.0.0.1', port: target, path: req.url, method: req.method, headers: req.headers },
            (proxyRes) => {
                res.writeHead(proxyRes.statusCode || 500, proxyRes.headers);
                proxyRes.pipe(res, { end: true });
            }
        );
        req.pipe(proxy, { end: true });
    });

    balancer.listen(PORT, () => {
        console.log(`Load balancer running on port ${PORT}; workers on ports ${workerPorts.join(', ')}`);
    });
}
