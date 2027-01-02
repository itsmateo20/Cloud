// components/app/ToastProvider.js

"use client";

import React, { createContext, useContext, useCallback, useState, useRef, useEffect } from 'react';
import { useIsMobile } from '@/utils/useIsMobile';
import styles from './ToastProvider.module.css';

const ToastContext = createContext(null);
let idCounter = 0;
const TOAST_EXIT_DURATION = 180;

function ToastItem({ toast, duration, onRemove }) {
    const [isHovered, setIsHovered] = useState(false);
    const [isExiting, setIsExiting] = useState(false);
    const timerRef = useRef(null);
    const exitTimerRef = useRef(null);
    const startedAtRef = useRef(null);
    const remainingRef = useRef(duration);
    const isDismissingRef = useRef(false);

    const dismiss = useCallback(() => {
        if (isDismissingRef.current) return;

        isDismissingRef.current = true;
        setIsExiting(true);
        exitTimerRef.current = setTimeout(() => {
            exitTimerRef.current = null;
            onRemove(toast.id);
        }, TOAST_EXIT_DURATION);
    }, [onRemove, toast.id]);

    useEffect(() => {
        remainingRef.current = duration;
        if (exitTimerRef.current !== null) {
            clearTimeout(exitTimerRef.current);
            exitTimerRef.current = null;
            isDismissingRef.current = false;
            setIsExiting(false);
        }
    }, [duration, toast.revision]);

    useEffect(() => {
        if (toast.type === 'error' || isHovered || isExiting) return;

        startedAtRef.current = Date.now();
        timerRef.current = setTimeout(dismiss, remainingRef.current);

        return () => {
            if (timerRef.current !== null) {
                clearTimeout(timerRef.current);
                timerRef.current = null;
                if (startedAtRef.current !== null) {
                    remainingRef.current = Math.max(0, remainingRef.current - (Date.now() - startedAtRef.current));
                    startedAtRef.current = null;
                }
            }
        };
    }, [toast.id, toast.type, toast.revision, duration, isHovered, isExiting, dismiss]);

    useEffect(() => () => {
        if (exitTimerRef.current !== null) clearTimeout(exitTimerRef.current);
    }, []);

    return (
        <div
            className={`${styles.toast} ${styles[toast.type]} ${isHovered ? styles.paused : ''} ${isExiting ? styles.exiting : ''}`}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <div className={styles.body}>
                {toast.message}
                {toast.count > 1 && <span className={styles.count}>x{toast.count}</span>}
            </div>
            {toast.type !== 'error' && (
                <div
                    key={`${toast.revision}-${duration}`}
                    className={styles.progress}
                    style={{ animationDuration: `${duration}ms` }}
                    aria-hidden="true"
                />
            )}
            {toast.type === 'error' && (
                <button className={styles.close} onClick={dismiss} aria-label="Close">×</button>
            )}
        </div>
    );
}

export function ToastProvider({ children, max = 5, duration = 4000 }) {
    const [toasts, setToasts] = useState([]);
    const isMobile = useIsMobile();
    const toastsRef = useRef([]);
    const queueRef = useRef([]);
    const [dmState, setDmState] = useState({ visible: false, expanded: false });
    const [umState, setUmState] = useState({ visible: false, expanded: false });

    const updateToasts = useCallback((update) => {
        const next = typeof update === 'function' ? update(toastsRef.current) : update;
        toastsRef.current = next;
        setToasts(next);
    }, []);

    const remove = useCallback((id) => {
        updateToasts((current) => current.filter((toast) => toast.id !== id));
    }, [updateToasts]);

    const add = useCallback((toast) => {
        const type = toast.type || 'info';
        const existing = toastsRef.current.find((entry) => entry.type === type && entry.message === toast.message);

        if (existing) {
            updateToasts((current) => current.map((entry) => (
                entry.id === existing.id
                    ? { ...entry, count: entry.count + 1, revision: entry.revision + 1, showOnMobile: entry.showOnMobile || Boolean(toast.showOnMobile) }
                    : entry
            )));
            return existing.id;
        }

        const id = ++idCounter;
        const entry = { id, type, message: toast.message, action: toast.action, showOnMobile: Boolean(toast.showOnMobile), count: 1, revision: 0 };
        updateToasts((current) => {
            const next = [...current, entry];
            if (next.length > max) next.shift();
            return next;
        });
        return id;
    }, [max, updateToasts]);

    useEffect(() => {
        const downloadHandler = (e) => {
            if (e?.detail) setDmState(e.detail);
        };
        const uploadHandler = (e) => {
            if (e?.detail) setUmState(e.detail);
        };
        window.addEventListener('downloadManagerVisibility', downloadHandler);
        window.addEventListener('uploadManagerVisibility', uploadHandler);
        return () => {
            window.removeEventListener('downloadManagerVisibility', downloadHandler);
            window.removeEventListener('uploadManagerVisibility', uploadHandler);
        };
    }, []);

    const hasManager = dmState.visible || umState.visible;
    const hasExpandedManager = dmState.expanded || umState.expanded;
    const toastDuration = isMobile ? Math.max(duration, 10000) : duration;
    const uploadRight = dmState.visible ? 92 : 20;
    const downloadRight = 20;

    let toastRight = 16;
    if (hasManager) {
        if (dmState.visible && umState.visible) toastRight = 164;
        else toastRight = 92;
    }
    if (hasExpandedManager) {
        if (dmState.expanded) toastRight = Math.max(toastRight, downloadRight + 320);
        if (umState.expanded) toastRight = Math.max(toastRight, uploadRight + 320);
    }

    const contextValue = {
        addSuccess: (message, opts) => add({ message, type: 'success', ...opts }),
        addError: (message, opts) => add({ message, type: 'error', ...opts }),
        addInfo: (message, opts) => add({ message, type: 'info', ...opts }),
        addWarning: (message, opts) => add({ message, type: 'warning', ...opts }),
        toasts,
        remove,
    };

    return (
        <ToastContext.Provider value={contextValue}>
            {children}
            <div className={`${styles.container} ${hasManager ? styles.withManager : ''} ${hasExpandedManager ? styles.managerExpanded : ''} ${toasts.some((toast) => toast.showOnMobile) ? styles.showOnMobile : ''}`} style={{ right: `${toastRight}px` }} role="status" aria-live="polite" aria-atomic="false">
                {toasts.map(t => (
                    <ToastItem key={t.id} toast={t} duration={toastDuration} onRemove={remove} />
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export const useToast = () => {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error('useToast must be used within ToastProvider');
    return ctx;
};
