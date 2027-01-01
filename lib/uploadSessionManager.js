// lib/uploadSessionManager.js

import fs from "fs/promises";

class UploadSessionManager {
    constructor() {
        this.sessions = new Map();
        this.maxSessions = 500;
        if (!global.__uploadSessionCleanupInterval) {
            global.__uploadSessionCleanupInterval = setInterval(() => {
                try {
                    this.cleanupExpiredSessions();
                    this.evictIfNeeded();
                } catch {  }
            }, 30 * 60 * 1000);
        }
        this.refreshGlobalUploadTokens();
    }

    createSession(uploadToken, sessionData) {
        sessionData.lastAccess = Date.now();
        this.sessions.set(uploadToken, sessionData);
        this.refreshGlobalUploadTokens();
        this.evictIfNeeded();
    }

    getSession(uploadToken) {
        const s = this.sessions.get(uploadToken);
        if (s) s.lastAccess = Date.now();
        this.refreshGlobalUploadTokens();
        return s;
    }

    updateSession(uploadToken, updates) {
        const session = this.sessions.get(uploadToken);
        if (session) {
            Object.assign(session, updates);
            session.lastAccess = Date.now();
        }
        this.refreshGlobalUploadTokens();
        return session;
    }

    deleteSession(uploadToken) {
        const session = this.sessions.get(uploadToken);
        if (session) {
            if (session.tempDir) fs.rm(session.tempDir, { recursive: true, force: true }).catch(() => { });
            this.sessions.delete(uploadToken);
        }
        this.refreshGlobalUploadTokens();
        return session;
    }

    cleanupExpiredSessions() {
        const now = Date.now();
        for (const [token, session] of this.sessions.entries()) {
            if (session.expiresAt && now > new Date(session.expiresAt).getTime()) this.deleteSession(token);
        }
        this.refreshGlobalUploadTokens();
    }

    evictIfNeeded() {
        if (this.sessions.size <= this.maxSessions) return;
        const entries = Array.from(this.sessions.entries());
        entries.sort((a, b) => (a[1].lastAccess || 0) - (b[1].lastAccess || 0));
        const toRemove = Math.ceil(entries.length * 0.1);
        for (let i = 0; i < toRemove; i++) this.deleteSession(entries[i][0]);
    }

    refreshGlobalUploadTokens() {
        const now = Date.now();
        global.__cloudUploadSessionTokens = new Set(
            Array.from(this.sessions.entries())
                .filter(([, session]) => !session.expiresAt || now <= new Date(session.expiresAt).getTime())
                .map(([token]) => token)
        );
    }

    getActiveSessionCount() {
        const now = Date.now();
        const activeIdleMilliseconds = 5 * 60 * 1000;
        return Array.from(this.sessions.values()).filter((session) =>
            (!session.expiresAt || now <= new Date(session.expiresAt).getTime()) &&
            now - (session.lastAccess || 0) <= activeIdleMilliseconds
        ).length;
    }

    getAllSessions() { return Array.from(this.sessions.entries()); }
    getSessionCount() { return this.sessions.size; }
}

export const uploadSessionManager = global.uploadSessionManager || new UploadSessionManager();
if (!global.uploadSessionManager) global.uploadSessionManager = uploadSessionManager;
