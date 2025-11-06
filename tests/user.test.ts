import http from 'http';
import { AddressInfo } from 'net';
import { app } from '../src/app';
import { db } from '../src/db/memoryDb';

let server: http.Server;
let baseUrl: string;

beforeAll((done) => {
    server = app.listen(0, () => {
        const { port } = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${port}`;
        done();
    });
});

afterAll((done) => {
    server.close(done);
});

beforeEach(() => {
    db.clear();
});

// Helper function
function httpRequest(method: string, path: string, body?: unknown): Promise<{ status: number; data: any }> {
    return new Promise((resolve, reject) => {
        const data = body ? JSON.stringify(body) : '';
        const options = new URL(baseUrl + path);
        const req = http.request(
            {
                method,
                hostname: options.hostname,
                port: options.port,
                path: options.pathname,
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(data),
                },
            },
            (res) => {
                let raw = '';
                res.on('data', (chunk) => (raw += chunk));
                res.on('end', () => {
                    const parsed = raw ? JSON.parse(raw) : null;
                    resolve({ status: res.statusCode || 0, data: parsed });
                });
            }
        );
        req.on('error', reject);
        if (body) req.write(data);
        req.end();
    });
}

describe('CRUD API — pure Node.js version', () => {
    test('GET /api/users should return empty array initially', async () => {
        const res = await httpRequest('GET', '/api/users');
        expect(res.status).toBe(200);
        expect(res.data).toEqual([]);
    });

    test('POST /api/users should create a new user', async () => {
        const newUser = { username: 'Alice', age: 30, hobbies: ['reading'] };
        const res = await httpRequest('POST', '/api/users', newUser);
        expect(res.status).toBe(201);
        expect(res.data).toHaveProperty('id');
        expect(res.data.username).toBe('Alice');
    });

    test('GET /api/users/:id should return existing user', async () => {
        const created = await httpRequest('POST', '/api/users', { username: 'Bob', age: 40, hobbies: [] });
        const id = created.data.id;
        const res = await httpRequest('GET', `/api/users/${id}`);
        expect(res.status).toBe(200);
        expect(res.data.username).toBe('Bob');
    });

    test('PUT /api/users/:id should update existing user', async () => {
        const created = await httpRequest('POST', '/api/users', { username: 'Charlie', age: 20, hobbies: [] });
        const id = created.data.id;
        const updated = await httpRequest('PUT', `/api/users/${id}`, { username: 'Charlie Updated', age: 21, hobbies: ['coding'] });
        expect(updated.status).toBe(200);
        expect(updated.data.username).toBe('Charlie Updated');
        const get = await httpRequest('GET', `/api/users/${id}`);
        expect(get.data.age).toBe(21);
    });

    test('DELETE /api/users/:id should remove user', async () => {
        const created = await httpRequest('POST', '/api/users', { username: 'DeleteMe', age: 10, hobbies: [] });
        const id = created.data.id;
        const del = await httpRequest('DELETE', `/api/users/${id}`);
        expect(del.status).toBe(204);
        const check = await httpRequest('GET', `/api/users/${id}`);
        expect(check.status).toBe(404);
    });

    test('GET /api/users/:id — invalid UUID returns 400', async () => {
        const res = await httpRequest('GET', '/api/users/not-a-uuid');
        expect(res.status).toBe(400);
    });

    test('PUT /api/users/:id — invalid UUID returns 400', async () => {
        const res = await httpRequest('PUT', '/api/users/not-a-uuid', { username: 'test', age: 10, hobbies: [] });
        expect(res.status).toBe(400);
    });

    test('DELETE /api/users/:id — invalid UUID returns 400', async () => {
        const res = await httpRequest('DELETE', '/api/users/not-a-uuid');
        expect(res.status).toBe(400);
    });

    test('POST /api/users — validation errors', async () => {
        const missingName = await httpRequest('POST', '/api/users', { age: 10, hobbies: [] });
        expect(missingName.status).toBe(400);

        const wrongType = await httpRequest('POST', '/api/users', { username: 'Test', age: 'not-number', hobbies: [] });
        expect(wrongType.status).toBe(400);

        const invalidHobbies = await httpRequest('POST', '/api/users', { username: 'Test', age: 25, hobbies: 'not-array' });
        expect(invalidHobbies.status).toBe(400);
    });

    test('Non-existing route returns 404', async () => {
        const res = await httpRequest('GET', '/api/unknown');
        expect(res.status).toBe(404);
    });

    test('Server handles internal error gracefully', async () => {
        const spy = jest.spyOn(db, 'getAll').mockImplementationOnce(() => {
            throw new Error('Simulated error');
        });
        const res = await httpRequest('GET', '/api/users');
        expect(res.status).toBe(500);
        spy.mockRestore();
    });
});
