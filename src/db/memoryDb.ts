import { User } from '../models/user';

class MemoryDB {
    private users: Map<string, User> = new Map();

    getAll(): User[] {
        return Array.from(this.users.values());
    }

    getById(id: string): User | undefined {
        return this.users.get(id);
    }

    create(user: User): User {
        this.users.set(user.id, user);
        return user;
    }

    update(id: string, data: Partial<User>): User | undefined {
        const existing = this.users.get(id);
        if (!existing) return undefined;
        const updated = { ...existing, ...data };
        this.users.set(id, updated);
        return updated;
    }

    delete(id: string): boolean {
        return this.users.delete(id);
    }

    clear(): void {
        this.users.clear();
    }
}

export const db = new MemoryDB();
