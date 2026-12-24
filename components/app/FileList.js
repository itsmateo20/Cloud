// components/app/FileList.js
"use client";

import React, { useRef, useState, useEffect, forwardRef, useImperativeHandle, useCallback, useMemo } from "react";
import { api } from "@/utils/api";
import { withBasePath } from "@/lib/basePath";
import { RAW_IMAGE_EXTENSIONS } from "@/lib/mimeTypes";
import { getCurrentLocale } from "@/lib/locale";
import { rawImageDataToJpegBlob } from "@/utils/rawPreview";
import { downloadFile, downloadFolder, downloadPrivateFile } from "@/utils/downloadUtils";
import styles from "./FileList.module.css";
import ShareManager from "./ShareManager";
import SoftLoading from "@/components/SoftLoading";
import { ContextMenu } from "./ContextMenu";
import { ConfirmModal } from "./ConfirmModal";
import { useToast } from './ToastProvider';
import { FileViewer } from "./FileViewer";
import { useLanguage } from "@/context/LanguageProvider";
import { useModalEscape } from "./useModalEscape";
import {
    Image,
    FileText,
    FileSpreadsheet,
    FolderClosed,
    Music,
    Video,
    Archive,
    File,
    Code,
    FileJson,
    Camera,
    Star,
    MoreVertical
} from 'lucide-react';

function createConcurrencyQueue(maxConcurrency) {
    let active = 0;
    const waiting = [];
    const api = {
        maxConcurrency,
        setConcurrency(newMax) {
            api.maxConcurrency = newMax;
            api._drain();
        },
        enqueue(task) {
            return api._push(task);
        },
        _drain() {
            while (active < api.maxConcurrency && waiting.length) {
                const { task, resolveRelease } = waiting.shift();
                active++;
                Promise.resolve(task()).finally(() => {
                    active--;
                    resolveRelease();
                    api._drain();
                });
            }
        }
    };
    api._push = function (task) {
        let freed = false;
        let externalResolve;
        const releasePromise = new Promise(r => { externalResolve = r; });
        const entry = {
            task: async () => {
                try { await task(); } finally { freed = true; }
            },
            resolveRelease: () => { externalResolve(); }
        };
        waiting.push(entry);
        api._drain();
        return () => {
            if (!freed) {
                const idx = waiting.indexOf(entry);
                if (idx !== -1) waiting.splice(idx, 1);
            }
        };
    };
    return api;
}

const getThumbnailSizeParam = (resolution) => {
    const normalized = String(resolution || 'medium').toLowerCase();

    switch (normalized) {
        case 'high':
        case 'large':
            return 'large';
        case 'low':
        case 'small':
            return 'small';
        case 'medium':
        default:
            return 'medium';
    }
};

const getRawStreamUrl = (file, currentPath) => {
    if (!file || file.privateMode || file.trashId) return null;
    const normalizedPath = String(file.path || '').replace(/\\/g, '/').replace(/^\/+/, '').replace(/^uploads\/\d+\//, '');
    const fullPath = normalizedPath || (currentPath === '/' ? `/${file.name}` : `${currentPath || ''}/${file.name}`);
    return withBasePath(`/api/files/stream?path=${encodeURIComponent(fullPath)}`);
};

const getRawThumbnailCacheUrl = (file, currentPath, size) => {
    if (!file || file.privateMode || file.trashId) return null;
    const normalizedPath = String(file.path || '').replace(/\\/g, '/').replace(/^\/+/, '').replace(/^uploads\/\d+\//, '');
    const fullPath = normalizedPath || (currentPath === '/' ? `/${file.name}` : `${currentPath || ''}/${file.name}`);
    return withBasePath(`/api/files/thumbnail?path=${encodeURIComponent(fullPath)}&size=${size}`);
};

const ThumbnailWithLoader = ({ src, alt, cacheRef, queue, currentPath, rawStreamUrl, rawCacheUrl }) => {
    const cacheKey = `${currentPath}||${src}`;
    const [loaded, setLoaded] = useState(() => !rawStreamUrl && cacheRef?.current?.has(cacheKey));
    const [inView, setInView] = useState(false);
    const [canStart, setCanStart] = useState(false);
    const [rawPreviewUrl, setRawPreviewUrl] = useState(null);
    const [error, setError] = useState(false);
    const [retryCount, setRetryCount] = useState(0);
    const rootRef = useRef(null);
    const imgRef = useRef(null);
    const observerRef = useRef(null);
    const rawPreviewUrlRef = useRef(null);
    const effectiveSrc = retryCount > 0 && src
        ? `${src}${src.includes('?') ? '&' : '?'}retry=${retryCount}`
        : src;

    useEffect(() => {
        setLoaded(rawStreamUrl
            ? Boolean(rawPreviewUrlRef.current)
            : Boolean(cacheRef?.current?.has(cacheKey)));
        setError(false);
        setRetryCount(0);
    }, [cacheKey, cacheRef, rawStreamUrl]);

    useEffect(() => {
        if (!canStart || !inView || !rawStreamUrl || !rawCacheUrl || rawPreviewUrlRef.current) return undefined;
        let cancelled = false;
        let decoder;
        let fallbackThumbnail;
        let previewUrl = null;
        const controller = new AbortController();
        const release = queue?.enqueue?.(async () => {
            try {
                if (cancelled) return;
                const thumbnailResponse = await fetch(src, { signal: controller.signal });
                if (!thumbnailResponse.ok) throw new Error('Failed to load RAW thumbnail');
                const thumbnailBlob = await thumbnailResponse.blob();
                const thumbnailIsReady = thumbnailResponse.headers.get('X-Raw-Thumbnail-Ready') === 'true'
                    || thumbnailBlob.type === 'image/jpeg';
                if (thumbnailIsReady) {
                    if (cancelled) return;
                    previewUrl = URL.createObjectURL(thumbnailBlob);
                    rawPreviewUrlRef.current = previewUrl;
                    setRawPreviewUrl(previewUrl);
                    return;
                }
                fallbackThumbnail = thumbnailBlob;

                const response = await fetch(rawStreamUrl, { signal: controller.signal });
                if (!response.ok) throw new Error('Failed to load RAW file for thumbnail');
                const fileData = await response.arrayBuffer();
                if (cancelled) return;

                const { default: LibRaw } = await import('libraw-wasm-nothread');
                if (cancelled) return;
                decoder = new LibRaw();
                await decoder.open(new Uint8Array(fileData), { outputBps: 8, halfSize: true });
                let preview;
                const thumbnail = await decoder.thumbnailData();
                if (thumbnail?.format === 'jpeg' && thumbnail.data?.length) {
                    preview = new Blob([thumbnail.data], { type: 'image/jpeg' });
                } else {
                    preview = await rawImageDataToJpegBlob(await decoder.imageData());
                }
                if (cancelled) return;
                if (!preview) throw new Error('Unable to decode RAW thumbnail');

                previewUrl = URL.createObjectURL(preview);
                rawPreviewUrlRef.current = previewUrl;
                setRawPreviewUrl(previewUrl);

                try {
                    const cacheResponse = await fetch(rawCacheUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'image/jpeg' },
                        body: preview,
                        signal: controller.signal
                    });
                    if (!cacheResponse.ok) throw new Error('Failed to cache RAW thumbnail');
                } catch (cacheError) {
                    if (!cancelled && cacheError.name !== 'AbortError') {
                        console.error('Failed to cache RAW thumbnail:', cacheError);
                    }
                }
            } catch (thumbnailError) {
                if (!cancelled && thumbnailError.name !== 'AbortError') {
                    console.error('Failed to generate RAW file thumbnail:', thumbnailError);
                    if (fallbackThumbnail) {
                        previewUrl = URL.createObjectURL(fallbackThumbnail);
                        rawPreviewUrlRef.current = previewUrl;
                        setRawPreviewUrl(previewUrl);
                    } else {
                        setError(true);
                        setLoaded(true);
                    }
                }
            } finally {
                decoder?.dispose();
            }
        });

        return () => {
            cancelled = true;
            release?.();
            if (!previewUrl) controller.abort();
        };
    }, [canStart, inView, src, rawStreamUrl, rawCacheUrl, queue]);

    useEffect(() => () => {
        if (rawPreviewUrlRef.current) URL.revokeObjectURL(rawPreviewUrlRef.current);
    }, []);

    useEffect(() => {
        if (!rootRef.current) return;

        if (observerRef.current) {
            observerRef.current.disconnect();
        }

        if ('IntersectionObserver' in window) {

            observerRef.current = new IntersectionObserver(entries => {
                const entry = entries[0];
                if (entry.isIntersecting) {
                    setInView(true);
                } else {
                    setInView(false);
                }
            }, { rootMargin: '100px 0px 100px 0px', threshold: 0.01 });

            observerRef.current.observe(rootRef.current);
        } else {
            setInView(true);
        }

        return () => {
            if (observerRef.current) {
                observerRef.current.disconnect();
            }
        };
    }, []);

    useEffect(() => {
        if (!src || (loaded && !rawStreamUrl) || !inView || error) return;
        let cancelled = false;
        const release = queue?.enqueue?.(async () => {
            if (!cancelled && inView) setCanStart(true);
        });
        return () => { cancelled = true; release?.(); };
    }, [src, loaded, rawStreamUrl, inView, queue, error]);

    const handleLoad = () => {
        if (cacheRef?.current && !cacheRef.current.has(cacheKey)) {
            cacheRef.current.set(cacheKey, true);
        }
        setLoaded(true);
        setError(false);
    };

    const handleError = () => {
        if (retryCount < 1) {
            setRetryCount(prev => prev + 1);
            setCanStart(true);
            return;
        }
        setError(true);
        setLoaded(true);
        if (imgRef.current) {
            imgRef.current.style.display = 'none';
        }
    };

    return (
        <div ref={rootRef} style={{ position: 'relative' }}>
            {!loaded && inView && <div className={styles.thumbLoader}><SoftLoading /></div>}
            {(canStart || loaded) && !error && (!rawStreamUrl || rawPreviewUrl) && (
                <img
                    ref={imgRef}
                    src={rawPreviewUrl || effectiveSrc}
                    alt={alt}
                    className={styles.thumbnailImage}
                    loading="lazy"
                    decoding="async"
                    style={!loaded ? { visibility: 'hidden', position: 'absolute' } : {}}
                    onLoad={handleLoad}
                    onError={handleError}
                />
            )}
        </div>
    );
};

const formatDate = (date) => {
    if (!date) return '—';

    try {
        const dateObj = new Date(date);

        if (isNaN(dateObj.getTime())) {
            return '—';
        }

        const locale = getCurrentLocale();
        return dateObj.toLocaleDateString(locale) + ' ' + dateObj.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
    } catch (error) {
        return '—';
    }
};

const getFileIcon = (filename, size = 16) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    if (RAW_IMAGE_EXTENSIONS.includes(ext)) return <Camera size={size} />;
    switch (ext) {
        case 'jpg':
        case 'jpeg':
        case 'png':
        case 'gif':
        case 'bmp':
        case 'svg':
        case 'webp':
        case 'avif':
            return <Image size={size} />;
        case 'pdf':
            return <FileText size={size} />;
        case 'doc':
        case 'docx':
            return <FileText size={size} />;
        case 'xls':
        case 'xlsx':
            return <FileSpreadsheet size={size} />;
        case 'txt':
        case 'md':
            return <FileText size={size} />;
        case 'zip':
        case 'rar':
        case '7z':
        case 'tar':
        case 'gz':
            return <Archive size={size} />;
        case 'mp3':
        case 'wav':
        case 'flac':
        case 'm4a':
        case 'm4b':
        case 'aac':
        case 'acc':
        case 'oga':
        case 'opus':
        case 'wma':
        case 'aif':
        case 'aiff':
            return <Music size={size} />;
        case 'mp4':
        case 'avi':
        case 'mkv':
        case 'webm':
        case 'ogg':
        case 'mov':
        case 'wmv':
        case 'flv':
            return <Video size={size} />;
        case 'js':
        case 'jsx':
        case 'ts':
        case 'tsx':
        case 'html':
        case 'htm':
        case 'css':
        case 'scss':
        case 'sass':
        case 'py':
        case 'java':
        case 'c':
        case 'cpp':
        case 'h':
        case 'cs':
        case 'php':
        case 'rb':
        case 'go':
        case 'rs':
        case 'swift':
        case 'sql':
        case 'sh':
        case 'bash':
        case 'ps1':
            return <Code size={size} />;
        case 'json':
        case 'xml':
        case 'yml':
        case 'yaml':
        case 'toml':
        case 'ini':
        case 'cfg':
        case 'conf':
            return <FileJson size={size} />;
        default:
            return <File size={size} />;
    }
};

const getFileType = (filename) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    if (RAW_IMAGE_EXTENSIONS.includes(ext)) return 'Raw Image';
    const types = {
        'jpg': 'Image', 'jpeg': 'Image', 'png': 'Image', 'gif': 'Image', 'bmp': 'Image', 'svg': 'Image', 'webp': 'Image', 'avif': 'Image',
        'mp4': 'Video', 'webm': 'Video', 'ogg': 'Video', 'avi': 'Video', 'mov': 'Video', 'wmv': 'Video', 'flv': 'Video', 'mkv': 'Video', 'm4v': 'Video', '3gp': 'Video', '3g2': 'Video', 'mpg': 'Video', 'mpeg': 'Video', 'mts': 'Video', 'm2ts': 'Video',
        'mp3': 'Audio', 'wav': 'Audio', 'flac': 'Audio', 'm4a': 'Audio', 'm4b': 'Audio', 'aac': 'Audio', 'acc': 'Audio', 'oga': 'Audio', 'opus': 'Audio', 'wma': 'Audio', 'aif': 'Audio', 'aiff': 'Audio',
        'pdf': 'PDF Document', 'doc': 'Word Document', 'docx': 'Word Document', 'xls': 'Excel Spreadsheet', 'xlsx': 'Excel Spreadsheet',
        'ppt': 'PowerPoint', 'pptx': 'PowerPoint', 'txt': 'Text Document', 'rtf': 'Rich Text Document',
        'js': 'JavaScript', 'jsx': 'React JSX', 'ts': 'TypeScript', 'tsx': 'TypeScript JSX', 'html': 'HTML Document',
        'css': 'CSS Stylesheet', 'scss': 'SCSS Stylesheet', 'sass': 'Sass Stylesheet', 'py': 'Python', 'java': 'Java',
        'c': 'C Source', 'cpp': 'C++ Source', 'h': 'Header File', 'cs': 'C# Source', 'php': 'PHP', 'rb': 'Ruby',
        'go': 'Go Source', 'rs': 'Rust Source', 'swift': 'Swift Source', 'sql': 'SQL Script',
        'zip': 'ZIP Archive', 'rar': 'RAR Archive', '7z': '7-Zip Archive', 'tar': 'TAR Archive', 'gz': 'Gzip Archive',
        'json': 'JSON File', 'xml': 'XML File', 'yml': 'YAML File', 'yaml': 'YAML File', 'toml': 'TOML File',
        'ini': 'Configuration File', 'cfg': 'Configuration File', 'conf': 'Configuration File'
    };
    return types[ext] || 'File';
};

const isImage = (filename) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    return ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp', 'avif'].includes(ext);
};

const isRawImage = (filename) => RAW_IMAGE_EXTENSIONS.includes(filename.split('.').pop()?.toLowerCase());

const isVideo = (filename) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    return ['mp4', 'webm', 'ogg', 'avi', 'mov', 'wmv', 'flv', 'mkv', 'm4v', '3gp', '3g2', 'mpg', 'mpeg', 'mts', 'm2ts'].includes(ext);
};

let getPreviewUrl = (file, currentPath) => null;
let getVideoThumbnailUrl = (file, currentPath) => null;

const FileList = forwardRef(({
    socket,
    currentPath,
    onFolderDoubleClick,
    onRootLoadError,
    onContentChange,
    onSelectionChange,
    onFilesUpload,
    onProperties,
    onNavigateToFile,
    onInitialLoadComplete,
    sortBy = 'name',
    viewMode = 'list',
    user,
    mobile = false,
    sharesOnly = false,
    thumbnailResolution = 'medium',
    trashEnabled = true,
    privateMode = false,
}, ref) => {
    const detailColumnOrder = ["name", "dateModified", "type", "size"];
    const { t } = useLanguage();
    const toast = (() => { try { return useToast(); } catch { return null; } })();
    const thumbnailSize = useMemo(() => getThumbnailSizeParam(thumbnailResolution), [thumbnailResolution]);
    const [rawThumbnailRevision, setRawThumbnailRevision] = useState(0);
    const handleRawThumbnailReady = useCallback(() => {
        setRawThumbnailRevision((revision) => revision + 1);
    }, []);

    const thumbnailCacheRef = useRef(new Map());
    const thumbnailQueueRef = useRef();
    const rawThumbnailQueueRef = useRef();

    const optimalConcurrency = 6;
    if (!thumbnailQueueRef.current) thumbnailQueueRef.current = createConcurrencyQueue(optimalConcurrency);
    else if (thumbnailQueueRef.current.maxConcurrency !== optimalConcurrency) thumbnailQueueRef.current.setConcurrency(optimalConcurrency);
    if (!rawThumbnailQueueRef.current) rawThumbnailQueueRef.current = createConcurrencyQueue(2);

    useEffect(() => {
        const cache = thumbnailCacheRef.current;
        const pathPrefix = `${currentPath}||`;
        for (const [key] of cache) {
            if (!key.startsWith(pathPrefix)) {
                cache.delete(key);
            }
        }
        if (cache.size > 1000) {
            const entries = Array.from(cache.entries());
            const toDelete = entries.slice(0, Math.floor(entries.length / 2));
            toDelete.forEach(([key]) => cache.delete(key));
        }
    }, [currentPath]);

    getPreviewUrl = useCallback((file, path) => {
        if (isImage(file.name) || (isRawImage(file.name) && !file.privateMode)) {
            const normalizedPath = String(file?.path || '').replace(/\\/g, '/').replace(/^\/+/, '').replace(/^uploads\/\d+\//, '');
            const fullPath = normalizedPath || (path === '/' ? `/${file.name}` : `${path || ''}/${file.name}`);
            const mod = file.modified || file.modifiedAt || file.updatedAt || file.createdAt || '';
            const v = mod ? new Date(mod).getTime() : '';
            return withBasePath(`${file.privateMode ? '/api/user/private/stream' : '/api/files/thumbnail'}?path=${encodeURIComponent(fullPath)}${file.privateMode ? '' : `${v ? `&v=${v}` : ''}&size=${thumbnailSize}${isRawImage(file.name) ? `&thumb=${rawThumbnailRevision}` : ''}`}`);
        }
        return null;
    }, [thumbnailSize, rawThumbnailRevision]);
    getVideoThumbnailUrl = useCallback((file, path) => {
        if (isVideo(file.name)) {
            const normalizedPath = String(file?.path || '').replace(/\\/g, '/').replace(/^\/+/, '').replace(/^uploads\/\d+\//, '');
            const fullPath = normalizedPath || (path === '/' ? `/${file.name}` : `${path || ''}/${file.name}`);
            const mod = file.modified || file.modifiedAt || file.updatedAt || file.createdAt || '';
            const v = mod ? new Date(mod).getTime() : '';
            return withBasePath(`${file.privateMode ? '/api/user/private/video-thumbnail' : '/api/files/video-thumbnail'}?path=${encodeURIComponent(fullPath)}${file.privateMode ? '' : `${v ? `&v=${v}` : ''}&size=${thumbnailSize}`}`);
        }
        return null;
    }, [thumbnailSize]);
    const [folders, setFolders] = useState([]);
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showLoadingOverlay, setShowLoadingOverlay] = useState(false);
    const initialLoadCompleteRef = useRef(false);
    const markInitialLoadComplete = useCallback(() => {
        if (initialLoadCompleteRef.current) return;
        initialLoadCompleteRef.current = true;
        onInitialLoadComplete?.();
    }, [onInitialLoadComplete]);
    const [selectedItems, setSelectedItems] = useState(new Set());
    const [lastSelectedItem, setLastSelectedItem] = useState(null);
    const longPressTimerRef = useRef(null);
    const longPressTriggeredRef = useRef(false);
    const touchStartPointRef = useRef({ x: 0, y: 0 });

    const [contextMenu, setContextMenu] = useState({
        visible: false,
        x: 0,
        y: 0,
        items: []
    });

    const [fileViewer, setFileViewer] = useState({
        isOpen: false,
        currentIndex: 0,
        files: []
    });

    const [columnWidths, setColumnWidths] = useState({
        name: 360,
        dateModified: 220,
        type: 180,
        size: 120
    });
    const COLUMN_STORAGE_KEY = 'filelist:details:columnWidths:v1';
    const minColumnWidths = {
        name: 160,
        dateModified: 160,
        type: 120,
        size: 100
    };

    const [resizing, setResizing] = useState({
        isResizing: false,
        startX: 0,
        columnWidth: 0,
        neighborWidth: 0,
        availableWidth: 0,
        totalWidth: 0,
        column: null,
        neighbor: null,
        mode: null
    });

    const [marqueeSelection, setMarqueeSelection] = useState(null);
    const marqueeSelectionRef = useRef({
        active: false,
        dragging: false,
        startX: 0,
        startY: 0,
        currentX: 0,
        currentY: 0,
        additive: false,
        baseSelection: new Set()
    });
    const marqueeCleanupRef = useRef(null);
    const marqueeClickBlockRef = useRef(false);

    useEffect(() => {
        try {
            const raw = typeof window !== 'undefined' ? localStorage.getItem(COLUMN_STORAGE_KEY) : null;
            if (raw) {
                const saved = JSON.parse(raw);
                const next = {
                    name: Math.max(minColumnWidths.name, Number(saved.name) || 360),
                    dateModified: Math.max(minColumnWidths.dateModified, Number(saved.dateModified) || 220),
                    type: Math.max(minColumnWidths.type, Number(saved.type) || 180),
                    size: Math.max(minColumnWidths.size, Number(saved.size) || 120)
                };
                setColumnWidths(next);
            }
        } catch { }

    }, []);

    useEffect(() => {
        let t;
        try {
            t = setTimeout(() => {
                localStorage.setItem(COLUMN_STORAGE_KEY, JSON.stringify(columnWidths));
            }, 200);
        } catch { }
        return () => { if (t) clearTimeout(t); };
    }, [columnWidths]);

    const [renaming, setRenaming] = useState({ active: false, items: [], value: "" });
    const [qrModal, setQrModal] = useState({ visible: false, type: '', qrCode: '', items: [], loading: false });
    useModalEscape(qrModal.visible, () => setQrModal({ visible: false, type: '', qrCode: '', items: [], loading: false }));
    const [shareCreateModal, setShareCreateModal] = useState({
        visible: false,
        stage: 'mode',
        items: [],
        name: '',
        mode: 'new',
        targetShareId: '',
        availableShares: [],
        loadingShares: false,
        requireLogin: true,
        allowedEmails: [],
        passcode: '',
        durationValue: 7,
        durationUnit: 'days',
        submitting: false
    });
    const [shareManager, setShareManager] = useState({
        visible: false,
        loading: false,
        shares: [],
        selectedShare: null,
        logs: [],
        logLimit: 10,
        customLogLimit: 200,
        editing: false,
        editForm: {
            name: '',
            requireLogin: true,
            allowedEmails: [],
            passcode: '',
            clearPasscode: false,
            durationValue: 7,
            durationUnit: 'days'
        }
    });
    const [shareRowMenuId, setShareRowMenuId] = useState(null);
    const [shareItemMenuId, setShareItemMenuId] = useState(null);
    const renameInputRef = useRef(null);
    const shareManagerModalRef = useRef(null);
    const shareRowMenuButtonRefs = useRef(new Map());

    const parseEmailList = (emails) => {
        if (!Array.isArray(emails)) return [];
        return [...new Set(emails
            .map((v) => String(v || '').trim().toLowerCase())
            .filter(Boolean))];
    };

    const getDurationFormFromExpiresAt = (expiresAt) => {
        if (!expiresAt) {
            return { durationValue: 1, durationUnit: 'never' };
        }

        const remainingMs = new Date(expiresAt).getTime() - Date.now();
        if (!Number.isFinite(remainingMs) || remainingMs <= 0) {
            return { durationValue: 1, durationUnit: 'days' };
        }

        const hours = Math.max(1, Math.round(remainingMs / (60 * 60 * 1000)));
        if (hours % (24 * 7) === 0) {
            return { durationValue: Math.max(1, Math.round(hours / (24 * 7))), durationUnit: 'weeks' };
        }
        if (hours % 24 === 0) {
            return { durationValue: Math.max(1, Math.round(hours / 24)), durationUnit: 'days' };
        }
        return { durationValue: hours, durationUnit: 'hours' };
    };

    const fetchShareLogs = useCallback(async (shareId, limit = 10) => {
        const response = await api.get(`/api/shares/${shareId}/logs?limit=${Math.max(1, Number(limit) || 10)}`);
        if (!response?.success) {
            return [];
        }
        return response.logs || [];
    }, []);

    const fetchShares = useCallback(async () => {
        setShareManager(prev => ({ ...prev, loading: true }));
        const res = await api.get('/api/shares');
        if (res?.success) {
            const nextShares = res.shares || [];
            setShareManager(prev => ({ ...prev, shares: nextShares, loading: false }));
            return nextShares;
        } else {
            setShareManager(prev => ({ ...prev, loading: false }));
            toast?.addError(res?.message || 'Failed to load shares');
            return [];
        }
    }, [toast]);

    const openShareCreate = async (items) => {
        if (privateMode) {
            toast?.addError('Sharing is disabled for private storage');
            return;
        }
        const selected = (items && items.length ? items : [...folders, ...files].filter((item) => selectedItems.has(item.path)))
            .map((item) => ({ name: item.name, path: item.path, type: item.type === 'folder' ? 'folder' : 'file' }));

        if (!selected.length) {
            toast?.addInfo('Select at least one item to share');
            return;
        }

        setShareCreateModal((prev) => ({ ...prev, visible: true, loadingShares: true }));
        const shareListRes = await api.get('/api/shares');
        const availableShares = shareListRes?.success ? (shareListRes.shares || []) : [];

        const defaultName = selected.length === 1 ? `${selected[0].name} share` : `${selected.length} items share`;
        setShareCreateModal({
            visible: true,
            stage: 'mode',
            items: selected,
            name: defaultName,
            mode: 'new',
            targetShareId: availableShares[0]?.id ? String(availableShares[0].id) : '',
            availableShares,
            loadingShares: false,
            requireLogin: true,
            allowedEmails: [],
            passcode: '',
            durationValue: 1,
            durationUnit: 'never',
            submitting: false,
            accessFolderPath: selected.find((item) => item.type === 'folder')?.path || ''
        });
    };

    const openShareManager = async () => {
        setShareManager(prev => ({ ...prev, visible: true, selectedShare: null, logs: [], editing: false }));
        setShareRowMenuId(null);
        setShareItemMenuId(null);
        const shares = await fetchShares();
        if (shares.length > 0) {
            await openShareDetails(shares[0].id);
        }
    };

    useEffect(() => {
        if (!sharesOnly) return;
        openShareManager();
    }, [sharesOnly]);

    const openShareDetails = async (shareId) => {
        setShareManager(prev => ({ ...prev, loading: true, selectedShare: null, editing: false }));
        const [res, logs] = await Promise.all([
            api.get(`/api/shares/${shareId}`),
            fetchShareLogs(shareId, shareManager.logLimit)
        ]);

        if (!res?.success) {
            setShareManager(prev => ({ ...prev, loading: false }));
            toast?.addError(res?.message || 'Failed to load share details');
            return;
        }

        const share = res.share;
        const durationForm = getDurationFormFromExpiresAt(share.expiresAt);
        setShareManager(prev => ({
            ...prev,
            loading: false,
            selectedShare: share,
            logs,
            editing: false,
            editForm: {
                name: share.name || '',
                requireLogin: Boolean(share.requireLogin),
                allowedEmails: Array.isArray(share.allowedEmails) ? share.allowedEmails : [],
                passcode: '',
                clearPasscode: false,
                durationValue: durationForm.durationValue,
                durationUnit: durationForm.durationUnit
            }
        }));
    };

    const createShareSubmit = async () => {
        setShareCreateModal(prev => ({ ...prev, submitting: true }));

        if (shareCreateModal.stage === 'access') {
            const response = await api.post('/api/shared-access', {
                folderPath: shareCreateModal.accessFolderPath,
                name: shareCreateModal.name,
                allowedEmails: parseEmailList(shareCreateModal.allowedEmails)
            });

            if (!response?.success) {
                setShareCreateModal(prev => ({ ...prev, submitting: false }));
                toast?.addError(response?.message || 'Failed to share folder');
                return;
            }

            setShareCreateModal(prev => ({ ...prev, visible: false, submitting: false }));
            toast?.addSuccess('Shared folder created');
            return;
        }

        if (shareCreateModal.mode === 'append') {
            if (!shareCreateModal.targetShareId) {
                setShareCreateModal(prev => ({ ...prev, submitting: false }));
                toast?.addError('No share selected to append to');
                return;
            }

            const appendRes = await api.post(`/api/shares/${shareCreateModal.targetShareId}/items`, {
                items: shareCreateModal.items
            });

            if (!appendRes?.success) {
                setShareCreateModal(prev => ({ ...prev, submitting: false }));
                toast?.addError(appendRes?.message || 'Failed to append items to share');
                return;
            }

            setShareCreateModal(prev => ({ ...prev, visible: false, submitting: false }));

            const targetId = Number(shareCreateModal.targetShareId);
            const targetShare = (shareCreateModal.availableShares || []).find((share) => Number(share.id) === targetId);
            if (sharesOnly || shareManager.visible) {
                await openShareManager();
                await openShareDetails(targetId);
            }

            const appendUrl = targetShare?.token ? `${window.location.origin}${withBasePath(`/shared/${targetShare.token}`)}` : null;
            if (appendUrl) {
                try {
                    await navigator.clipboard.writeText(appendUrl);
                    toast?.addSuccess('Items appended. Link copied to clipboard');
                } catch {
                    toast?.addSuccess('Items appended to share');
                }
            } else {
                toast?.addSuccess('Items appended to share');
            }
            return;
        }

        const payload = {
            name: shareCreateModal.name,
            requireLogin: shareCreateModal.requireLogin,
            allowedEmails: parseEmailList(shareCreateModal.allowedEmails),
            passcode: shareCreateModal.passcode,
            durationValue: shareCreateModal.durationUnit === 'never' ? null : Number(shareCreateModal.durationValue),
            durationUnit: shareCreateModal.durationUnit,
            items: shareCreateModal.items
        };

        const res = await api.post('/api/shares', payload);
        if (!res?.success) {
            setShareCreateModal(prev => ({ ...prev, submitting: false }));
            toast?.addError(res?.message || 'Failed to create share');
            return;
        }

        setShareCreateModal(prev => ({ ...prev, visible: false, submitting: false }));

        if (sharesOnly || shareManager.visible) {
            await openShareManager();
            await openShareDetails(res.share.id);
            toast?.addSuccess('Share created');
            return;
        }

        const sharedUrl = `${window.location.origin}${withBasePath(`/shared/${res.share.token}`)}`;
        try {
            await navigator.clipboard.writeText(sharedUrl);
            toast?.addSuccess('Shared successfully. Link copied to clipboard');
        } catch {
            toast?.addSuccess('Shared successfully');
        }
    };

    const saveShareSettings = async () => {
        const selected = shareManager.selectedShare;
        if (!selected) return;

        setShareManager(prev => ({ ...prev, loading: true }));
        const payload = {
            name: shareManager.editForm.name,
            requireLogin: shareManager.editForm.requireLogin,
            allowedEmails: parseEmailList(shareManager.editForm.allowedEmails),
            passcode: shareManager.editForm.passcode,
            clearPasscode: Boolean(shareManager.editForm.clearPasscode),
            durationValue: shareManager.editForm.durationUnit === 'never' ? null : Number(shareManager.editForm.durationValue),
            durationUnit: shareManager.editForm.durationUnit
        };

        const res = await api.patch(`/api/shares/${selected.id}`, payload);
        if (!res?.success) {
            setShareManager(prev => ({ ...prev, loading: false }));
            toast?.addError(res?.message || 'Failed to update share');
            return;
        }

        await fetchShares();
        await openShareDetails(selected.id);
        setShareManager(prev => ({ ...prev, loading: false, editing: false }));
        toast?.addSuccess('Share updated');
    };

    const deleteShare = async (shareId) => {
        const res = await api.delete(`/api/shares/${shareId}`);
        if (!res?.success) {
            toast?.addError(res?.message || 'Failed to cancel share');
            return;
        }

        setShareRowMenuId(null);
        await fetchShares();
        setShareManager(prev => ({ ...prev, selectedShare: prev.selectedShare?.id === shareId ? null : prev.selectedShare }));
        toast?.addSuccess('Share canceled');
    };

    const removeItemFromShare = async (itemId) => {
        const selected = shareManager.selectedShare;
        if (!selected) return;

        try {
            const response = await api.raw('DELETE', `/api/shares/${selected.id}/items`, { itemId });
            const result = await response.json();
            if (!result?.success) {
                toast?.addError(result?.message || 'Failed to remove item from share');
                return;
            }

            setShareManager((prev) => ({
                ...prev,
                selectedShare: result.share
            }));
            await fetchShares();
            toast?.addSuccess('Removed item from sharing');
        } catch {
            toast?.addError('Failed to remove item from share');
        }
    };

    const clearShareLogs = async () => {
        const selected = shareManager.selectedShare;
        if (!selected) return;
        const result = await api.delete(`/api/shares/${selected.id}/logs`);
        if (!result?.success) {
            toast?.addError(result?.message || 'Failed to clear logs');
            return;
        }

        setShareManager((prev) => ({ ...prev, logs: [] }));
        toast?.addSuccess('Access logs cleared');
    };

    const appendCurrentSelectionToShare = async () => {
        const selected = shareManager.selectedShare;
        if (!selected) return;

        const itemsToAppend = [...folders, ...files]
            .filter((item) => selectedItems.has(item.path))
            .map((item) => ({
                name: item.name,
                path: item.path,
                type: item.type === 'folder' ? 'folder' : 'file'
            }));

        if (!itemsToAppend.length) {
            toast?.addInfo('Select files/folders in explorer first');
            return;
        }

        const response = await api.post(`/api/shares/${selected.id}/items`, { items: itemsToAppend });
        if (!response?.success) {
            toast?.addError(response?.message || 'Failed to append selected items');
            return;
        }

        setShareManager((prev) => ({
            ...prev,
            selectedShare: response.share
        }));
        await fetchShares();
        toast?.addSuccess('Selected items added to this share');
    };

    const reloadLogs = async (limit) => {
        const selected = shareManager.selectedShare;
        if (!selected) return;

        setShareManager((prev) => ({ ...prev, loading: true, logLimit: limit }));
        const logs = await fetchShareLogs(selected.id, limit);
        setShareManager((prev) => ({ ...prev, logs, loading: false, logLimit: limit }));
    };

    const copyShareLink = async (token) => {
        const url = `${window.location.origin}${withBasePath(`/shared/${token}`)}`;
        try {
            await navigator.clipboard.writeText(url);
            toast?.addSuccess('Share link copied');
        } catch {
            toast?.addError('Failed to copy link');
        }
    };

    const jumpToItemLocation = (itemPath) => {
        const dirPath = itemPath.includes('/') ? itemPath.substring(0, itemPath.lastIndexOf('/')) : '';
        onNavigateToFile?.(dirPath);
        setShareManager(prev => ({ ...prev, visible: false }));
        toast?.addInfo(`Navigated to ${dirPath || 'root'}`);
    };

    useEffect(() => {
        if (!shareManager.visible) return;
        const handleDocPointerDown = (event) => {
            const target = event.target;

            if (shareManagerModalRef.current?.contains(target)) {
                const activeRowMenuButton = shareRowMenuId ? shareRowMenuButtonRefs.current.get(shareRowMenuId) : null;
                if (activeRowMenuButton?.contains(target)) return;
                return;
            }

            setShareRowMenuId(null);
            setShareItemMenuId(null);
        };
        document.addEventListener('pointerdown', handleDocPointerDown);
        return () => document.removeEventListener('pointerdown', handleDocPointerDown);
    }, [shareManager.visible, shareRowMenuId]);

    useEffect(() => {
        if (loading) {
            setShowLoadingOverlay(true);
            return;
        }

        const timer = setTimeout(() => {
            setShowLoadingOverlay(false);
        }, 220);

        return () => clearTimeout(timer);
    }, [loading]);

    const handleResizeStart = (e, column) => {
        e.preventDefault();
        const totalWidth = Object.values(columnWidths).reduce((total, width) => total + width, 0);
        const availableWidth = headerInnerRef.current?.getBoundingClientRect().width || 0;
        if (column === "size") {
            setResizing({
                isResizing: true,
                startX: e.clientX,
                columnWidth: columnWidths[column],
                neighborWidth: 0,
                availableWidth,
                totalWidth,
                column,
                neighbor: null,
                mode: "free"
            });
            return;
        }

        const neighbor = detailColumnOrder[detailColumnOrder.indexOf(column) + 1];
        if (!neighbor) return;
        setResizing({
            isResizing: true,
            startX: e.clientX,
            columnWidth: columnWidths[column],
            neighborWidth: columnWidths[neighbor],
            availableWidth,
            totalWidth: Object.values(columnWidths).reduce((total, width) => total + width, 0),
            column,
            neighbor,
            mode: "pair"
        });
    };

    const handleResizeMove = useCallback((e) => {
        if (!resizing.isResizing) return;

        if (resizing.mode === "free") {
            const maxWidth = Math.max(
                resizing.columnWidth,
                minColumnWidths[resizing.column],
                resizing.availableWidth - (resizing.totalWidth - resizing.columnWidth)
            );
            const width = Math.min(
                maxWidth,
                Math.max(minColumnWidths[resizing.column], resizing.columnWidth + e.clientX - resizing.startX)
            );
            setColumnWidths(prev => ({ ...prev, [resizing.column]: width }));
            return;
        }

        const shrinkRatio = resizing.totalWidth > resizing.availableWidth && resizing.availableWidth > 0
            ? resizing.availableWidth / resizing.totalWidth
            : 1;
        const requestedDelta = (e.clientX - resizing.startX) / shrinkRatio;
        const minDelta = minColumnWidths[resizing.column] - resizing.columnWidth;
        const maxDelta = resizing.neighborWidth - minColumnWidths[resizing.neighbor];
        const delta = Math.min(maxDelta, Math.max(minDelta, requestedDelta));
        setColumnWidths(prev => ({
            ...prev,
            [resizing.column]: resizing.columnWidth + delta,
            [resizing.neighbor]: resizing.neighborWidth - delta
        }));
    }, [resizing]);

    const handleResizeEnd = useCallback(() => {
        setResizing({
            isResizing: false,
            startX: 0,
            columnWidth: 0,
            neighborWidth: 0,
            availableWidth: 0,
            totalWidth: 0,
            column: null,
            neighbor: null,
            mode: null
        });
    }, []);

    useEffect(() => {
        if (resizing.isResizing) {
            document.addEventListener('mousemove', handleResizeMove);
            document.addEventListener('mouseup', handleResizeEnd);
            return () => {
                document.removeEventListener('mousemove', handleResizeMove);
                document.removeEventListener('mouseup', handleResizeEnd);
            };
        }
    }, [resizing.isResizing, handleResizeMove, handleResizeEnd]);

    const measureCanvasRef = useRef(null);
    const ensureMeasureCtx = () => {
        if (!measureCanvasRef.current) {
            const c = document.createElement('canvas');
            measureCanvasRef.current = c.getContext('2d');
        }
        return measureCanvasRef.current;
    };
    const measureText = (text, font = '13px system-ui, -apple-system, Segoe UI, Roboto, Arial') => {
        const ctx = ensureMeasureCtx();
        if (!ctx) return text.length * 8 + 16;
        ctx.font = font;
        return ctx.measureText(String(text)).width;
    };
    const autoSizeColumn = (column) => {
        try {
            const padding = column === 'name' ? 56 : 28;
            const headerLabel = column === 'name' ? 'Name' : column === 'dateModified' ? 'Date modified' : column === 'type' ? 'Type' : 'Size';
            let maxW = measureText(headerLabel);
            const items = [...folders, ...files];
            for (const it of items) {
                let text = '';
                switch (column) {
                    case 'name': text = it.name || ''; break;
                    case 'dateModified': text = formatDate(it.modified || it.updatedAt || it.createdAt) || ''; break;
                    case 'type': text = it.type === 'folder' ? t('File folder') : t(getFileType(it.name)); break;
                    case 'size': text = it.type === 'folder' ? '—' : formatFileSize(it.size || 0); break;
                }
                const w = measureText(text);
                if (w > maxW) maxW = w;
            }
            const proposed = Math.max(minColumnWidths[column], Math.ceil(maxW + padding));
            setColumnWidths(prev => ({ ...prev, [column]: proposed }));
        } catch { }
    };

    useEffect(() => {
        if (!socket) return;

        const handleFavouritesUpdated = () => {
            if (currentPath === 'favourites') {
                refreshContent();
            }
        };

        socket.on('favourites-updated', handleFavouritesUpdated);

        return () => {
            socket.off('favourites-updated', handleFavouritesUpdated);
        };
    }, [socket, currentPath]);

    const handleRenameInput = (e) => {
        setRenaming(prev => ({ ...prev, value: e.target.value }));
    };

    const submitRename = async () => {
        if (!renaming.active || renaming.items.length === 0 || !renaming.value.trim()) {
            return cancelRename();
        }

        const items = renaming.items;
        const newName = renaming.value.trim();

        try {
            if (items.length === 1) {
                const item = items[0];
                if (newName === item.name) {
                    return cancelRename();
                }

                const requestData = {
                    oldPath: item.path,
                    newName: newName
                };

                const response = await api.post(privateMode ? '/api/user/private/files' : '/api/files/rename', privateMode
                    ? { action: 'rename', ...requestData }
                    : requestData);

                if (response.success) {
                    if (item.isFavourited) {
                        const newPath = item.path.replace(item.name, newName);
                        await api.post('/api/user/favourites', {
                            action: 'update-path',
                            items: [{
                                oldPath: item.path,
                                newPath: newPath,
                                newName: newName,
                                isFolder: item.type === 'folder'
                            }]
                        });
                    }
                    refreshContent();
                    toast?.addSuccess('Renamed successfully');
                } else {
                    toast?.addError('Failed to rename');
                }
            } else {
                const baseName = newName;
                for (let i = 0; i < items.length; i++) {
                    const item = items[i];
                    const originalExt = item.name.includes('.') ? '.' + item.name.split('.').pop() : '';
                    const finalName = i === 0 ? baseName + originalExt : `${baseName} (${i})${originalExt}`;

                    const requestData = {
                        oldPath: item.path,
                        newName: finalName
                    };

                    const response = await api.post(privateMode ? '/api/user/private/files' : '/api/files/rename', privateMode
                        ? { action: 'rename', ...requestData }
                        : requestData);
                    if (response.success && item.isFavourited) {
                        const newPath = item.path.replace(item.name, finalName);
                        await api.post('/api/user/favourites', {
                            action: 'update-path',
                            items: [{
                                oldPath: item.path,
                                newPath: newPath,
                                newName: finalName,
                                isFolder: item.type === 'folder'
                            }]
                        });
                    }
                }
                refreshContent();
                toast?.addSuccess('Items renamed');
            }
        } catch (error) {

            toast?.addError('Error renaming');
        }

        cancelRename();
    };

    const cancelRename = () => {
        setRenaming({ active: false, items: [], value: "" });
    };

    const generateQRCode = async (type, items) => {
        if (privateMode) {
            toast?.addError('Sharing is disabled for private storage');
            return;
        }
        setQrModal({
            visible: true,
            type,
            qrCode: null,
            items,
            loading: true
        });

        try {
            const response = await api.post('/api/qr/generate', {
                type,
                items: items.map(item => ({
                    path: item.path,
                    name: item.name,
                    type: item.type
                })),
                currentPath
            });

            if (response.success) {
                setQrModal({
                    visible: true,
                    type,
                    qrCode: response.qrCode,
                    items,
                    loading: false
                });
                toast?.addSuccess(type === 'download' ? 'QR code ready (download)' : 'QR code ready (upload)');
            } else {
                setQrModal({ visible: false, type: null, qrCode: null, items: [], loading: false });
                toast?.addError('Failed to generate QR code');
            }
        } catch (error) {
            setQrModal({ visible: false, type: null, qrCode: null, items: [], loading: false });
            toast?.addError('Error generating QR code');
        }
    };

    const loadContents = useCallback(async () => {
        if (currentPath === undefined) return;
        if (currentPath === 'favourites') return;
        setLoading(true);
        try {

            const cacheParam = process.env.NODE_ENV === 'development' ? `&_t=${Date.now()}` : '';
            const endpoint = privateMode ? "/api/user/private/files" : "/api/files";
            const url = `${endpoint}?path=${encodeURIComponent(currentPath)}${cacheParam}`;
            const data = await api.get(url);
            if (!data?.success) {
                if (currentPath === '' && data?.code !== 'unauthorized') {
                    onRootLoadError?.({
                        code: data?.code || 'storage_root_unavailable',
                        message: data?.message || data?.error || 'The upload folder configured in your .env file could not be loaded.'
                    });
                }

                setFolders([]);
                setFiles([]);
                setSelectedItems(new Set());
                setLastSelectedItem(null);
                return;
            }

            if (currentPath === '') {
                onRootLoadError?.(null);
            }

            setFolders(data.folders || []);
            setFiles((data.files || []).map(f => ({
                ...f,
                privateMode,
                size: f.size && typeof f.size !== 'number' ? Number(f.size) : f.size
            })));
            setSelectedItems(new Set());
            setLastSelectedItem(null);
        } catch (error) {
            console.error('Error loading file contents:', error);
            setFolders([]);
            setFiles([]);

            if (currentPath === '') {
                onRootLoadError?.({
                    code: error?.code || 'storage_root_unavailable',
                    message: error?.message || 'The upload folder configured in your .env file could not be loaded.'
                });
            }
        } finally {
            setLoading(false);
            markInitialLoadComplete();
        }
    }, [currentPath, markInitialLoadComplete, onRootLoadError, privateMode]);

    const refreshContent = useCallback(() => {
        if (currentPath === "favourites") {
            api.get("/api/user/favourites")
                .then(data => {
                    if (data.success) {
                        setFiles(data.files || []);
                        setFolders(data.folders || []);
                    }
                });
        } else {
            loadContents();
        }
    }, [currentPath, loadContents]);

    useImperativeHandle(ref, () => ({
        triggerFavorite: (items, mode = 'auto') => {
            if (mode === 'add') {
                handleContextMenuAction('add-favorite', items);
                return;
            }
            if (mode === 'remove') {
                handleContextMenuAction('remove-favorite', items);
                return;
            }
            handleContextMenuAction('favorite', items);
        },
        refresh: refreshContent,
        generateQRCode: (type, items) => generateQRCode(type, items),
        openShareCreate: (items) => openShareCreate(items),
        openShareManager: () => openShareManager(),
        closeShareManager: () => {
            setShareManager(prev => ({ ...prev, visible: false }));
            setShareRowMenuId(null);
            setShareItemMenuId(null);
        },
        closeMenus: () => {
            setContextMenu(prev => ({ ...prev, visible: false }));
            setConfirmState(prev => ({ ...prev, open: false, context: null, action: '' }));
            setQrModal(prev => ({ ...prev, visible: false }));
            setShareRowMenuId(null);
            setShareItemMenuId(null);
        },
        updateItem: (path, patch) => {
            if (!path) return;
            setFiles(prev => prev.map(f => f.path === path ? { ...f, ...patch } : f));
            setFolders(prev => prev.map(f => f.path === path ? { ...f, ...patch } : f));
        },
        selectAll: () => {
            try {
                const allItems = [...folders, ...files];
                const allPaths = new Set(allItems.map(item => item.path));
                setSelectedItems(allPaths);
                onSelectionChange?.(allItems);
            } catch (error) {

            }
        },
        startRename: (item) => {
            if (!item) return;
            setRenaming({ active: true, items: [item], value: item.name });
        },
        clearSelection: () => {
            setSelectedItems(new Set());
            setLastSelectedItem(null);
            onSelectionChange?.([]);
        },
        getSelectableCount: () => {
            const filteredFoldersNow = folders.filter(f => f.name !== '.thumbnails' && !f.path.endsWith('/.thumbnails'));
            const filteredFilesNow = files.filter(f => !f.path.includes('/.thumbnails/') && !f.name.startsWith('.thumbnails'));
            return filteredFoldersNow.length + filteredFilesNow.length;
        }
    }));

    useEffect(() => {
        if (currentPath === "favourites") {
            const loadFavourites = async () => {
                try {
                    const data = await api.get("/api/user/favourites");
                    if (data.success) {
                        setFiles(data.files || []);
                        setFolders(data.folders || []);
                        try {
                            const cleanupResponse = await api.post('/api/user/favourites', {
                                action: 'cleanup-orphaned'
                            });

                            if (cleanupResponse.success && cleanupResponse.cleaned > 0) {
                                const refreshData = await api.get("/api/user/favourites");
                                if (refreshData.success) {
                                    setFiles(refreshData.files || []);
                                    setFolders(refreshData.folders || []);
                                }
                            }
                        } catch (error) {
                            console.error("Failed to clean up favourites:", error);
                        }
                    }
                } catch (error) {
                    console.error("Error loading favourites:", error);
                } finally {
                    markInitialLoadComplete();
                }
            };
            loadFavourites();
        } else {
            loadContents();
        }
    }, [currentPath, loadContents, markInitialLoadComplete]);

    useEffect(() => {
        if (!socket) return;

        socket?.on("file-updated", (payload) => {
            if (payload.path === currentPath) {
                handleFileUpdate(payload);
            }
        });

        socket?.on("fileUploadedViaQR", (payload) => {
            if (payload.userId === user?.id && payload.path === currentPath) {
                loadContents();
            }
        });

        return () => {
            socket?.off("file-updated");
            socket?.off("fileUploadedViaQR");
        };
    }, [socket, currentPath, user?.id]);

    const handleFileUpdate = (payload) => {
        switch (payload.action) {
            case 'rename':
                handleItemRename(payload.oldName, payload.newName);
                break;
            case 'delete':
                handleItemsDelete(payload.deletedItems);
                break;
            case 'upload':
                handleItemsAdd(payload.files || payload.newItems);
                break;
            case 'create':
                handleItemsAdd(payload.newItems || payload.files);
                break;
            case 'refresh':
            default:
                loadContents();
                break;
        }
    };

    const handleItemRename = (oldName, newName) => {
        setFolders(prev => prev.map(folder =>
            folder.name === oldName
                ? { ...folder, name: newName, path: folder.path.replace(oldName, newName) }
                : folder
        ));

        setFiles(prev => prev.map(file =>
            file.name === oldName
                ? { ...file, name: newName, path: file.path.replace(oldName, newName) }
                : file
        ));

        setSelectedItems(prev => {
            const newSelected = new Set();
            prev.forEach(path => {
                if (path.endsWith(oldName)) {
                    newSelected.add(path.replace(oldName, newName));
                } else {
                    newSelected.add(path);
                }
            });
            return newSelected;
        });
    };

    const handleItemsDelete = (deletedItems) => {
        const deletedNames = deletedItems.map(item => item.name);

        setFolders(prev => prev.filter(folder => !deletedNames.includes(folder.name)));
        setFiles(prev => prev.filter(file => !deletedNames.includes(file.name)));

        setSelectedItems(prev => {
            const newSelected = new Set();
            prev.forEach(path => {
                const itemName = path.split('/').pop();
                if (!deletedNames.includes(itemName)) {
                    newSelected.add(path);
                }
            });
            return newSelected;
        });
    };

    const handleItemsAdd = (newItems) => {
        if (!newItems || !Array.isArray(newItems)) {

            loadContents();
            return;
        }

        newItems.forEach(item => {
            const itemType = item.type || (item.name && item.name.includes('.') ? 'file' : 'folder');
            const itemName = item.name;
            const itemPath = item.path;

            if (itemType === 'folder') {
                setFolders(prev => {
                    if (prev.some(f => f.name === itemName)) return prev;
                    return [...prev, {
                        ...item,
                        type: 'folder',
                        name: itemName,
                        path: itemPath
                    }].sort((a, b) => a.name.localeCompare(b.name));
                });
            } else {
                setFiles(prev => {
                    if (prev.some(f => f.name === itemName)) return prev;
                    return [...prev, {
                        ...item,
                        type: 'file',
                        name: itemName,
                        path: itemPath,
                        size: item.size || 0
                    }].sort((a, b) => a.name.localeCompare(b.name));
                });
            }
        });
    };

    const getViewableFiles = () => {
        return files.filter(item => item.type !== 'email-group' && item.type === 'file');
    };

    useEffect(() => {
        const handleClick = () => {
            if (contextMenu.visible) {
                setContextMenu(prev => ({ ...prev, visible: false }));
            }
        };

        document.addEventListener('click', handleClick);
        return () => document.removeEventListener('click', handleClick);
    }, [contextMenu.visible]);

    const handleItemClick = (item, event) => {
        if (marqueeClickBlockRef.current) {
            marqueeClickBlockRef.current = false;
            event.preventDefault();
            event.stopPropagation();
            return;
        }

        if (mobile && longPressTriggeredRef.current) {
            longPressTriggeredRef.current = false;
            event.preventDefault();
            return;
        }

        if (mobile && selectedItems.size > 0) {
            const newSelected = new Set(selectedItems);
            if (newSelected.has(item.path)) {
                newSelected.delete(item.path);
            } else {
                newSelected.add(item.path);
            }
            setSelectedItems(newSelected);
            setLastSelectedItem(newSelected.size > 0 ? item : null);
            return;
        }

        if (mobile && item.type === 'folder' && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
            onFolderDoubleClick(item.path);
            return;
        }

        if (mobile && item.type === 'file' && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
            if (isViewableFile(item.name)) {
                openFileViewer(item);
            } else {
                (privateMode ? downloadPrivateFile : downloadFile)(item.path, item.name);
            }
            return;
        }

        if (event.ctrlKey || event.metaKey) {

            const newSelected = new Set(selectedItems);
            if (newSelected.has(item.path)) {
                newSelected.delete(item.path);
            } else {
                newSelected.add(item.path);
            }
            setSelectedItems(newSelected);
            setLastSelectedItem(item);
        } else if (event.shiftKey) {

            if (!lastSelectedItem) {

                setSelectedItems(new Set([item.path]));
                setLastSelectedItem(item);
            } else {
                const lastIndex = pathIndexMap.get(lastSelectedItem.path) ?? -1;
                const currentIndex = pathIndexMap.get(item.path) ?? -1;

                if (lastIndex !== -1 && currentIndex !== -1) {
                    const startIndex = Math.min(lastIndex, currentIndex);
                    const endIndex = Math.max(lastIndex, currentIndex);

                    const newSelected = new Set();

                    for (let i = startIndex; i <= endIndex; i++) {
                        newSelected.add(combinedSortedItems[i].path);
                    }

                    setSelectedItems(newSelected);
                }
            }
        } else {

            setSelectedItems(new Set([item.path]));
            setLastSelectedItem(item);
        }
    };

    const handleItemRightClick = (item, event) => {
        if (mobile) {
            return;
        }
        event.preventDefault();
        let updatedSelection;
        if (!selectedItems.has(item.path)) {
            updatedSelection = new Set([item.path]);
            setSelectedItems(updatedSelection);
            setLastSelectedItem(item);
        } else {
            updatedSelection = selectedItems;
        }

        const allItems = [...folders, ...files];
        const selectedItemsData = allItems.filter(i =>
            updatedSelection.has(i.path) && i.type !== 'email-group'
        ).map(i => ({
            ...i,
            type: i.type === 'folder' ? 'folder' : 'file'
        }));

        setContextMenu({
            visible: true,
            x: event.clientX,
            y: event.clientY,
            items: selectedItemsData
        });
    };

    const handleMobileItemMenuButton = (item, event) => {
        event.preventDefault();
        event.stopPropagation();

        const rect = event.currentTarget.getBoundingClientRect();
        setContextMenu({
            visible: true,
            x: Math.max(8, rect.right - 6),
            y: rect.bottom + 6,
            items: [item]
        });
    };

    const clearLongPressTimer = () => {
        if (longPressTimerRef.current) {
            clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
        }
    };

    const handleItemTouchStart = (item, event) => {
        if (!mobile) return;
        const touch = event.touches?.[0];
        touchStartPointRef.current = {
            x: touch?.clientX ?? 0,
            y: touch?.clientY ?? 0
        };
        longPressTriggeredRef.current = false;
        clearLongPressTimer();
        longPressTimerRef.current = setTimeout(() => {
            longPressTriggeredRef.current = true;
            setSelectedItems((prev) => {
                const next = new Set(prev);
                next.add(item.path);
                return next;
            });
            setLastSelectedItem(item);
        }, 420);
    };

    const handleItemTouchMove = (event) => {
        if (!mobile || !longPressTimerRef.current) return;
        const touch = event.touches?.[0];
        const dx = Math.abs((touch?.clientX ?? 0) - touchStartPointRef.current.x);
        const dy = Math.abs((touch?.clientY ?? 0) - touchStartPointRef.current.y);
        if (dx > 10 || dy > 10) {
            clearLongPressTimer();
        }
    };

    const handleItemTouchEnd = () => {
        if (!mobile) return;
        clearLongPressTimer();
    };

    const clearMarqueeSelection = useCallback(() => {
        marqueeCleanupRef.current?.();
        marqueeCleanupRef.current = null;
        marqueeSelectionRef.current = {
            active: false,
            dragging: false,
            startX: 0,
            startY: 0,
            currentX: 0,
            currentY: 0,
            additive: false,
            baseSelection: new Set()
        };
        setMarqueeSelection(null);
    }, []);

    useEffect(() => {
        return () => {
            marqueeCleanupRef.current?.();
        };
    }, []);

    const getMarqueeTargetItems = useCallback((selectionRect) => {
        const container = scrollContainerRef.current;
        if (!container || !selectionRect) return [];

        const elements = Array.from(container.querySelectorAll('[data-upload-selectable="true"]'));
        const matchedPaths = [];

        for (const element of elements) {
            const elementRect = element.getBoundingClientRect();
            const overlaps = !(
                elementRect.right < selectionRect.left ||
                elementRect.left > selectionRect.right ||
                elementRect.bottom < selectionRect.top ||
                elementRect.top > selectionRect.bottom
            );

            if (overlaps && element.dataset.uploadPath) {
                matchedPaths.push(element.dataset.uploadPath);
            }
        }

        return matchedPaths;
    }, []);

    const startMarqueeSelection = useCallback((event) => {
        if (mobile || event.button !== 0) return;
        if (event.defaultPrevented) return;
        if (event.shiftKey || event.ctrlKey || event.metaKey) return;

        const container = scrollContainerRef.current;
        if (!container) return;

        const target = event.target;
        if (target?.closest?.('button, input, textarea, select, a, [role="button"]')) return;
        if (target?.closest?.('[data-upload-selectable="true"]')) return;

        event.preventDefault();
        event.stopPropagation();

        const additive = Boolean(event.ctrlKey || event.metaKey);
        const baseSelection = additive ? new Set(selectedItems) : new Set();

        marqueeSelectionRef.current = {
            active: true,
            dragging: false,
            startX: event.clientX,
            startY: event.clientY,
            currentX: event.clientX,
            currentY: event.clientY,
            additive,
            baseSelection
        };

        setMarqueeSelection({
            left: event.clientX,
            top: event.clientY,
            width: 0,
            height: 0
        });

        const updateSelection = (moveEvent) => {
            const selection = marqueeSelectionRef.current;
            if (!selection.active) return;

            const dx = moveEvent.clientX - selection.startX;
            const dy = moveEvent.clientY - selection.startY;
            const distance = Math.hypot(dx, dy);

            if (!selection.dragging && distance < 4) {
                return;
            }

            selection.dragging = true;
            selection.currentX = moveEvent.clientX;
            selection.currentY = moveEvent.clientY;

            const left = Math.min(selection.startX, selection.currentX);
            const top = Math.min(selection.startY, selection.currentY);
            const right = Math.max(selection.startX, selection.currentX);
            const bottom = Math.max(selection.startY, selection.currentY);
            const selectionRect = { left, top, right, bottom };

            setMarqueeSelection({
                left,
                top,
                width: right - left,
                height: bottom - top
            });

            const selectedPaths = getMarqueeTargetItems(selectionRect);
            const nextSelected = new Set(selection.additive ? selection.baseSelection : []);
            selectedPaths.forEach((path) => nextSelected.add(path));

            setSelectedItems(nextSelected);

            const selectedItem = [...folders, ...files].find((item) => nextSelected.has(item.path)) || null;
            setLastSelectedItem(selectedItem);
        };

        const finishSelection = () => {
            const selection = marqueeSelectionRef.current;
            if (!selection.active) return;

            const wasDragging = selection.dragging;
            const finalSelection = selection.additive ? new Set(selection.baseSelection) : new Set();

            if (!wasDragging) {
                if (!selection.additive) {
                    setSelectedItems(new Set());
                    setLastSelectedItem(null);
                } else {
                    setSelectedItems(finalSelection);
                }
                clearMarqueeSelection();
                return;
            }

            const left = Math.min(selection.startX, selection.currentX);
            const top = Math.min(selection.startY, selection.currentY);
            const right = Math.max(selection.startX, selection.currentX);
            const bottom = Math.max(selection.startY, selection.currentY);
            const selectedPaths = getMarqueeTargetItems({ left, top, right, bottom });

            selectedPaths.forEach((path) => finalSelection.add(path));
            setSelectedItems(finalSelection);

            const selectedItem = [...folders, ...files].find((item) => finalSelection.has(item.path)) || null;
            setLastSelectedItem(selectedItem);
            marqueeClickBlockRef.current = true;
            window.setTimeout(() => {
                marqueeClickBlockRef.current = false;
            }, 0);
            clearMarqueeSelection();
        };

        document.addEventListener('mousemove', updateSelection);
        document.addEventListener('mouseup', finishSelection, { once: true });

        marqueeCleanupRef.current = () => {
            document.removeEventListener('mousemove', updateSelection);
            document.removeEventListener('mouseup', finishSelection);
            marqueeSelectionRef.current.active = false;
            marqueeSelectionRef.current.dragging = false;
            setMarqueeSelection(null);
        };
    }, [clearMarqueeSelection, files, folders, getMarqueeTargetItems, mobile, selectedItems]);

    const isViewableFile = (filename) => {
        const ext = filename.split('.').pop()?.toLowerCase();
        const viewableExtensions = [
            'jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp', 'avif',
            'mp4', 'webm', 'ogg', 'avi', 'mov', 'wmv', 'flv', 'mkv', 'm4v', '3gp', '3g2', 'mpg', 'mpeg', 'mts', 'm2ts',
            'mp3', 'wav', 'flac', 'm4a', 'm4b', 'aac', 'acc', 'oga', 'opus', 'wma', 'aif', 'aiff',
            ...RAW_IMAGE_EXTENSIONS,
            'txt', 'md', 'json', 'xml', 'csv', 'log',
            'js', 'jsx', 'ts', 'tsx', 'html', 'htm', 'css', 'scss', 'sass',
            'py', 'java', 'c', 'cpp', 'h', 'cs', 'php', 'rb', 'go', 'rs',
            'swift', 'sql', 'sh', 'bash', 'ps1', 'yml', 'yaml', 'toml', 'ini', 'cfg',
            'pdf', 'docx'
        ];
        return viewableExtensions.includes(ext);
    };

    const openFileViewer = (file) => {
        const viewableFiles = getViewableFiles();
        const currentIndex = viewableFiles.findIndex(f => f.path === file.path);

        if (currentIndex !== -1) {
            setFileViewer({
                isOpen: true,
                currentIndex,
                files: viewableFiles
            });
        }
    };

    const [confirmState, setConfirmState] = useState({
        open: false,
        title: '',
        message: '',
        destructive: false,
        context: null,
        confirmLabel: 'Confirm',
        cancelLabel: 'Cancel',
        action: ''
    });

    const openConfirm = (cfg) => setConfirmState(prev => ({ ...prev, open: true, ...cfg }));
    const closeConfirm = () => setConfirmState(prev => ({ ...prev, open: false, context: null, action: '' }));

    const executeConfirmedAction = async () => {
        const { action, context } = confirmState;
        if (!action) { closeConfirm(); return; }
        try {
            switch (action) {
                case 'fileViewer-delete': {
                    const file = context;
                    const requestData = { paths: [file.path] };
                    const response = await api.post('/api/files/delete', {
                        ...requestData,
                        storage: privateMode ? 'private' : 'main'
                    });
                    if (response.success) {
                        setFileViewer(prev => ({ ...prev, isOpen: false }));
                        refreshContent();
                        toast?.addSuccess('File deleted');
                    } else {
                        toast?.addError('Failed to delete file');
                    }
                    break;
                }
                case 'context-delete': {
                    const items = context;
                    const requestData = { paths: items.map(i => i.path) };
                    const response = await api.post('/api/files/delete', {
                        ...requestData,
                        storage: privateMode ? 'private' : 'main'
                    });
                    if (response.success) {
                        setSelectedItems(new Set());
                        setLastSelectedItem(null);
                        refreshContent();
                        toast?.addSuccess(items.length === 1 ? 'Item deleted' : `${items.length} items deleted`);
                    } else toast?.addError('Failed to delete items');
                    break;
                }
                case 'context-download-mode': {
                    const items = context;
                    items.forEach(item => {
                        if (item.type === 'file') (privateMode ? downloadPrivateFile : downloadFile)(item.path, item.name);
                        else if (item.type === 'folder') downloadFolder(item.path, item.name, privateMode);
                    });
                    break;
                }
                case 'favorite-multi-add': {
                    const items = context;
                    for (const item of items) {
                        if (!item.isFavourited) {
                            try {
                                await api.post('/api/user/favourites', {
                                    fileId: item.type === 'file' ? item.id : undefined,
                                    folderId: item.type === 'folder' ? item.id : undefined,
                                    action: 'add'
                                });
                                if (item.type === 'file') {
                                    setFiles(prev => prev.map(f => f.path === item.path ? { ...f, isFavourited: true } : f));
                                } else {
                                    setFolders(prev => prev.map(f => f.path === item.path ? { ...f, isFavourited: true } : f));
                                }
                            } catch (e) { console.error('Error updating favorite status:', e); }
                        }
                    }
                    refreshContent();
                    toast?.addInfo('Added to favourites');
                    break;
                }
                case 'favorite-multi-remove': {
                    const { items, fromFavouritesPath } = context;
                    if (fromFavouritesPath) {
                        const response = await api.post('/api/user/favourites', {
                            action: 'remove',
                            items: items.map(item => ({ name: item.name, path: item.path, isFolder: item.isFolder || item.type === 'folder' }))
                        });
                        if (response.success) {
                            setFiles(prev => prev.filter(f => !items.some(it => it.name === f.name)));
                            setFolders(prev => prev.filter(f => !items.some(it => it.name === f.name)));
                            setSelectedItems(new Set());
                            setLastSelectedItem(null);

                            if (socket && socket.emit) {
                                socket.emit('favourites-updated', { userId: user?.id });
                            }
                            refreshContent();
                            toast?.addInfo('Removed from favourites');
                        } else toast?.addError(response.message || 'Failed to remove from favourites');
                    } else {
                        for (const item of items) {
                            if (item.isFavourited) {
                                try {
                                    await api.post('/api/user/favourites', {
                                        fileId: item.type === 'file' ? item.id : undefined,
                                        folderId: item.type === 'folder' ? item.id : undefined,
                                        action: 'remove'
                                    });
                                    if (item.type === 'file') setFiles(prev => prev.map(f => f.path === item.path ? { ...f, isFavourited: false } : f));
                                    else setFolders(prev => prev.map(f => f.path === item.path ? { ...f, isFavourited: false } : f));
                                } catch (e) { console.error('Error removing from favourites:', e); }
                            }
                        }

                        if (socket && socket.emit) {
                            socket.emit('favourites-updated', { userId: user?.id });
                        }
                        refreshContent();
                        toast?.addInfo('Removed from favourites');
                    }
                    break;
                }
                default:
                    break;
            }
        } finally {
            closeConfirm();
        }
    };

    const handleFileViewerAction = async (action, file) => {
        switch (action) {
            case 'rename':
                setRenaming({ active: true, items: [file], value: file.name });
                setFileViewer(prev => ({ ...prev, isOpen: false }));
                break;

            case 'delete':
                openConfirm({
                    title: t('Delete File'),
                    message: `${t('Are you sure you want to delete')} "${file.name}"? ${t('This action cannot be undone.')}`,
                    destructive: true,
                    confirmLabel: 'Delete',
                    context: file,
                    action: 'fileViewer-delete'
                });
                break;

            case 'favorite':
                try {
                    const action = file.isFavourited ? 'remove' : 'add';
                    await api.post('/api/user/favourites', {
                        fileId: file.id,
                        action
                    });

                    setFiles(prev => prev.map(f =>
                        f.path === file.path ? { ...f, isFavourited: !f.isFavourited } : f
                    ));

                    if (socket && socket.emit) {
                        socket.emit('favourites-updated', { userId: user?.id });
                    }
                    refreshContent();
                } catch (error) {

                }
                break;

            case 'properties':
                if (onProperties) {
                    onProperties([file]);
                } else {
                    toast?.addInfo('Properties function not available');
                }
                break;

            case 'share':
                openShareCreate([file]);
                break;
        }
    };

    const handleFolderDoubleClick = (folder) => {
        onFolderDoubleClick(folder.path);
    };

    const handleFileDoubleClick = (file) => {
        if (isViewableFile(file.name)) {
            openFileViewer(file);
        } else {
            (privateMode ? downloadPrivateFile : downloadFile)(file.path, file.name);
        }
    };

    const handleContextMenuAction = async (action, items) => {
        switch (action) {
            case 'open':
                if (items[0].type === 'folder') handleFolderDoubleClick(items[0]);
                else if (isViewableFile(items[0].name)) openFileViewer(items[0]);
                else (privateMode ? downloadPrivateFile : downloadFile)(items[0].path, items[0].name);
                break;

            case 'download': {
                items.forEach(item => {
                    if (item.type === 'file') (privateMode ? downloadPrivateFile : downloadFile)(item.path, item.name);
                    else if (item.type === 'folder') downloadFolder(item.path, item.name, privateMode);
                });
                break;
            }

            case 'download-qr':
                generateQRCode('download', items);
                break;

            case 'upload-qr':
                generateQRCode('upload', []);
                break;

            case 'rename':
                setRenaming({ active: true, items, value: items[0].name });
                break;

            case 'share':
                openShareCreate(items);
                break;

            case 'delete':
                openConfirm({
                    title: `${t('Delete')} ${items.length} ${items.length > 1 ? t('Items') : t('Item')}`,
                    message: `${t('Are you sure you want to delete')} ${items.length} ${t('item(s)')}? ${t('This cannot be undone.')}`,
                    destructive: true,
                    confirmLabel: 'Delete',
                    context: items,
                    action: 'context-delete'
                });
                break;

            case 'favorite':
                if (items.length === 1) {
                    const item = items[0];
                    const favoriteAction = item.isFavourited ? 'remove' : 'add';
                    try {
                        await api.post('/api/user/favourites', {
                            fileId: item.type === 'file' ? item.id : undefined,
                            folderId: item.type === 'folder' ? item.id : undefined,
                            action: favoriteAction
                        });

                        if (item.type === 'file') {
                            setFiles(prev => prev.map(f =>
                                f.path === item.path ? { ...f, isFavourited: !f.isFavourited } : f
                            ));
                        } else {
                            setFolders(prev => prev.map(f =>
                                f.path === item.path ? { ...f, isFavourited: !f.isFavourited } : f
                            ));
                        }

                        if (socket && socket.emit) {
                            socket.emit('favourites-updated', { userId: user?.id });
                        }

                        refreshContent();
                    } catch (error) {

                        toast?.addError('Failed to update favorite');
                    }
                } else {
                    openConfirm({
                        title: t('Add Favourites'),
                        message: `${t('Add')} ${items.length} ${t('items')} ${t('to favourites')}?`,
                        confirmLabel: 'Add',
                        context: items,
                        action: 'favorite-multi-add'
                    });
                }
                break;

            case 'add-favorite':
                for (const item of items) {
                    if (!item.isFavourited) {
                        try {
                            await api.post('/api/user/favourites', {
                                fileId: item.type === 'file' ? item.id : undefined,
                                folderId: item.type === 'folder' ? item.id : undefined,
                                action: 'add'
                            });

                            if (item.type === 'file') {
                                setFiles(prev => prev.map(f =>
                                    f.path === item.path ? { ...f, isFavourited: true } : f
                                ));
                            } else {
                                setFolders(prev => prev.map(f =>
                                    f.path === item.path ? { ...f, isFavourited: true } : f
                                ));
                            }
                        } catch (error) {

                        }
                    }
                }

                if (socket && socket.emit) {
                    socket.emit('favourites-updated', { userId: user?.id });
                }
                refreshContent();
                break;

            case 'remove-favorite':
                openConfirm({
                    title: t('Remove Favourites'),
                    message: `${t('Remove')} ${items.length === 1 ? `"${items[0].name}"` : `${items.length} ${t('items')}`} ${t('from favourites')}?`,
                    confirmLabel: 'Remove',
                    context: { items, fromFavouritesPath: currentPath === 'favourites' },
                    action: 'favorite-multi-remove'
                });
                break;

            case 'properties':
                if (onProperties) {
                    onProperties(items);
                } else {
                    toast?.addInfo('Properties function not available');
                }
                break;

            case 'go-to-location':
                if (items.length === 1 && items[0].path && onNavigateToFile) {

                    const filePath = items[0].path;
                    const dirPath = filePath.substring(0, filePath.lastIndexOf('/')) || '';
                    onNavigateToFile(dirPath);
                    toast?.addInfo(`Navigating to ${dirPath || 'root'}`);
                } else {
                    toast?.addError('Cannot navigate to file location');
                }
                break;

            default:
                break;
        }
    };

    const formatFileSize = (bytes) => {
        if (!bytes || bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    };
    useEffect(() => {
        if (onSelectionChange) {
            const selectedPaths = Array.from(selectedItems);
            const allItems = [...folders, ...files];
            const selectedItemsData = allItems.filter(item => selectedPaths.includes(item.path));
            onSelectionChange(selectedItemsData);
        }
    }, [selectedItems, folders, files, onSelectionChange]);
    const sortItems = (items, sortBy) => {
        return [...items].sort((a, b) => {
            switch (sortBy) {
                case 'name':
                    return a.name.localeCompare(b.name);
                case 'date':
                case 'modified':
                    return new Date(b.modified || 0) - new Date(a.modified || 0);
                case 'type':
                    if (a.type === 'folder' && b.type === 'folder') {
                        return a.name.localeCompare(b.name);
                    }
                    if (a.type === 'folder' && b.type !== 'folder') return -1;
                    if (a.type !== 'folder' && b.type === 'folder') return 1;

                    const aExt = a.name.split('.').pop()?.toLowerCase() || '';
                    const bExt = b.name.split('.').pop()?.toLowerCase() || '';

                    if (aExt !== bExt) {
                        return aExt.localeCompare(bExt);
                    }
                    return a.name.localeCompare(b.name);
                case 'size':
                    if (a.type === 'folder' && b.type !== 'folder') return -1;
                    if (a.type !== 'folder' && b.type === 'folder') return 1;
                    return (b.size || 0) - (a.size || 0);
                default:
                    return a.name.localeCompare(b.name);
            }
        });
    };

    const filteredFolders = folders.filter(f => f.name !== '.thumbnails' && !f.path.endsWith('/.thumbnails'));
    const filteredFiles = files.filter(f => !f.path.includes('/.thumbnails/') && !f.name.startsWith('.thumbnails'));
    const sortedFolders = sortItems(filteredFolders, sortBy);
    const sortedFiles = sortItems(filteredFiles, sortBy);

    const combinedSortedItems = useMemo(() => [...sortedFolders, ...sortedFiles], [sortedFolders, sortedFiles]);
    const pathIndexMap = useMemo(() => {
        const map = new Map();
        combinedSortedItems.forEach((it, idx) => map.set(it.path, idx));
        return map;
    }, [combinedSortedItems]);

    const scrollContainerRef = useRef(null);
    const headerInnerRef = useRef(null);
    const [virtual, setVirtual] = useState({ start: 0, end: 0, itemHeight: 35, containerHeight: 0 });

    const isVirtualizableView = false;
    const allRenderableItems = useMemo(() => isVirtualizableView ? [...sortedFolders, ...sortedFiles] : null, [isVirtualizableView, sortedFolders, sortedFiles]);
    const totalCount = allRenderableItems ? allRenderableItems.length : 0;

    useEffect(() => {
        if (!isVirtualizableView) return;
        const el = scrollContainerRef.current;
        if (!el) return;

        const measure = () => {
            const containerHeight = el.clientHeight;
            const firstItem = el.querySelector('[data-upload-selectable="true"]');
            const measuredItemHeight = firstItem?.getBoundingClientRect().height;
            const itemHeight = measuredItemHeight && measuredItemHeight > 0
                ? Math.ceil(measuredItemHeight)
                : (viewMode === 'details' ? 40 : 35);
            setVirtual(v => ({ ...v, containerHeight, itemHeight }));
        };
        const frame = requestAnimationFrame(measure);
        window.addEventListener('resize', measure);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('resize', measure);
        };
    }, [isVirtualizableView, viewMode, totalCount]);

    useEffect(() => {
        const el = scrollContainerRef.current;
        if (!el) return;
        const handleScroll = () => {
            if (isVirtualizableView) {
                const scrollTop = el.scrollTop;
                const itemHeight = virtual.itemHeight;
                const containerHeight = el.clientHeight;
                const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - 10);
                const visibleCount = Math.ceil(containerHeight / itemHeight) + 20;
                const endIndex = Math.min(totalCount, startIndex + visibleCount);
                setVirtual(v => ({ ...v, start: startIndex, end: endIndex }));
            }

            try {
                const left = el.scrollLeft || 0;
                if (headerInnerRef.current) headerInnerRef.current.style.transform = `translateX(${-left}px)`;
            } catch { }
        };
        el.addEventListener('scroll', handleScroll, { passive: true });
        handleScroll();
        return () => el.removeEventListener('scroll', handleScroll);
    }, [isVirtualizableView, totalCount, virtual.itemHeight]);

    let virtualizedFolders = sortedFolders;
    let virtualizedFiles = sortedFiles;
    let topSpacer = 0;
    let bottomSpacer = 0;
    if (isVirtualizableView) {

        const start = virtual.start || 0;
        const end = virtual.end || 0;
        if (totalCount > 0) {
            const folderCount = sortedFolders.length;
            const fileCount = sortedFiles.length;
            const sliceIndices = { start, end };
            const sliceFoldersStart = Math.min(folderCount, sliceIndices.start);
            const sliceFoldersEnd = Math.min(folderCount, sliceIndices.end);
            virtualizedFolders = sortedFolders.slice(sliceFoldersStart, sliceFoldersEnd);
            const remainingStartInFiles = Math.max(0, sliceIndices.start - folderCount);
            const remainingEndInFiles = Math.max(0, sliceIndices.end - folderCount);
            virtualizedFiles = sortedFiles.slice(remainingStartInFiles, remainingEndInFiles);
            topSpacer = (sliceIndices.start) * virtual.itemHeight;
            bottomSpacer = (totalCount - sliceIndices.end) * virtual.itemHeight;
        }
    }

    return (
        <div
            className={!sharesOnly ? `${styles.fileList} ${mobile ? styles.mobile : ''}` : undefined}
            style={sharesOnly ? { position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: 'var(--background)' } : undefined}
        >
            {!sharesOnly && showLoadingOverlay && <SoftLoading active={loading} />}
            {!mobile && marqueeSelection && (
                <div
                    className={styles.marqueeSelection}
                    style={{
                        left: `${marqueeSelection.left}px`,
                        top: `${marqueeSelection.top}px`,
                        width: `${marqueeSelection.width}px`,
                        height: `${marqueeSelection.height}px`
                    }}
                />
            )}
            {!sharesOnly && viewMode === 'details' && (
                <div className={styles.header}>
                    <div className={styles.headerTrack} ref={headerInnerRef}>
                        <div className={styles.headerCell} style={{ width: `${columnWidths.name}px` }}>
                            Name
                            <div
                                className={styles.resizeHandle}
                                onMouseDown={(e) => handleResizeStart(e, 'name')}
                                onDoubleClick={() => autoSizeColumn('name')}
                            />
                        </div>
                        <div className={styles.headerCell} style={{ width: `${columnWidths.dateModified}px` }}>
                            Date modified
                            <div
                                className={styles.resizeHandle}
                                onMouseDown={(e) => handleResizeStart(e, 'dateModified')}
                                onDoubleClick={() => autoSizeColumn('dateModified')}
                            />
                        </div>
                        <div className={styles.headerCell} style={{ width: `${columnWidths.type}px` }}>
                            Type
                            <div
                                className={styles.resizeHandle}
                                onMouseDown={(e) => handleResizeStart(e, 'type')}
                                onDoubleClick={() => autoSizeColumn('type')}
                            />
                        </div>
                        <div
                            className={styles.headerCell}
                            style={{ width: `${columnWidths.size}px` }}
                        >
                            Size
                            <div
                                className={styles.resizeHandle}
                                onMouseDown={(e) => handleResizeStart(e, 'size')}
                                onDoubleClick={() => autoSizeColumn('size')}
                            />
                        </div>
                    </div>
                </div>
            )}

            {!sharesOnly && (
                <div
                    ref={scrollContainerRef}
                    className={`${styles.content} ${styles[viewMode]}`}
                    onMouseDown={!mobile ? startMarqueeSelection : undefined}
                >
                    {isVirtualizableView && topSpacer > 0 && (
                        <div style={{ height: topSpacer, pointerEvents: 'none' }} />
                    )}
                    {(isVirtualizableView ? virtualizedFolders : sortedFolders).map(folder => {
                        const isIconView = ['extraLargeIcons', 'largeIcons', 'mediumIcons', 'smallIcons'].includes(viewMode);
                        const isTilesView = viewMode === 'tiles';
                        const isGridView = viewMode === 'grid';
                        const isListOrDetailsView = ['list', 'details'].includes(viewMode);

                        return (
                            <div
                                key={`folder-${folder.path}`}
                                className={`${styles.item} ${selectedItems.has(folder.path) ? styles.selected : ''}`}
                                data-upload-selectable="true"
                                data-upload-path={folder.path}
                                onClick={(e) => handleItemClick(folder, e)}
                                onDoubleClick={() => {
                                    if (mobile && selectedItems.size > 0) return;
                                    handleFolderDoubleClick(folder);
                                }}
                                onContextMenu={(e) => {
                                    if (mobile) {
                                        e.preventDefault();
                                        return;
                                    }
                                    handleItemRightClick(folder, e);
                                }}
                                onTouchStart={(e) => handleItemTouchStart(folder, e)}
                                onTouchMove={handleItemTouchMove}
                                onTouchEnd={handleItemTouchEnd}
                                onTouchCancel={handleItemTouchEnd}
                                style={{ cursor: 'pointer', opacity: 1 }}
                            >
                                {isIconView ? (
                                    <>
                                        <div className={styles.iconVisualRegion}>
                                            <div className={styles.itemVisualWrapper}>
                                                <div className={`${styles.itemIcon} ${styles.folderIcon}`}>
                                                    <FolderClosed size={48} />
                                                </div>
                                            </div>
                                        </div>
                                        <div className={`${styles.iconNameRegion} ${styles.itemName}`}>
                                            {renaming.active && renaming.items.length > 0 && renaming.items[0].path === folder.path ? (
                                                <input
                                                    ref={renameInputRef}
                                                    className={styles.renameInput}
                                                    value={renaming.value}
                                                    autoFocus
                                                    onChange={handleRenameInput}
                                                    onBlur={cancelRename}
                                                    onKeyDown={e => {
                                                        if (e.key === "Enter") submitRename();
                                                        if (e.key === "Escape") cancelRename();
                                                    }}
                                                />
                                            ) : (
                                                <span>{folder.name}</span>
                                            )}
                                            {folder.isFavourited && <span className={styles.favoriteIcon}><Star size={13} fill="currentColor" /></span>}
                                        </div>
                                    </>
                                ) : isTilesView ? (
                                    <>
                                        <div className={styles.thumbWrapper}>
                                            <div className={styles.fallbackIcon}><FolderClosed size={40} /></div>
                                        </div>
                                        <div className={styles.itemContent}>
                                            <div className={styles.itemName}>
                                                {renaming.active && renaming.items.length > 0 && renaming.items[0].path === folder.path ? (
                                                    <input
                                                        ref={renameInputRef}
                                                        className={styles.renameInput}
                                                        value={renaming.value}
                                                        autoFocus
                                                        onChange={handleRenameInput}
                                                        onBlur={cancelRename}
                                                        onKeyDown={e => {
                                                            if (e.key === "Enter") submitRename();
                                                            if (e.key === "Escape") cancelRename();
                                                        }}
                                                    />
                                                ) : (
                                                    <span>{folder.name}</span>
                                                )}
                                                {folder.isFavourited && <span className={styles.favoriteIcon}><Star size={13} fill="currentColor" /></span>}
                                            </div>
                                            <div className={styles.itemDetails}>
                                                {t('File folder')}
                                            </div>
                                        </div>
                                    </>
                                ) : isGridView ? (
                                    <div className={styles.gridFolder}>
                                        <div className={styles.itemIcon}><FolderClosed size={16} /></div>
                                        <div className={styles.itemContent}>
                                            <div className={styles.itemName}>
                                                {renaming.active && renaming.items.length > 0 && renaming.items[0].path === folder.path ? (
                                                    <input
                                                        ref={renameInputRef}
                                                        className={styles.renameInput}
                                                        value={renaming.value}
                                                        autoFocus
                                                        onChange={handleRenameInput}
                                                        onBlur={cancelRename}
                                                        onKeyDown={e => {
                                                            if (e.key === "Enter") submitRename();
                                                            if (e.key === "Escape") cancelRename();
                                                        }}
                                                    />
                                                ) : (
                                                    <span>{folder.name}</span>
                                                )}
                                                {folder.isFavourited && <span className={styles.favoriteIcon}><Star size={13} fill="currentColor" /></span>}
                                            </div>
                                        </div>
                                    </div>
                                ) : isListOrDetailsView ? (
                                    <>
                                        <div className={`${styles.cell} ${styles.nameCell}`} style={{ width: `${columnWidths.name}px` }}>
                                            <span className={styles.itemIcon}><FolderClosed size={16} /></span>
                                            {renaming.active && renaming.items.length > 0 && renaming.items[0].path === folder.path ? (
                                                <input
                                                    ref={renameInputRef}
                                                    className={styles.renameInput}
                                                    value={renaming.value}
                                                    autoFocus
                                                    onChange={handleRenameInput}
                                                    onBlur={cancelRename}
                                                    onKeyDown={e => {
                                                        if (e.key === "Enter") submitRename();
                                                        if (e.key === "Escape") cancelRename();
                                                    }}
                                                />
                                            ) : (
                                                <span className={styles.itemName} style={{
                                                    fontWeight: 'bold',
                                                    color: 'inherit'
                                                }}>
                                                    {folder.name}
                                                </span>
                                            )}
                                            {folder.isFavourited && <span className={styles.favoriteIcon}><Star size={13} fill="currentColor" /></span>}
                                        </div>
                                        {viewMode === 'details' && (
                                            <>
                                                <div className={styles.cell} style={{ width: `${columnWidths.dateModified}px` }}>
                                                    {formatDate(folder.modified || folder.updatedAt || folder.modifiedAt || folder.createdAt)}
                                                </div>
                                                <div className={styles.cell} style={{ width: `${columnWidths.type}px` }}>
                                                    {t('File folder')}
                                                </div>
                                                <div className={styles.cell} style={{ width: `${columnWidths.size}px` }}>
                                                    —
                                                </div>
                                            </>
                                        )}
                                    </>
                                ) : null}

                                {mobile && (
                                    <button
                                        type="button"
                                        className={styles.mobileItemMenuButton}
                                        onClick={(e) => handleMobileItemMenuButton(folder, e)}
                                        aria-label={`Open actions for ${folder.name}`}
                                    >
                                        <MoreVertical size={16} />
                                    </button>
                                )}
                            </div>
                        );
                    })}

                    {(isVirtualizableView ? virtualizedFiles : sortedFiles).map(file => {
                        const isIconView = ['extraLargeIcons', 'largeIcons', 'mediumIcons', 'smallIcons'].includes(viewMode);
                        const isTilesView = viewMode === 'tiles';
                        const isGridView = viewMode === 'grid';
                        const isListOrDetailsView = ['list', 'details'].includes(viewMode);

                        return (
                            <div
                                key={`file-${file.path}`}
                                className={`${styles.item} ${selectedItems.has(file.path) ? styles.selected : ''}`}
                                data-upload-selectable="true"
                                data-upload-path={file.path}
                                onClick={(e) => handleItemClick(file, e)}
                                onDoubleClick={() => {
                                    if (mobile && selectedItems.size > 0) return;
                                    handleFileDoubleClick(file);
                                }}
                                onContextMenu={(e) => {
                                    if (mobile) {
                                        e.preventDefault();
                                        return;
                                    }
                                    handleItemRightClick(file, e);
                                }}
                                onTouchStart={(e) => handleItemTouchStart(file, e)}
                                onTouchMove={handleItemTouchMove}
                                onTouchEnd={handleItemTouchEnd}
                                onTouchCancel={handleItemTouchEnd}
                            >
                                {isIconView ? (
                                    <>
                                        <div className={styles.iconVisualRegion}>
                                            <div className={styles.itemVisualWrapper}>
                                                {isImage(file.name) || (isRawImage(file.name) && !file.privateMode) ? (
                                                    <ThumbnailWithLoader queue={isRawImage(file.name) ? rawThumbnailQueueRef.current : thumbnailQueueRef.current} cacheRef={thumbnailCacheRef} src={getPreviewUrl(file, currentPath)} alt={file.name} currentPath={currentPath} rawStreamUrl={isRawImage(file.name) ? getRawStreamUrl(file, currentPath) : null} rawCacheUrl={isRawImage(file.name) ? getRawThumbnailCacheUrl(file, currentPath, thumbnailSize) : null} />
                                                ) : isVideo(file.name) ? (
                                                    <ThumbnailWithLoader queue={thumbnailQueueRef.current} cacheRef={thumbnailCacheRef} src={getVideoThumbnailUrl(file, currentPath)} alt={file.name} currentPath={currentPath} />
                                                ) : (
                                                    <div className={`${styles.itemIcon} ${styles.fileIcon}`}>{getFileIcon(file.name, 48)}</div>
                                                )}
                                            </div>
                                        </div>
                                        <div className={`${styles.iconNameRegion} ${styles.itemName}`}>
                                            {renaming.active && renaming.items.length > 0 && renaming.items[0].path === file.path ? (
                                                <input
                                                    ref={renameInputRef}
                                                    className={styles.renameInput}
                                                    value={renaming.value}
                                                    autoFocus
                                                    onChange={handleRenameInput}
                                                    onBlur={cancelRename}
                                                    onKeyDown={e => {
                                                        if (e.key === "Enter") submitRename();
                                                        if (e.key === "Escape") cancelRename();
                                                    }}
                                                />
                                            ) : (
                                                <span>{file.name}</span>
                                            )}
                                            {file.isFavourited && <span className={styles.favoriteIcon}><Star size={13} fill="currentColor" /></span>}
                                        </div>
                                    </>
                                ) : isTilesView ? (
                                    <>
                                        <div className={styles.thumbWrapper}>
                                            {isImage(file.name) || (isRawImage(file.name) && !file.privateMode) ? (
                                                <ThumbnailWithLoader queue={isRawImage(file.name) ? rawThumbnailQueueRef.current : thumbnailQueueRef.current} cacheRef={thumbnailCacheRef} src={getPreviewUrl(file, currentPath)} alt={file.name} currentPath={currentPath} rawStreamUrl={isRawImage(file.name) ? getRawStreamUrl(file, currentPath) : null} rawCacheUrl={isRawImage(file.name) ? getRawThumbnailCacheUrl(file, currentPath, thumbnailSize) : null} />
                                            ) : isVideo(file.name) ? (
                                                <ThumbnailWithLoader queue={thumbnailQueueRef.current} cacheRef={thumbnailCacheRef} src={getVideoThumbnailUrl(file, currentPath)} alt={file.name} currentPath={currentPath} />
                                            ) : (
                                                <div className={styles.fallbackIcon}>{getFileIcon(file.name, 40)}</div>
                                            )}
                                        </div>
                                        <div className={styles.itemContent}>
                                            <div className={styles.itemName}>
                                                {renaming.active && renaming.items.length > 0 && renaming.items[0].path === file.path ? (
                                                    <input
                                                        ref={renameInputRef}
                                                        className={styles.renameInput}
                                                        value={renaming.value}
                                                        autoFocus
                                                        onChange={handleRenameInput}
                                                        onBlur={cancelRename}
                                                        onKeyDown={e => {
                                                            if (e.key === "Enter") submitRename();
                                                            if (e.key === "Escape") cancelRename();
                                                        }}
                                                    />
                                                ) : (
                                                    <span>{file.name}</span>
                                                )}
                                                {file.isFavourited && <span className={styles.favoriteIcon}><Star size={13} fill="currentColor" /></span>}
                                            </div>
                                            <div className={styles.itemDetails}>
                                                {t(getFileType(file.name))}<br />
                                                {formatFileSize(file.size)}
                                            </div>
                                        </div>
                                    </>
                                ) : isGridView ? (
                                    <div className={styles.gridFile}>
                                        <div className={styles.gridFileHeader}>
                                            <div className={styles.gridFileName}>
                                                {renaming.active && renaming.items.length > 0 && renaming.items[0].path === file.path ? (
                                                    <input
                                                        ref={renameInputRef}
                                                        className={styles.renameInput}
                                                        value={renaming.value}
                                                        autoFocus
                                                        onChange={handleRenameInput}
                                                        onBlur={cancelRename}
                                                        onKeyDown={e => {
                                                            if (e.key === "Enter") submitRename();
                                                            if (e.key === "Escape") cancelRename();
                                                        }}
                                                    />
                                                ) : (
                                                    <span>{file.name}</span>
                                                )}
                                                {file.isFavourited && <span className={styles.favoriteIcon}><Star size={13} fill="currentColor" /></span>}
                                            </div>
                                            <div className={styles.gridFileSize}>
                                                {formatFileSize(file.size)}
                                            </div>
                                        </div>
                                        <div className={styles.gridFileContent}>
                                            {(isImage(file.name) || (isRawImage(file.name) && !file.privateMode) || isVideo(file.name)) ? (
                                                <div className={styles.itemPreview}>
                                                    {isImage(file.name) || (isRawImage(file.name) && !file.privateMode) ? (
                                                        <ThumbnailWithLoader queue={isRawImage(file.name) ? rawThumbnailQueueRef.current : thumbnailQueueRef.current} cacheRef={thumbnailCacheRef} src={getPreviewUrl(file, currentPath)} alt={file.name} currentPath={currentPath} rawStreamUrl={isRawImage(file.name) ? getRawStreamUrl(file, currentPath) : null} rawCacheUrl={isRawImage(file.name) ? getRawThumbnailCacheUrl(file, currentPath, thumbnailSize) : null} />
                                                    ) : (
                                                        <ThumbnailWithLoader queue={thumbnailQueueRef.current} cacheRef={thumbnailCacheRef} src={getVideoThumbnailUrl(file, currentPath)} alt={file.name} currentPath={currentPath} />
                                                    )}
                                                </div>
                                            ) : (
                                                <div className={styles.itemIcon}>
                                                    {getFileIcon(file.name, 64)}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ) : isListOrDetailsView ? (
                                    <>
                                        <div className={`${styles.cell} ${styles.nameCell}`} style={{ width: `${columnWidths.name}px` }}>
                                            <span className={styles.itemIcon}>
                                                {getFileIcon(file.name, 16)}
                                            </span>
                                            {renaming.active && renaming.items.length > 0 && renaming.items[0].path === file.path ? (
                                                <input
                                                    ref={renameInputRef}
                                                    className={styles.renameInput}
                                                    value={renaming.value}
                                                    autoFocus
                                                    onChange={handleRenameInput}
                                                    onBlur={cancelRename}
                                                    onKeyDown={e => {
                                                        if (e.key === "Enter") submitRename();
                                                        if (e.key === "Escape") cancelRename();
                                                    }}
                                                />
                                            ) : (
                                                <span className={styles.itemName}>{file.name}</span>
                                            )}
                                            {file.isFavourited && <span className={styles.favoriteIcon}><Star size={13} fill="currentColor" /></span>}
                                        </div>
                                        {viewMode === 'details' && (
                                            <>
                                                <div className={styles.cell} style={{ width: `${columnWidths.dateModified}px` }}>
                                                    {formatDate(file.modified || file.modifiedAt || file.createdAt)}
                                                </div>
                                                <div className={styles.cell} style={{ width: `${columnWidths.type}px` }}>
                                                    {t(getFileType(file.name))}
                                                </div>
                                                <div className={styles.cell} style={{ width: `${columnWidths.size}px` }}>
                                                    {formatFileSize(file.size)}
                                                </div>
                                            </>
                                        )}
                                    </>
                                ) : null}

                                {mobile && (
                                    <button
                                        type="button"
                                        className={styles.mobileItemMenuButton}
                                        onClick={(e) => handleMobileItemMenuButton(file, e)}
                                        aria-label={`Open actions for ${file.name}`}
                                    >
                                        <MoreVertical size={16} />
                                    </button>
                                )}
                            </div>
                        );
                    })}
                    {isVirtualizableView && bottomSpacer > 0 && (
                        <div style={{ height: bottomSpacer, pointerEvents: 'none' }} />
                    )}

                </div>
            )}

            {!sharesOnly && loading && (
                <div className={styles.loadingOverlay}>
                    <div className={styles.spinner}></div>
                </div>
            )}

            <ConfirmModal
                open={confirmState.open}
                title={confirmState.title}
                message={confirmState.message}
                onCancel={() => {
                    if (confirmState.action === 'context-download-mode') {
                        generateQRCode('download', confirmState.context);
                    }
                    closeConfirm();
                }}
                onConfirm={executeConfirmedAction}
                destructive={confirmState.destructive}
                confirmLabel={confirmState.confirmLabel}
                cancelLabel={confirmState.cancelLabel}
            />

            {!sharesOnly && contextMenu.visible && (
                <ContextMenu
                    x={contextMenu.x}
                    y={contextMenu.y}
                    isVisible={contextMenu.visible}
                    selectedItems={contextMenu.items}
                    onAction={handleContextMenuAction}
                    currentPath={currentPath}
                    mobile={mobile}
                    trashEnabled={trashEnabled}
                    privateMode={privateMode}
                    onClose={() => setContextMenu(prev => ({ ...prev, visible: false }))}
                />
            )}

            {!sharesOnly && fileViewer.isOpen && (
                <FileViewer
                    isOpen={fileViewer.isOpen}
                    currentFileIndex={fileViewer.currentIndex}
                    files={fileViewer.files}
                    onClose={() => setFileViewer(prev => ({ ...prev, isOpen: false }))}
                    onNavigate={(newIndex) => setFileViewer(prev => ({ ...prev, currentIndex: newIndex }))}
                    onAction={handleFileViewerAction}
                    onRawThumbnailReady={handleRawThumbnailReady}
                    mobile={mobile}
                />
            )}

            <ShareManager
                shareCreateModal={shareCreateModal}
                setShareCreateModal={setShareCreateModal}
                createShareSubmit={createShareSubmit}
                shareManager={shareManager}
                setShareManager={setShareManager}
                shareManagerModalRef={shareManagerModalRef}
                sharesOnly={sharesOnly}
                shareRowMenuId={shareRowMenuId}
                setShareRowMenuId={setShareRowMenuId}
                shareRowMenuButtonRefs={shareRowMenuButtonRefs}
                openShareDetails={openShareDetails}
                copyShareLink={copyShareLink}
                deleteShare={deleteShare}
                saveShareSettings={saveShareSettings}
                jumpToItemLocation={jumpToItemLocation}
                removeItemFromShare={removeItemFromShare}
                clearShareLogs={clearShareLogs}
                reloadLogs={reloadLogs}
            />

            {qrModal.visible && (
                <div className={styles.qrModalOverlay} role="dialog" aria-modal="true">
                    <div className={styles.qrModal}>
                        <div className={styles.qrModalHeader}>
                            <h3>
                                {qrModal.type === 'download' ? 'Download Files via QR Code' : 'Upload Files via QR Code'}
                            </h3>
                            <button
                                className={styles.qrModalClose}
                                onClick={() => setQrModal({ visible: false, type: '', qrCode: '', items: [], loading: false })}
                            >
                                ×
                            </button>
                        </div>
                        <div className={styles.qrModalContent}>
                            {qrModal.loading ? (
                                <div className={styles.qrModalLoading}>
                                    <SoftLoading />
                                    <p>Generating QR code...</p>
                                </div>
                            ) : qrModal.qrCode ? (
                                <>
                                    <div className={styles.qrCodeContainer}>
                                        <img src={qrModal.qrCode} alt="QR Code" className={styles.qrCodeImage} />
                                    </div>
                                    <div className={styles.qrInstructions}>
                                        <p>
                                            {qrModal.type === 'download'
                                                ? 'Scan this QR code with your mobile device to download the selected files.'
                                                : 'Scan this QR code with your mobile device to upload files to this folder.'
                                            }
                                        </p>
                                        <p><strong>This QR code expires in 1 hour.</strong></p>
                                        <p>No login required on mobile device.</p>
                                        {qrModal.type === 'download' && qrModal.items.length > 0 && (
                                            <div className={styles.qrFileList}>
                                                <p><strong>Files to download:</strong></p>
                                                <ul>
                                                    {qrModal.items.map((item, index) => (
                                                        <li key={index}>{item.name}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <p className={styles.qrError}>Failed to generate QR code. Please try again.</p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
});

export default FileList;
