import http from 'http';
import { db } from './db/memoryDb';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';
import { parse } from 'url';

dotenv.config();
const PORT = Number(process.env.DATA_SERVER_PORT) || 5000;

const sendJSON = (res: http.ServerResponse, status: number, data?: unknown) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    if (data !== undefined) res.end(JSON.stringify(data));
    else res.end();
};

function parseBody(req: http.IncomingMessage): Promise<any> {
    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', (chunk) => (body += chunk));
        req.on('end', () => {
            try {
                resolve(JSON.parse(body || '{}'));
            } catch {
                reject(new Error('Invalid JSON'));
            }
        });
        req.on('error', reject);
    });
}

const server = http.createServer(async (req, res) => {
    const url = parse(req.url || '', true).pathname || '';
    const method = (req.method || '').toUpperCase();

    // GET /internal/users
    if (url === '/internal/users' && method === 'GET') {
        return sendJSON(res, 200, db.getAll());
    }

    // GET /internal/users/:id
    const idMatch = url.match(/^\/internal\/users\/([0-9a-fA-F-]+)/);
    const hasId = !!idMatch;
    const userId = hasId ? idMatch![1] : null;

    if (hasId && method === 'GET') {
        if (!userId) return sendJSON(res, 400, { message: 'Invalid userId' });
        const user = db.getById(userId);
        if (!user) return sendJSON(res, 404, { message: 'User not found' });
        return sendJSON(res, 200, user);
    }

    if (url === '/internal/users' && method === 'POST') {
        try {
            const body = await parseBody(req);
            const user = { id: uuidv4(), ...body };
            db.create(user);
            return sendJSON(res, 201, user);
        } catch {
            return sendJSON(res, 400, { message: 'Invalid JSON' });
        }
    }

    if (hasId && method === 'PUT') {
        try {
            const body = await parseBody(req);
            const updated = db.update(userId!, body);
            if (!updated) return sendJSON(res, 404, { message: 'User not found' });
            return sendJSON(res, 200, updated);
        } catch {
            return sendJSON(res, 400, { message: 'Invalid JSON' });
        }
    }

    if (hasId && method === 'DELETE') {
        const deleted = db.delete(userId!);
        if (!deleted) return sendJSON(res, 404, { message: 'User not found' });
        return sendJSON(res, 204);
    }

    sendJSON(res, 404, { message: 'Route not found' });
});

server.listen(PORT, () => {
    console.log(`Data server (in-memory DB) listening on port ${PORT}`);
});
