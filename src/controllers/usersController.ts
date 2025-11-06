import { IncomingMessage, ServerResponse } from 'http';
import { usersService } from '../services/usersService';
import { isValidUUID, isValidUserBody } from '../utils/validate';

function send(res: ServerResponse, code: number, data: unknown) {
    res.statusCode = code;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(data));
}

function parseBody(req: IncomingMessage): Promise<any> {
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

export async function handleUsers(req: IncomingMessage, res: ServerResponse) {
    const url = req.url || '';
    const parts = url.split('/').filter(Boolean);
    const id = parts[2];

    try {
        if (req.method === 'GET' && parts.length === 2) {
            const users = await usersService.getAll();
            return send(res, 200, users);
        }

        if (req.method === 'GET' && parts.length === 3) {
            if (!isValidUUID(id!)) return send(res, 400, { message: 'Invalid userId' });
            const user = await usersService.getById(id!);
            if (!user) return send(res, 404, { message: 'User not found' });
            return send(res, 200, user);
        }

        if (req.method === 'POST' && parts.length === 2) {
            const body = await parseBody(req);
            if (!isValidUserBody(body)) return send(res, 400, { message: 'Invalid user data' });
            const created = await usersService.create(body);
            return send(res, 201, created);
        }

        if (req.method === 'PUT' && parts.length === 3) {
            if (!isValidUUID(id!)) return send(res, 400, { message: 'Invalid userId' });
            const body = await parseBody(req);
            if (!isValidUserBody(body)) return send(res, 400, { message: 'Invalid user data' });
            const updated = await usersService.update(id!, body);
            if (!updated) return send(res, 404, { message: 'User not found' });
            return send(res, 200, updated);
        }

        if (req.method === 'DELETE' && parts.length === 3) {
            if (!isValidUUID(id!)) return send(res, 400, { message: 'Invalid userId' });
            const deleted = await usersService.delete(id!);
            if (!deleted) return send(res, 404, { message: 'User not found' });
            res.statusCode = 204;
            return res.end();
        }

        return send(res, 404, { message: 'Route not found' });
    } catch (err) {
        console.error(err);
        return send(res, 500, { message: 'Internal server error' });
    }
}
