// components/app/FileViewer.js
"use client";

import style from './FileViewer.module.css';
import mainStyle from '@/public/styles/main.module.css';
import { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import NextImage from 'next/image';
import SoftLoading from '@/components/SoftLoading';
import { CodeEditor } from './CodeEditor';
import { downloadFile, downloadPrivateFile } from '@/utils/downloadUtils';
import { api } from '@/utils/api';
import { withBasePath } from '@/lib/basePath';
import { useIsMobile } from '@/utils/useIsMobile';
import { rawImageDataToJpegBlob } from '@/utils/rawPreview';
import { getMimeType, RAW_IMAGE_EXTENSIONS } from '@/lib/mimeTypes';
import { getCurrentLocale } from "@/lib/locale";
import { useLanguage } from "@/context/LanguageProvider";
import Prism from 'prismjs';
import { marked } from 'marked';
import 'prismjs/themes/prism-tomorrow.css';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-tsx';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-scss';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-markdown';
import 'prismjs/components/prism-yaml';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-go';
import 'prismjs/components/prism-rust';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';
import 'prismjs/components/prism-csharp';
import 'prismjs/components/prism-ruby';
import 'prismjs/components/prism-swift';
import 'prismjs/components/prism-kotlin';
import 'prismjs/components/prism-scala';
import 'prismjs/components/prism-lua';
import 'prismjs/components/prism-perl';
import 'prismjs/components/prism-powershell';
import {
    FastForward,
    Pause,
    Play,
    Redo2,
    Undo2,
    X,
    ChevronLeft,
    ChevronRight,
    Info,
    Download,
    Trash2,
    Edit,
    MoreVertical,
    ZoomIn,
    ZoomOut,
    Volume2,
    VolumeX,
    Maximize,
    ArrowLeft,
    ArrowRight,
    Star,
    Eye,
    FileText
} from 'lucide-react';

const FILE_TYPE_TRANSLATION_KEYS = {
    unknown: 'File',
    image: 'Image',
    video: 'Video',
    audio: 'Audio',
    raw: 'Raw Image',
    text: 'Text Document',
    code: 'Code',
    pdf: 'PDF Document'
};

export function FileViewer({
    isOpen,
    currentFileIndex,
    files,
    onClose,
    onNavigate,
    onAction,
    onRawThumbnailReady,
    mobile = false
}) {
    const isMobile = useIsMobile();
    const { t } = useLanguage();
    const isMobileView = mobile === true || isMobile === true;
    const [isLoading, setIsLoading] = useState(true);
    const [showDropdown, setShowDropdown] = useState(false);
    const [fileError, setFileError] = useState(false);
    const [fileContent, setFileContent] = useState('');
    const [imageScale, setImageScale] = useState(1);
    const [imagePosition, setImagePosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const [showCodeEditor, setShowCodeEditor] = useState(false);
    const [showControls, setShowControls] = useState(true);
    const [isVideoPlaying, setIsVideoPlaying] = useState(false);
    const [videoCurrentTime, setVideoCurrentTime] = useState(0);
    const [videoDuration, setVideoDuration] = useState(0);
    const [isDraggingProgress, setIsDraggingProgress] = useState(false);
    const [showFileInfoModal, setShowFileInfoModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [fileInfoMenuSwipePosition, setFileInfoMenuSwipePosition] = useState(0);
    const [fileInfoMenuInitialY, setFileInfoMenuInitialY] = useState(0);
    const [deleteMenuSwipePosition, setDeleteMenuSwipePosition] = useState(0);
    const [deleteMenuInitialY, setDeleteMenuInitialY] = useState(0);
    const [isDraggingFileInfoSheet, setIsDraggingFileInfoSheet] = useState(false);
    const [isDraggingDeleteSheet, setIsDraggingDeleteSheet] = useState(false);
    const [isClosingFileInfoSheet, setIsClosingFileInfoSheet] = useState(false);
    const [isClosingDeleteSheet, setIsClosingDeleteSheet] = useState(false);
    const [fileInfoSheetTransitionMs, setFileInfoSheetTransitionMs] = useState(200);
    const [deleteSheetTransitionMs, setDeleteSheetTransitionMs] = useState(200);
    const [isVideoMuted, setIsVideoMuted] = useState(false);
    const [videoVolume, setVideoVolume] = useState(1);
    const volumeBeforeMuteRef = useRef(1);
    const [isVideoFullscreen, setIsVideoFullscreen] = useState(false);
    const [isEmpty, setIsEmpty] = useState(false);
    const [isHtmlPreview, setIsHtmlPreview] = useState(false);
    const [autoFitImage, setAutoFitImage] = useState(false);
    const [isImageSmallLoaded, setIsImageSmallLoaded] = useState(false);
    const [isImageMediumLoaded, setIsImageMediumLoaded] = useState(false);
    const [isImageFullLoaded, setIsImageFullLoaded] = useState(false);
    const [fileMetadata, setFileMetadata] = useState(null);
    const [metadataLoading, setMetadataLoading] = useState(false);
    const [rawPreviewUrl, setRawPreviewUrl] = useState(null);
    const rawPreviewUrlRef = useRef(null);
    const rawFileDataRef = useRef(null);
    const rawFullResolutionLoadingRef = useRef(false);
    const rawFullResolutionFileRef = useRef(null);
    const imagePositionRef = useRef({ x: 0, y: 0 });
    const imageScaleRef = useRef(imageScale);
    const isDraggingRef = useRef(false);
    const dragStartRef = useRef({ x: 0, y: 0 });
    const animationFrameRef = useRef(null);
    const videoRef = useRef(null);
    const progressBarRef = useRef(null);
    const swipeStartXRef = useRef(0);
    const swipeStartYRef = useRef(0);
    const isSwipingFileRef = useRef(false);
    const fileInfoSheetRef = useRef(null);
    const deleteSheetRef = useRef(null);
    const fileInfoTouchLastYRef = useRef(0);
    const deleteTouchLastYRef = useRef(0);
    const fileInfoTouchLastTimeRef = useRef(0);
    const deleteTouchLastTimeRef = useRef(0);
    const fileInfoTouchVelocityRef = useRef(0);
    const deleteTouchVelocityRef = useRef(0);
    const preloadVideoElementsRef = useRef([]);

    const contentRef = useRef(null);
    const containerRef = useRef(null);
    const sidePanelRef = useRef(null);
    const lastFocusedElementRef = useRef(null);
    const dropdownRef = useRef(null);
    const preloadedImageUrlsRef = useRef(new Set());

    const toggleVideoPlay = () => {
        if (videoRef.current) {
            if (isVideoPlaying) {
                videoRef.current.pause();
            } else {
                videoRef.current.play();
            }
            setIsVideoPlaying(!isVideoPlaying);
        }
    };

    const seekVideo = (seconds) => {
        if (videoRef.current) {
            const currentTime = videoRef.current.currentTime;
            const duration = videoRef.current.duration || videoDuration;

            if (!duration || isNaN(duration)) return;

            const newTime = Math.max(0, Math.min(currentTime + seconds, duration));
            videoRef.current.currentTime = newTime;
        }
    };

    const restartVideo = () => {
        if (videoRef.current) {
            videoRef.current.currentTime = 0;
        }
    };

    const goToPreviousVideo = () => {
        if (currentFileIndex > 0) {
            for (let i = currentFileIndex - 1; i >= 0; i--) {
                if (getFileType(files[i].name) === 'video') {
                    onNavigate(i);
                    return;
                }
            }
        }
    };

    const goToNextVideo = () => {
        if (currentFileIndex < files.length - 1) {
            const nextIndex = currentFileIndex + 1;
            for (let i = nextIndex; i < files.length; i++) {
                if (getFileType(files[i].name) === 'video') {
                    onNavigate(i);
                    return;
                }
            }
        }
    };

    const goToPreviousFile = () => {
        if (currentFileIndex > 0) {
            onNavigate(currentFileIndex - 1);
        }
    };

    const goToNextFile = () => {
        if (currentFileIndex < files.length - 1) {
            onNavigate(currentFileIndex + 1);
        }
    };

    const handleVideoTimeUpdate = () => {
        if (videoRef.current) {
            setVideoCurrentTime(videoRef.current.currentTime);
        }
    };

    const handleVideoLoadedMetadata = () => {
        if (videoRef.current) {
            const duration = videoRef.current.duration;
            if (!isNaN(duration) && duration > 0) {
                setVideoDuration(duration);
            }
        }
    };

    const handleProgressBarClick = (e) => {
        e.stopPropagation();
        if (videoRef.current && progressBarRef.current && videoDuration > 0) {
            const rect = progressBarRef.current.getBoundingClientRect();
            const percent = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            const newTime = percent * videoDuration;
            videoRef.current.currentTime = newTime;
            setVideoCurrentTime(newTime);
        }
    };

    const updateProgressFromPointer = (e) => {
        if (videoRef.current && progressBarRef.current && videoDuration > 0) {
            const rect = progressBarRef.current.getBoundingClientRect();
            const percent = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            const newTime = percent * videoDuration;
            videoRef.current.currentTime = newTime;
            setVideoCurrentTime(newTime);
        }
    };

    const handleProgressBarPointerDown = (e) => {
        e.stopPropagation();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        setIsDraggingProgress(true);
        updateProgressFromPointer(e);
    };

    const handleProgressBarPointerMove = (e) => {
        if (!isDraggingProgress) return;
        updateProgressFromPointer(e);
    };

    const handleProgressBarPointerUp = (e) => {
        e.currentTarget.releasePointerCapture?.(e.pointerId);
        setIsDraggingProgress(false);
    };

    const toggleVideoMute = () => {
        if (videoRef.current) {
            if (videoRef.current.muted || videoVolume === 0) {
                const restoreVolume = volumeBeforeMuteRef.current > 0 ? volumeBeforeMuteRef.current : 0.5;
                setVideoVolumeLevel(restoreVolume);
            } else {
                if (videoVolume > 0) volumeBeforeMuteRef.current = videoVolume;
                videoRef.current.muted = true;
                setIsVideoMuted(true);
            }
        }
    };

    const setVideoVolumeLevel = (value) => {
        if (!videoRef.current) return;
        const nextVolume = Math.max(0, Math.min(1, Number(value)));
        videoRef.current.volume = nextVolume;
        videoRef.current.muted = nextVolume === 0;
        setVideoVolume(nextVolume);
        setIsVideoMuted(nextVolume === 0);
        if (nextVolume > 0) volumeBeforeMuteRef.current = nextVolume;
    };

    const toggleVideoFullscreen = () => {
        if (videoRef.current) {
            if (!isVideoFullscreen) {
                videoRef.current.controls = true;
                setIsVideoFullscreen(true);
                setShowControls(false);
                if (videoRef.current.requestFullscreen) {
                    videoRef.current.requestFullscreen();
                } else if (videoRef.current.webkitRequestFullscreen) {
                    videoRef.current.webkitRequestFullscreen();
                } else if (videoRef.current.msRequestFullscreen) {
                    videoRef.current.msRequestFullscreen();
                }
            } else {
                videoRef.current.controls = false;
                setIsVideoFullscreen(false);
                setShowControls(true);
                if (document.exitFullscreen) {
                    document.exitFullscreen();
                } else if (document.webkitExitFullscreen) {
                    document.webkitExitFullscreen();
                } else if (document.msExitFullscreen) {
                    document.msExitFullscreen();
                }
            }
        }
    };

    useEffect(() => {
        const handleFullscreenChange = () => {
            const isFullscreen = !!(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
            if (!isFullscreen && isVideoFullscreen) {
                setIsVideoFullscreen(false);
                setShowControls(true);
                if (videoRef.current) {
                    videoRef.current.controls = false;
                }
            }
        };

        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
        document.addEventListener('msfullscreenchange', handleFullscreenChange);

        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
            document.removeEventListener('msfullscreenchange', handleFullscreenChange);
        };
    }, [isVideoFullscreen]);

    const handleVideoClick = () => {
        setShowControls(!showControls);
    };

    const formatTime = (time) => {
        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    const toggleControls = () => {
        const fileType = getFileType(currentFile?.name);
        if (fileType === 'image' || fileType === 'raw' || fileType === 'video') {
            setShowControls(!showControls);
        }
    };

    const handleFileInfo = async () => {
        lastFocusedElementRef.current = document.activeElement;
        setShowFileInfoModal(true);
        setShowDropdown(false);

        if (currentFile && !fileMetadata) {
            setMetadataLoading(true);
            try {
                const response = await api.get(`/api/files/metadata?path=${encodeURIComponent(currentFile.path)}`);
                if (response.success) {
                    setFileMetadata(response.metadata);
                }
            } catch (error) {
                console.error('Failed to fetch file metadata:', error);
            } finally {
                setMetadataLoading(false);
            }
        }
    };

    const handleDeleteConfirm = () => {
        setShowDeleteModal(true);
        setShowDropdown(false);
    };

    const confirmDelete = () => {
        handleAction('delete');
        setShowDeleteModal(false);
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const locale = getCurrentLocale();
        return date.toLocaleDateString(locale) + ' ' + date.toLocaleTimeString(locale);
    };

    const hasGPSData = (file) => {
        return fileMetadata?.gps && (fileMetadata.gps.latitude || fileMetadata.gps.longitude);
    };

    const formatGPS = (lat, lng) => {
        if (!lat || !lng) return null;
        return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    };

    const currentFile = files[currentFileIndex];
    const getStreamUrl = (file) => {
        if (file.trashId) return withBasePath(`/api/user/trash/preview?id=${encodeURIComponent(file.trashId)}`);
        if (file.privateMode) return withBasePath(`/api/user/private/stream?path=${encodeURIComponent(file.path)}`);
        const params = new URLSearchParams();
        params.set('path', file.path);
        return withBasePath(`/api/files/stream?${params.toString()}`);
    };
    const getDownloadUrl = (file) => {
        if (file.trashId) return withBasePath(`/api/user/trash/preview?id=${encodeURIComponent(file.trashId)}`);
        if (file.privateMode) return withBasePath(`/api/user/private/stream?download=1&path=${encodeURIComponent(file.path)}`);
        const params = new URLSearchParams();
        params.set('path', file.path);
        return withBasePath(`/api/files/download?${params.toString()}`);
    };
    const getThumbnailUrl = (file, size = 'large') => {
        if (file.trashId) return withBasePath(`/api/user/trash/preview?id=${encodeURIComponent(file.trashId)}`);
        const params = new URLSearchParams();
        params.set('path', file.path);
        params.set('size', size);
        return withBasePath(`/api/files/thumbnail?${params.toString()}`);
    };
    const cacheRawThumbnail = useCallback(async (file, thumbnail) => {
        if (file.privateMode || file.trashId) return;
        const params = new URLSearchParams({ path: file.path });
        const response = await fetch(withBasePath(`/api/files/thumbnail?${params.toString()}`), {
            method: 'POST',
            headers: { 'Content-Type': 'image/jpeg' },
            body: thumbnail
        });
        if (!response.ok) throw new Error('Failed to cache RAW photo thumbnail');
        onRawThumbnailReady?.();
    }, [onRawThumbnailReady]);
    const getVideoMimeType = (filename) => {
        const ext = (filename || '').split('.').pop()?.toLowerCase();
        switch (ext) {
            case 'mp4':
            case 'm4v':
                return 'video/mp4';
            case 'webm':
                return 'video/webm';
            case 'ogg':
                return 'video/ogg';
            case 'mov':
                return 'video/quicktime';
            case 'avi':
                return 'video/avi';
            case 'wmv':
                return 'video/x-ms-wmv';
            case 'flv':
                return 'video/x-flv';
            case 'mkv':
                return 'video/x-matroska';
            default:
                return 'video/mp4';
        }
    };

    const releaseMediaResources = useCallback(() => {
        if (videoRef.current) {
            try {
                videoRef.current.pause();
                videoRef.current.removeAttribute('src');
                videoRef.current.load();
            } catch {
            }
        }

        preloadVideoElementsRef.current.forEach((video) => {
            try {
                video.pause?.();
                video.removeAttribute('src');
                video.load?.();
            } catch {
            }
        });
        preloadVideoElementsRef.current = [];
    }, []);

    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e) => {
            if (showCodeEditor) return;
            switch (e.key) {
                case 'Escape':
                    if (showFileInfoModal) {
                        setShowFileInfoModal(false);
                        if (lastFocusedElementRef.current && lastFocusedElementRef.current.focus) {
                            lastFocusedElementRef.current.focus();
                        }
                    } else {
                        onClose();
                    }
                    break;
                case 'ArrowLeft':
                    if (currentFileIndex > 0) {
                        onNavigate(currentFileIndex - 1);
                    }
                    break;
                case 'ArrowRight':
                    if (currentFileIndex < files.length - 1) {
                        onNavigate(currentFileIndex + 1);
                    }
                    break;
                case '<':
                case ',':
                case 'a':
                case 'A':
                    if (currentFileIndex > 0) {
                        onNavigate(currentFileIndex - 1);
                    }
                    break;
                case '>':
                case '.':
                case 'd':
                case 'D':
                    if (currentFileIndex < files.length - 1) {
                        onNavigate(currentFileIndex + 1);
                    }
                    break;
                case '+':
                case '=':
                    if (['image', 'raw'].includes(getFileType(currentFile?.name))) {
                        handleZoomIn();
                    }
                    break;
                case '-':
                case '_':
                    if (['image', 'raw'].includes(getFileType(currentFile?.name))) {
                        handleZoomOut();
                    }
                    break;
                case '0':
                    if (['image', 'raw'].includes(getFileType(currentFile?.name))) {
                        resetZoom();
                    }
                    break;
                case 'f':
                case 'F':
                    if (getFileType(currentFile?.name) === 'video') {
                        toggleVideoFullscreen();
                    }
                    break;
                case ' ':
                    e.preventDefault();
                    if (getFileType(currentFile?.name) === 'video') {
                        toggleVideoPlay();
                    }
                    break;
                case 'm':
                case 'M':
                    if (getFileType(currentFile?.name) === 'video') {
                        toggleVideoMute();
                    }
                    break;
                case 'r':
                case 'R':
                    if (getFileType(currentFile?.name) === 'video') {
                        restartVideo();
                    }
                    break;
                case 'ArrowUp':
                    if (getFileType(currentFile?.name) === 'video' && videoRef.current) {
                        e.preventDefault();
                        setVideoVolumeLevel(videoVolume + 0.1);
                    }
                    break;
                case 'ArrowDown':
                    if (getFileType(currentFile?.name) === 'video' && videoRef.current) {
                        e.preventDefault();
                        setVideoVolumeLevel(videoVolume - 0.1);
                    }
                    break;
                case 'j':
                case 'J':
                    if (getFileType(currentFile?.name) === 'video') {
                        seekVideo(-10);
                    }
                    break;
                case 'l':
                case 'L':
                    if (getFileType(currentFile?.name) === 'video') {
                        seekVideo(10);
                    }
                    break;
            }
        };
        const handleWheel = (e) => {
            if (['image', 'raw'].includes(getFileType(currentFile?.name))) {
                e.preventDefault();
                if (e.deltaY < 0) handleZoomIn();
                else handleZoomOut();
            } else if (getFileType(currentFile?.name) === 'video') {
                e.preventDefault();
                const step = e.deltaY < 0 ? 0.05 : -0.05;
                setVideoVolumeLevel((videoRef.current?.volume ?? videoVolume) + step);
            }
        };

        const containerEl = containerRef.current;
        if (containerEl) containerEl.addEventListener('wheel', handleWheel, { passive: false });

        document.addEventListener('keydown', handleKeyDown);
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            if (containerEl) containerEl.removeEventListener('wheel', handleWheel);
            document.body.style.overflow = 'unset';
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
                animationFrameRef.current = null;
            }
        };
    }, [isOpen, currentFileIndex, files.length, onClose, onNavigate, showFileInfoModal, showCodeEditor]);

    useEffect(() => {
        if (!isOpen) {
            preloadedImageUrlsRef.current.clear();
            releaseMediaResources();
            rawFileDataRef.current = null;
            rawFullResolutionFileRef.current = null;
            if (rawPreviewUrlRef.current) {
                URL.revokeObjectURL(rawPreviewUrlRef.current);
                rawPreviewUrlRef.current = null;
                setRawPreviewUrl(null);
            }
        }
    }, [isOpen, releaseMediaResources]);

    useEffect(() => () => {
        rawFileDataRef.current = null;
        if (rawPreviewUrlRef.current) {
            URL.revokeObjectURL(rawPreviewUrlRef.current);
            rawPreviewUrlRef.current = null;
        }
    }, []);

    useEffect(() => {
        if (!sidePanelRef.current) return;
        const el = sidePanelRef.current;
        const updateWidth = () => {
            const w = el.getBoundingClientRect().width;
            if (containerRef.current) {
                containerRef.current.style.setProperty('--fv-side-panel-width', w + 'px');
            }
        };
        updateWidth();
        const ro = new ResizeObserver(updateWidth);
        ro.observe(el);
        return () => ro.disconnect();
    }, [showFileInfoModal]);

    useEffect(() => {
        if (showFileInfoModal && sidePanelRef.current) {
            const heading = sidePanelRef.current.querySelector('h3');
            if (heading) heading.focus?.();
        }
    }, [showFileInfoModal]);

    useEffect(() => {
        if (isOpen) {
            releaseMediaResources();
            setIsLoading(true);
            setFileError(false);
            setIsEmpty(false);
            setFileContent('');
            setAutoFitImage(false);
            setIsImageSmallLoaded(false);
            setIsImageMediumLoaded(false);
            setIsImageFullLoaded(false);
            setFileMetadata(null);
            setMetadataLoading(false);
            resetZoom();

            setIsVideoPlaying(false);
            setVideoCurrentTime(0);
            setVideoDuration(0);
            setIsVideoMuted(false);
            setVideoVolume(1);
            volumeBeforeMuteRef.current = 1;
            setIsVideoFullscreen(false);

            setIsHtmlPreview(false);

            if (currentFile) {
                loadFileContent(currentFile);

                if (getFileType(currentFile.name) === 'image') {
                    preloadFile(currentFile, {
                        includeFull: true,
                        includeThumbnailSizes: ['small', 'medium'],
                        fullPriority: 'high'
                    });
                }

                const previousImages = [];
                for (let i = currentFileIndex - 1; i >= 0 && previousImages.length < 2; i--) {
                    const candidate = files[i];
                    if (candidate && ['image', 'raw'].includes(getFileType(candidate.name))) {
                        previousImages.push(candidate);
                    }
                }

                const nextImages = [];
                for (let i = currentFileIndex + 1; i < files.length && nextImages.length < 2; i++) {
                    const candidate = files[i];
                    if (candidate && ['image', 'raw'].includes(getFileType(candidate.name))) {
                        nextImages.push(candidate);
                    }
                }

                [...previousImages, ...nextImages].forEach((file) => {
                    preloadFile(file, {
                        includeFull: false,
                        includeThumbnailSizes: ['small'],
                        fullPriority: 'low'
                    });
                });
            }
        }
    }, [currentFileIndex, isOpen, releaseMediaResources]);

    const preloadImageUrl = (url, fetchPriority = 'auto') => {
        if (!url || preloadedImageUrlsRef.current.has(url)) return;

        if (preloadedImageUrlsRef.current.size >= 240) {
            const oldestUrl = preloadedImageUrlsRef.current.values().next().value;
            if (oldestUrl) {
                preloadedImageUrlsRef.current.delete(oldestUrl);
            }
        }

        preloadedImageUrlsRef.current.add(url);
        const img = new window.Image();
        img.decoding = 'async';
        img.loading = 'eager';
        img.fetchPriority = fetchPriority;
        img.src = url;
        if (typeof img.decode === 'function') {
            img.decode().catch(() => { });
        }
    };

    const preloadFile = (file, options = {}) => {
        if (!file) return;

        const fileType = getFileType(file.name);
        const {
            includeFull = true,
            includeThumbnailSizes = [],
            fullPriority = 'low'
        } = options;

        if (fileType === 'image') {
            includeThumbnailSizes.forEach((size) => preloadImageUrl(getThumbnailUrl(file, size), 'high'));
            if (includeFull) {
                preloadImageUrl(getStreamUrl(file), fullPriority);
            }
        } else if (fileType === 'video') {
            const video = document.createElement('video');
            video.preload = 'metadata';
            video.src = getDownloadUrl(file);
            preloadVideoElementsRef.current.push(video);
        }
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) setShowDropdown(false);
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);
    useEffect(() => {
        imagePositionRef.current = imagePosition;
    }, [imagePosition]);
    useEffect(() => {
        imageScaleRef.current = imageScale;
    }, [imageScale]);
    useEffect(() => {
        if (contentRef.current) {
            updateImageTransform(imageScale, imagePositionRef.current);
        }
    }, [imageScale]);

    const handleFileInfoMenuTouchStart = (e) => {
        const touch = e.touches[0];
        setFileInfoMenuInitialY(touch.clientY);
        setIsDraggingFileInfoSheet(true);
        setIsClosingFileInfoSheet(false);
        fileInfoTouchLastYRef.current = touch.clientY;
        fileInfoTouchLastTimeRef.current = performance.now();
        fileInfoTouchVelocityRef.current = 0;
    };

    const handleFileInfoMenuTouchMove = (e) => {
        const touch = e.touches[0];
        const deltaY = touch.clientY - fileInfoMenuInitialY;
        const now = performance.now();
        const dt = Math.max(1, now - fileInfoTouchLastTimeRef.current);
        const dy = touch.clientY - fileInfoTouchLastYRef.current;
        fileInfoTouchVelocityRef.current = dy / dt;
        fileInfoTouchLastYRef.current = touch.clientY;
        fileInfoTouchLastTimeRef.current = now;
        if (deltaY > 0) {
            setFileInfoMenuSwipePosition(deltaY);
        }
    };

    const handleFileInfoMenuTouchEnd = () => {
        const velocity = Math.max(0, fileInfoTouchVelocityRef.current || 0);
        const shouldClose = fileInfoMenuSwipePosition > 100 || velocity > 0.9;
        const duration = Math.max(110, Math.min(280, Math.round(260 - velocity * 140)));
        setFileInfoSheetTransitionMs(duration);

        if (shouldClose) {
            const sheetHeight = fileInfoSheetRef.current?.offsetHeight || window.innerHeight;
            setIsClosingFileInfoSheet(true);
            setFileInfoMenuSwipePosition(sheetHeight);
            setTimeout(() => {
                setShowFileInfoModal(false);
                setIsClosingFileInfoSheet(false);
                setFileInfoMenuSwipePosition(0);
                setFileInfoMenuInitialY(0);
            }, duration);
        } else {
            setFileInfoMenuSwipePosition(0);
            setFileInfoMenuInitialY(0);
        }
        setIsDraggingFileInfoSheet(false);
    };

    const handleDeleteMenuTouchStart = (e) => {
        const touch = e.touches[0];
        setDeleteMenuInitialY(touch.clientY);
        setIsDraggingDeleteSheet(true);
        setIsClosingDeleteSheet(false);
        deleteTouchLastYRef.current = touch.clientY;
        deleteTouchLastTimeRef.current = performance.now();
        deleteTouchVelocityRef.current = 0;
    };

    const handleDeleteMenuTouchMove = (e) => {
        const touch = e.touches[0];
        const deltaY = touch.clientY - deleteMenuInitialY;
        const now = performance.now();
        const dt = Math.max(1, now - deleteTouchLastTimeRef.current);
        const dy = touch.clientY - deleteTouchLastYRef.current;
        deleteTouchVelocityRef.current = dy / dt;
        deleteTouchLastYRef.current = touch.clientY;
        deleteTouchLastTimeRef.current = now;
        if (deltaY > 0) {
            setDeleteMenuSwipePosition(deltaY);
        }
    };

    const handleDeleteMenuTouchEnd = () => {
        const velocity = Math.max(0, deleteTouchVelocityRef.current || 0);
        const shouldClose = deleteMenuSwipePosition > 100 || velocity > 0.9;
        const duration = Math.max(110, Math.min(280, Math.round(260 - velocity * 140)));
        setDeleteSheetTransitionMs(duration);

        if (shouldClose) {
            const sheetHeight = deleteSheetRef.current?.offsetHeight || window.innerHeight;
            setIsClosingDeleteSheet(true);
            setDeleteMenuSwipePosition(sheetHeight);
            setTimeout(() => {
                setShowDeleteModal(false);
                setIsClosingDeleteSheet(false);
                setDeleteMenuSwipePosition(0);
                setDeleteMenuInitialY(0);
            }, duration);
        } else {
            setDeleteMenuSwipePosition(0);
            setDeleteMenuInitialY(0);
        }
        setIsDraggingDeleteSheet(false);
    };

    const handleFileSwipeStart = (e) => {
        if (!isMobileView || !e.touches?.length || imageScale > 1) return;
        const touch = e.touches[0];
        swipeStartXRef.current = touch.clientX;
        swipeStartYRef.current = touch.clientY;
        isSwipingFileRef.current = false;
    };

    const handleFileSwipeMove = (e) => {
        if (!isMobileView || !swipeStartXRef.current || !e.touches?.length || imageScale > 1) return;
        const touch = e.touches[0];
        const deltaX = touch.clientX - swipeStartXRef.current;
        const deltaY = touch.clientY - swipeStartYRef.current;

        if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 24) {
            isSwipingFileRef.current = true;
            e.preventDefault();
        }
    };

    const handleFileSwipeEnd = (e) => {
        if (isMobileView && swipeStartXRef.current && isSwipingFileRef.current && e.changedTouches?.length) {
            const touch = e.changedTouches[0];
            const deltaX = touch.clientX - swipeStartXRef.current;

            if (deltaX > 70 && currentFileIndex > 0) {
                goToPreviousFile();
            }
            else if (deltaX < -70 && currentFileIndex < files.length - 1) {
                goToNextFile();
            }
        }

        swipeStartXRef.current = 0;
        swipeStartYRef.current = 0;
        isSwipingFileRef.current = false;
    };

    const getFileType = (filename) => {
        if (!filename) return 'unknown';

        const ext = filename.split('.').pop()?.toLowerCase();

        if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp', 'avif'].includes(ext)) {
            return 'image';
        }
        if (['mp4', 'webm', 'ogg', 'avi', 'mov', 'wmv', 'flv', 'mkv', 'm4v', '3gp', '3g2', 'mpg', 'mpeg', 'mts', 'm2ts'].includes(ext)) {
            return 'video';
        }
        if (['mp3', 'wav', 'flac', 'aac', 'acc', 'm4a', 'm4b', 'oga', 'opus', 'wma', 'aif', 'aiff'].includes(ext)) {
            return 'audio';
        }
        if (RAW_IMAGE_EXTENSIONS.includes(ext)) {
            return 'raw';
        }
        if (['txt', 'md', 'json', 'xml', 'csv', 'log'].includes(ext)) {
            return 'text';
        }
        if (['js', 'jsx', 'ts', 'tsx', 'html', 'htm', 'css', 'scss', 'sass', 'py', 'java', 'c', 'cpp', 'h', 'cs', 'php', 'rb', 'go', 'rs', 'swift', 'sql', 'sh', 'bash', 'ps1', 'yml', 'yaml', 'toml', 'ini', 'cfg'].includes(ext)) {
            return 'code';
        }
        if (ext === 'pdf') {
            return 'pdf';
        }
        return 'unknown';
    };

    const loadFileContent = async (file) => {
        if (file.size === 0) {
            setIsEmpty(true);
            setIsLoading(false);
            return;
        }

        const fileType = getFileType(file.name);

        if (['text', 'code'].includes(fileType)) {
            try {
                const response = await api.raw('GET', getDownloadUrl(file));
                if (!response.ok) throw new Error('Failed to load file');

                const text = await response.text();

                if (text.trim() === '') {
                    setFileContent('');
                    setIsEmpty(true);
                } else {
                    setFileContent(text);
                    setIsEmpty(false);
                }

                setIsLoading(false);
            } catch (error) {

                setFileError(true);
                setIsLoading(false);
            }
        } else if (fileType === 'video') {
            setIsLoading(false);
        } else {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (!isOpen || !currentFile) return undefined;

        const fileType = getFileType(currentFile.name);
        if (fileType !== 'raw') return undefined;

        let cancelled = false;
        let decoder;
        setIsLoading(true);
        setFileError(false);
        setRawPreviewUrl(null);
        rawFileDataRef.current = null;
        rawFullResolutionFileRef.current = null;
        rawFullResolutionLoadingRef.current = false;
        if (rawPreviewUrlRef.current) {
            URL.revokeObjectURL(rawPreviewUrlRef.current);
            rawPreviewUrlRef.current = null;
        }

        const renderPreview = async () => {
            try {
                const response = await fetch(getStreamUrl(currentFile));
                if (!response.ok) throw new Error('Failed to load file');
                const fileData = await response.arrayBuffer();
                if (cancelled) return;

                const { default: LibRaw } = await import('libraw-wasm');
                if (cancelled) return;
                rawFileDataRef.current = fileData;
                decoder = new LibRaw();
                await decoder.open(new Uint8Array(fileData.slice(0)), { outputBps: 8, halfSize: true });
                const thumbnail = await decoder.thumbnailData();
                if (thumbnail?.format === 'jpeg' && thumbnail.data?.length) {
                    if (cancelled) return;
                    const preview = new Blob([thumbnail.data], { type: 'image/jpeg' });
                    void cacheRawThumbnail(currentFile, preview).catch((error) => {
                        console.error('Failed to cache RAW photo thumbnail:', error);
                    });
                    const previewUrl = URL.createObjectURL(preview);
                    rawPreviewUrlRef.current = previewUrl;
                    if (!cancelled) {
                        setRawPreviewUrl(previewUrl);
                        setIsLoading(false);
                    }
                } else {
                    const image = await decoder.imageData();
                    if (cancelled) return;
                    const preview = await rawImageDataToJpegBlob(image);
                    if (!preview) throw new Error('Unable to decode RAW photo');
                    void cacheRawThumbnail(currentFile, preview).catch((error) => {
                        console.error('Failed to cache RAW photo thumbnail:', error);
                    });
                    const previewUrl = URL.createObjectURL(preview);
                    rawPreviewUrlRef.current = previewUrl;
                    if (!cancelled) {
                        setRawPreviewUrl(previewUrl);
                        setIsLoading(false);
                    }
                }
                if (!cancelled) setIsLoading(false);
            } catch (error) {
                if (!cancelled) {
                    console.error(`Failed to load ${fileType} preview:`, error);
                    setFileError(true);
                    setIsLoading(false);
                }
            } finally {
                decoder?.dispose();
            }
        };

        renderPreview();
        return () => {
            cancelled = true;
            decoder?.dispose();
        };
    }, [isOpen, currentFileIndex, currentFile, cacheRawThumbnail]);

    useEffect(() => {
        if (!isOpen || getFileType(currentFile?.name) !== 'raw' || imageScale <= 1) return undefined;
        const fileKey = currentFile.path;
        const fileData = rawFileDataRef.current;
        if (!fileData || rawFullResolutionFileRef.current === fileKey || rawFullResolutionLoadingRef.current) return undefined;

        let cancelled = false;
        let decoder;
        rawFullResolutionLoadingRef.current = true;

        const loadFullResolution = async () => {
            try {
                const { default: LibRaw } = await import('libraw-wasm');
                if (cancelled) return;
                decoder = new LibRaw();
                await decoder.open(new Uint8Array(fileData.slice(0)), { outputBps: 8 });
                const image = await decoder.imageData();
                const preview = await rawImageDataToJpegBlob(image);
                if (!preview) throw new Error('Unable to decode full-resolution RAW photo');
                if (cancelled) return;
                const previewUrl = URL.createObjectURL(preview);
                const previousUrl = rawPreviewUrlRef.current;
                rawPreviewUrlRef.current = previewUrl;
                setRawPreviewUrl(previewUrl);
                if (previousUrl) URL.revokeObjectURL(previousUrl);
                rawFullResolutionFileRef.current = fileKey;
            } catch (error) {
                if (!cancelled) {
                    if (!rawPreviewUrlRef.current) setFileError(true);
                    console.error('Failed to decode full-resolution RAW photo:', error);
                }
            } finally {
                decoder?.dispose();
                rawFullResolutionLoadingRef.current = false;
            }
        };

        loadFullResolution();
        return () => {
            cancelled = true;
            decoder?.dispose();
            rawFullResolutionLoadingRef.current = false;
        };
    }, [isOpen, currentFileIndex, imageScale > 1]);

    const getPrismLanguage = (filename) => {
        if (!filename) return 'text';

        const ext = filename.split('.').pop()?.toLowerCase();
        const languageMap = {
            'js': 'javascript',
            'jsx': 'jsx',
            'ts': 'typescript',
            'tsx': 'tsx',
            'html': 'markup',
            'htm': 'markup',
            'css': 'css',
            'scss': 'scss',
            'sass': 'scss',
            'py': 'python',
            'java': 'java',
            'c': 'c',
            'cpp': 'cpp',
            'cc': 'cpp',
            'cxx': 'cpp',
            'h': 'c',
            'hpp': 'cpp',
            'cs': 'csharp',
            'php': 'text',
            'rb': 'ruby',
            'go': 'go',
            'rs': 'rust',
            'swift': 'swift',
            'kt': 'kotlin',
            'scala': 'scala',
            'sql': 'sql',
            'sh': 'bash',
            'bash': 'bash',
            'ps1': 'powershell',
            'yml': 'yaml',
            'yaml': 'yaml',
            'json': 'json',
            'xml': 'markup',
            'md': 'markdown',
            'markdown': 'markdown',
            'toml': 'ini',
            'ini': 'ini',
            'cfg': 'ini',
            'txt': 'text',
            'log': 'text',
            'lua': 'lua',
            'perl': 'perl',
            'pl': 'perl'
        };

        const language = languageMap[ext] || 'text';
        if (language !== 'text' && !Prism.languages[language]) {

            return 'text';
        }

        return language;
    };

    const handleFileLoad = () => {
        setIsLoading(false);
        setFileError(false);
    };

    const handleFileError = (e) => {

        setIsLoading(false);
        setFileError(true);
        setIsVideoPlaying(false);
        setVideoCurrentTime(0);
        setVideoDuration(0);
    };

    const handleVideoError = (e) => {

        setIsLoading(false);
        setFileError(true);
        setIsVideoPlaying(false);
        setVideoCurrentTime(0);
        setVideoDuration(0);
    };

    const updateImageTransform = useCallback((scale, position) => {
        if (contentRef.current) {
            contentRef.current.style.transform = `scale(${scale}) translate3d(${position.x / scale}px, ${position.y / scale}px, 0px)`;
        }
    }, []);

    const handleZoomIn = useCallback(() => {
        setImageScale(prev => {
            const newScale = Math.min(prev * 1.05, 10);
            updateImageTransform(newScale, imagePositionRef.current);
            return newScale;
        });
    }, [updateImageTransform]);

    const handleZoomOut = useCallback(() => {
        setImageScale(prev => {
            const newScale = Math.max(prev / 1.05, 0.1);
            updateImageTransform(newScale, imagePositionRef.current);
            return newScale;
        });
    }, [updateImageTransform]);

    const resetZoom = useCallback(() => {
        setImageScale(1);
        setImagePosition({ x: 0, y: 0 });
        imagePositionRef.current = { x: 0, y: 0 };
        if (contentRef.current) {
            contentRef.current.style.transform = `scale(1) translate3d(0px, 0px, 0px)`;
        }
    }, []);

    const handleMouseDown = useCallback((e) => {
        if (imageScale > 1 && ['image', 'raw'].includes(getFileType(currentFile?.name))) {
            setIsDragging(true);
            isDraggingRef.current = true;
            const newDragStart = {
                x: e.clientX - imagePositionRef.current.x,
                y: e.clientY - imagePositionRef.current.y
            };
            setDragStart(newDragStart);
            dragStartRef.current = newDragStart;
            e.preventDefault();
            if (contentRef.current) {
                contentRef.current.style.cursor = 'grabbing';
            }
        }
    }, [imageScale, currentFile]);

    const handleMouseMove = useCallback((e) => {
        if (isDraggingRef.current && imageScale > 1) {
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
            animationFrameRef.current = requestAnimationFrame(() => {
                const newPosition = {
                    x: e.clientX - dragStartRef.current.x,
                    y: e.clientY - dragStartRef.current.y
                };

                imagePositionRef.current = newPosition;
                setImagePosition(newPosition);
                updateImageTransform(imageScale, newPosition);
            });
        }
    }, [imageScale, updateImageTransform]);

    const handleMouseUp = useCallback(() => {
        setIsDragging(false);
        isDraggingRef.current = false;
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
        }
        if (contentRef.current) {
            contentRef.current.style.cursor = imageScale > 1 ? 'grab' : 'default';
        }
    }, [imageScale]);

    const handleDownload = () => {
        if (currentFile) {
            (currentFile.privateMode ? downloadPrivateFile : downloadFile)(currentFile.path, currentFile.name);
        }
    };

    const handlePrint = () => {
        if (!currentFile || getFileType(currentFile.name) !== 'image') return;
        const printWindow = window.open('', '_blank');
        if (!printWindow) return;
        const imageUrl = getDownloadUrl(currentFile);
        const safeTitle = String(currentFile.name || 'Print').replace(/[<>]/g, '');
        printWindow.document.write(`
            <!doctype html>
            <html>
                <head>
                    <meta charset="utf-8" />
                    <title>Print ${safeTitle}</title>
                </head>
                <body style="margin: 0; text-align: center;">
                    <img src="${imageUrl}" style="max-width: 100%; height: auto;" onload="window.print(); window.close();" />
                </body>
            </html>
        `);
        printWindow.document.close();
    };

    const handleAction = (action) => {
        onAction(action, currentFile);
        setShowDropdown(false);
    };

    const isEditableFile = (filename) => {
        if (!filename) return false;
        const ext = filename.split('.').pop()?.toLowerCase();
        const editableExtensions = [
            'js', 'jsx', 'ts', 'tsx', 'html', 'htm', 'css', 'scss', 'sass',
            'py', 'java', 'c', 'cpp', 'h', 'cs', 'php', 'rb', 'go', 'rs',
            'swift', 'sql', 'sh', 'bash', 'ps1', 'yml', 'yaml', 'json', 'xml',
            'md', 'markdown', 'txt', 'toml', 'ini', 'cfg'
        ];
        return editableExtensions.includes(ext);
    };

    const isHtmlFile = (filename) => {
        if (!filename) return false;
        const ext = filename.split('.').pop()?.toLowerCase();
        return ext === 'html' || ext === 'htm';
    };

    const isMarkdownFile = (filename) => {
        if (!filename) return false;
        const ext = filename.split('.').pop()?.toLowerCase();
        return ext === 'md' || ext === 'markdown';
    };

    const getMarkdownPreviewDocument = (markdown) => {
        let renderedMarkdown = '';
        try {
            renderedMarkdown = marked.parse(markdown || '', {
                gfm: true,
                breaks: false
            });
        } catch {
            renderedMarkdown = '<p>Unable to render Markdown preview.</p>';
        }

        const decodeHtmlEntities = (value) => {
            return value
                .replace(/&amp;/g, '&')
                .replace(/&lt;/g, '<')
                .replace(/&gt;/g, '>')
                .replace(/&quot;/g, '"')
                .replace(/&#39;/g, "'");
        };

        renderedMarkdown = renderedMarkdown.replace(
            /<pre><code(?: class="language-([^"]+)")?>([\s\S]*?)<\/code><\/pre>/g,
            (match, languageName, code) => {
                const decodedCode = decodeHtmlEntities(code);
                let highlightedCode = decodedCode
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#39;');

                if (languageName) {
                    const normalizedLanguage = String(languageName).toLowerCase();
                    const languageAliases = {
                        js: 'javascript',
                        jsx: 'jsx',
                        ts: 'typescript',
                        tsx: 'tsx',
                        html: 'markup',
                        htm: 'markup',
                        md: 'markdown',
                        py: 'python',
                        sh: 'bash',
                        shell: 'bash',
                        yml: 'yaml',
                        cs: 'csharp',
                        rb: 'ruby'
                    };
                    const prismLanguage = languageAliases[normalizedLanguage] || normalizedLanguage;

                    if (Prism.languages[prismLanguage]) {
                        try {
                            highlightedCode = Prism.highlight(
                                decodedCode,
                                Prism.languages[prismLanguage],
                                prismLanguage
                            );
                        } catch { }
                    }
                }

                return `<pre><code class="language-${languageName || 'text'}">${highlightedCode}</code></pre>`;
            }
        );

        renderedMarkdown = renderedMarkdown.replace(
            /<a\s+([^>]*href=["'][^"']+["'][^>]*)>/gi,
            (match, attributes) => `<a ${attributes} target="_blank" rel="noopener noreferrer">`
        );

        return `<!doctype html>
<html>
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>
            :root { color-scheme: light dark; }
            body {
                box-sizing: border-box;
                max-width: 900px;
                margin: 0 auto;
                padding: 32px;
                color: #d8d8d8;
                background: #171717;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
                line-height: 1.6;
                overflow-wrap: anywhere;
            }
            h1, h2, h3, h4, h5, h6 { margin-top: 1.5em; margin-bottom: 0.5em; line-height: 1.25; }
            h1, h2 { padding-bottom: 0.3em; border-bottom: 1px solid #404040; }
            a { color: #66aaff; }
            blockquote { margin: 1em 0; padding: 0.5em 1em; border-left: 4px solid #555; color: #bbbbbb; }
            code { padding: 0.15em 0.35em; border-radius: 4px; background: #2a2a2a; font-family: Consolas, monospace; }
            pre { overflow-x: auto; padding: 16px; border-radius: 8px; background: #232323; }
            pre code { padding: 0; background: transparent; }
            .token.comment, .token.prolog, .token.doctype, .token.cdata { color: #6a9955; }
            .token.punctuation { color: #d4d4d4; }
            .token.property, .token.tag, .token.constant, .token.symbol, .token.deleted { color: #569cd6; }
            .token.boolean, .token.number { color: #b5cea8; }
            .token.selector, .token.attr-name, .token.string, .token.char, .token.builtin, .token.inserted { color: #ce9178; }
            .token.operator, .token.entity, .token.url { color: #d4d4d4; }
            .token.atrule, .token.attr-value, .token.keyword { color: #c586c0; }
            .token.function, .token.class-name { color: #dcdcaa; }
            .token.regex, .token.important, .token.variable { color: #d16969; }
            table { width: 100%; border-collapse: collapse; margin: 1em 0; }
            th, td { border: 1px solid #454545; padding: 8px 12px; }
            th { background: #252525; }
            img { max-width: 100%; height: auto; }
            hr { border: 0; border-top: 1px solid #404040; }
            @media (prefers-color-scheme: light) {
                body { color: #242424; background: #ffffff; }
                h1, h2 { border-bottom-color: #dddddd; }
                blockquote { border-left-color: #cccccc; color: #555555; }
                code { background: #f2f2f2; }
                pre { background: #f5f5f5; }
                th { background: #f5f5f5; }
                th, td { border-color: #dddddd; }
                hr { border-top-color: #dddddd; }
            }
        </style>
    </head>
    <body>${renderedMarkdown}</body>
</html>`;
    };

    const openCodeEditor = () => {
        if (isEditableFile(currentFile?.name)) {
            setShowCodeEditor(true);
        }
    };

    const handleCodeEditorSave = (newContent) => {
        setFileContent(newContent);
        onAction?.('content-updated', { file: currentFile, content: newContent });
    };

    const renderFileContent = () => {
        if (!currentFile) return null;

        const fileType = getFileType(currentFile.name);
        if (fileError) {
            return (
                <div className={style.error}>
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z" fill="currentColor" />
                    </svg>
                    <p>Failed to load file</p>
                </div>
            );
        }

        if (isEmpty) {
            return (
                <div className={style.error}>
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                        <path d="M13 3L3 13v8h8l10-10L13 3zm2.83 6.83l-1.41 1.41L12 9.83l-2.42 2.42-1.41-1.41L10.59 8.42 8.17 6l1.41-1.41L12 7.01l2.42-2.42L15.83 6l-2.42 2.42L15.83 8.42z" fill="currentColor" />
                    </svg>
                    <p>This file is empty</p>
                </div>
            );
        }

        switch (fileType) {
            case 'image':
                return (
                    <div
                        className={style.contentContainer}
                        onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                        onMouseLeave={handleMouseUp}
                    >
                        <div
                            ref={contentRef}
                            className={style.imageStage}
                            style={{
                                willChange: imageScale > 1 ? 'transform' : 'auto',
                                cursor: imageScale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default'
                            }}
                        >
                            <NextImage
                                src={getThumbnailUrl(currentFile, 'small')}
                                alt={currentFile.name}
                                fill
                                unoptimized
                                sizes="92vw"
                                className={`${style.image} ${style.imagePreview} ${autoFitImage ? style.autoFitImage : ''} ${(isImageMediumLoaded || isImageFullLoaded) ? style.imageHidden : style.imageVisible}`}
                                onLoad={() => setIsImageSmallLoaded(true)}
                                onError={() => setIsImageSmallLoaded(false)}
                                draggable={false}
                                priority
                            />
                            <NextImage
                                src={getThumbnailUrl(currentFile, 'medium')}
                                alt={currentFile.name}
                                fill
                                unoptimized
                                sizes="92vw"
                                className={`${style.image} ${style.imageMedium} ${autoFitImage ? style.autoFitImage : ''} ${(isImageMediumLoaded && !isImageFullLoaded) ? style.imageVisible : style.imageHidden}`}
                                onLoad={() => setIsImageMediumLoaded(true)}
                                onError={() => setIsImageMediumLoaded(false)}
                                draggable={false}
                            />
                            <NextImage
                                src={getStreamUrl(currentFile)}
                                alt={currentFile.name}
                                fill
                                unoptimized
                                sizes="92vw"
                                className={`${style.image} ${style.imageFull} ${autoFitImage ? style.autoFitImage : ''} ${isImageFullLoaded ? style.imageVisible : style.imageHidden}`}
                                onLoad={(e) => {
                                    const img = e.currentTarget;
                                    const vw = window.innerWidth;
                                    const vh = window.innerHeight;
                                    const tooWide = img.naturalWidth > vw * 0.95;
                                    const tooTall = img.naturalHeight > vh * 0.95;
                                    setAutoFitImage(tooWide || tooTall);
                                    setIsImageFullLoaded(true);
                                    handleFileLoad();
                                }}
                                onError={handleFileError}
                                draggable={false}
                            />
                            {!isImageSmallLoaded && !isImageMediumLoaded && !isImageFullLoaded && (
                                <div className={style.imagePreviewBackdrop} />
                            )}
                        </div>
                    </div>
                );

            case 'video':
                return (
                    <>
                        <div className={style.contentContainer}>
                            <video
                                ref={videoRef}
                                src={getStreamUrl(currentFile)}
                                className={style.video}
                                preload="metadata"
                                onError={handleVideoError}
                                onTimeUpdate={handleVideoTimeUpdate}
                                onLoadedMetadata={handleVideoLoadedMetadata}
                                onPlay={() => setIsVideoPlaying(true)}
                                onPause={() => setIsVideoPlaying(false)}
                                onLoadStart={() => {

                                }}
                                onClick={handleVideoClick}
                            >
                                <source src={getStreamUrl(currentFile)} type={getVideoMimeType(currentFile?.name)} />
                                <source src={getStreamUrl(currentFile)} type="video/x-msvideo" />
                                Your browser does not support the video tag.
                            </video>
                        </div>

                        {getFileType(currentFile.name) === 'video' && showControls && (
                            <div
                                className={style.customVideoControls}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <div className={style.videoProgressContainer}>
                                    <div className={style.videoTimeDisplay}>
                                        {formatTime(videoCurrentTime)}
                                    </div>
                                    <div
                                        ref={progressBarRef}
                                        className={style.videoProgressBar}
                                        onPointerDown={handleProgressBarPointerDown}
                                        onPointerMove={handleProgressBarPointerMove}
                                        onPointerUp={handleProgressBarPointerUp}
                                        onPointerCancel={handleProgressBarPointerUp}
                                    >
                                        <div
                                            className={style.videoProgressFill}
                                            style={{ width: `${videoDuration > 0 ? (videoCurrentTime / videoDuration) * 100 : 0}%` }}
                                        />
                                    </div>
                                    <div className={style.videoTimeAndControls}>
                                        <div className={style.videoTimeDisplay}>
                                            {formatTime(videoDuration)}
                                        </div>
                                    </div>
                                </div>

                                <div className={style.videoControlButtons}>
                                    <div className={style.videoVolumeControls}>
                                        <button
                                            className={`${style.videoControlButton} ${style.videoSideButton}`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                toggleVideoMute();
                                            }}
                                            title={isVideoMuted ? "Unmute" : "Mute"}
                                        >
                                            {isVideoMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                                        </button>
                                        <input
                                            className={style.videoVolumeSlider}
                                            type="range"
                                            min="0"
                                            max="100"
                                            step="1"
                                            value={Math.round(videoVolume * 100)}
                                            aria-label="Volume"
                                            onPointerDown={(e) => e.stopPropagation()}
                                            onClick={(e) => e.stopPropagation()}
                                            onChange={(e) => setVideoVolumeLevel(Number(e.target.value) / 100)}
                                            style={{ '--video-volume': `${Math.round(videoVolume * 100)}%` }}
                                        />
                                        <span className={style.videoVolumeValue}>{Math.round(videoVolume * 100)}%</span>
                                    </div>

                                    <div className={style.videoControlCenter}>
                                        <button
                                            className={style.videoControlButton}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                seekVideo(-10);
                                            }}
                                            title="-10 seconds"
                                        >
                                            <Undo2 size={17} />
                                        </button>

                                        <button
                                            className={style.videoControlButton}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                goToPreviousVideo();
                                            }}
                                            title="Previous video"
                                        >
                                            <ChevronLeft size={19} />
                                        </button>

                                        <button
                                            className={`${style.videoControlButton} ${style.videoPlayButton}`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                toggleVideoPlay();
                                            }}
                                            title={isVideoPlaying ? "Pause" : "Play"}
                                        >
                                            {isVideoPlaying ? <Pause fill="currentColor" size={18} /> : <Play fill="currentColor" size={18} />}
                                        </button>

                                        <button
                                            className={style.videoControlButton}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                goToNextVideo();
                                            }}
                                            title="Next video"
                                        >
                                            <ChevronRight size={19} />
                                        </button>

                                        <button
                                            className={style.videoControlButton}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                seekVideo(10);
                                            }}
                                            title="+10 seconds"
                                        >
                                            <Redo2 size={17} />
                                        </button>
                                    </div>

                                    <div className={style.videoRightControls}>
                                        <button
                                            className={`${style.videoControlButton} ${style.videoSideButton}`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                toggleVideoFullscreen();
                                            }}
                                            title={isVideoFullscreen ? "Exit fullscreen" : "Fullscreen"}
                                        >
                                            <Maximize size={17} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                );

            case 'audio':
                return (
                    <div className={style.contentContainer}>
                        <audio
                            controls
                            preload="metadata"
                            className={style.audio}
                            onError={handleFileError}
                            onLoadedMetadata={handleFileLoad}
                        >
                            <source src={getStreamUrl(currentFile)} type={getMimeType(currentFile?.name)} />
                            Your browser does not support the audio element.
                        </audio>
                    </div>
                );

            case 'text':
            case 'code':
                if (isHtmlFile(currentFile?.name) && isHtmlPreview) {
                    return (
                        <div className={style.contentContainer}>
                            <div className={style.htmlPreviewContainer}>
                                <iframe
                                    srcDoc={fileContent}
                                    className={style.htmlPreview}
                                    sandbox="allow-same-origin allow-scripts allow-forms"
                                    title="HTML Preview"
                                />
                            </div>
                        </div>
                    );
                }

                if (isMarkdownFile(currentFile?.name) && isHtmlPreview) {
                    return (
                        <div className={style.contentContainer}>
                            <div className={style.htmlPreviewContainer}>
                                <iframe
                                    srcDoc={getMarkdownPreviewDocument(fileContent)}
                                    className={style.htmlPreview}
                                    sandbox="allow-same-origin allow-popups"
                                    title="Markdown Preview"
                                />
                            </div>
                        </div>
                    );
                }

                const language = getPrismLanguage(currentFile.name);
                let highlightedCode = fileContent;
                try {
                    if (language !== 'text' && Prism.languages[language]) {
                        const grammar = Prism.languages[language];
                        if (grammar && typeof grammar === 'object') {
                            highlightedCode = Prism.highlight(
                                fileContent,
                                grammar,
                                language
                            );
                        } else {
                            throw new Error(`Invalid grammar for language: ${language}`);
                        }
                    } else {
                        highlightedCode = fileContent
                            .replace(/&/g, '&amp;')
                            .replace(/</g, '&lt;')
                            .replace(/>/g, '&gt;')
                            .replace(/"/g, '&quot;')
                            .replace(/'/g, '&#39;');
                    }
                } catch (error) {

                    highlightedCode = fileContent
                        .replace(/&/g, '&amp;')
                        .replace(/</g, '&lt;')
                        .replace(/>/g, '&gt;')
                        .replace(/"/g, '&quot;')
                        .replace(/'/g, '&#39;');
                }

                return (
                    <div className={style.contentContainer}>
                        <div className={style.textContainer}>
                            <pre className={`${style.textContent} language-${language}`}>
                                <code
                                    className={`language-${language}`}
                                    style={{
                                        fontFamily: '"Cascadia Code", "Fira Code", "JetBrains Mono", Monaco, Consolas, "Courier New", monospace',
                                        fontSize: '14px',
                                        lineHeight: '1.5',
                                        tabSize: 4
                                    }}
                                    dangerouslySetInnerHTML={{
                                        __html: highlightedCode
                                    }}
                                />
                            </pre>
                        </div>
                    </div>
                );

            case 'pdf':
                return (
                    <div className={style.contentContainer}>
                        <iframe
                            ref={contentRef}
                            src={getStreamUrl(currentFile)}
                            className={style.iframe}
                            onLoad={handleFileLoad}
                            onError={handleFileError}
                        />
                    </div>
                );

            case 'raw':
                return (
                    <div
                        className={style.contentContainer}
                        onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                        onMouseLeave={handleMouseUp}
                    >
                        <div
                            ref={contentRef}
                            className={style.imageStage}
                            style={{
                                willChange: imageScale > 1 ? 'transform' : 'auto',
                                cursor: imageScale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default'
                            }}
                        >
                            {rawPreviewUrl && (
                                <img
                                    src={rawPreviewUrl}
                                    alt={currentFile.name}
                                    className={style.rawImage}
                                    draggable={false}
                                />
                            )}
                        </div>
                    </div>
                );

            default:
                return (
                    <div className={style.error}>
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                            <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z" fill="currentColor" />
                        </svg>
                        <p>File type not supported for preview</p>
                        <button onClick={handleDownload} className={style.downloadButton}>
                            Download to view
                        </button>
                    </div>
                );
        }
    };

    if (!isOpen || !currentFile) return null;

    const fileType = getFileType(currentFile.name);
    const supportsZoom = fileType === 'image' || fileType === 'raw';

    return (
        <>

            <div className={`${style.overlay} ${isMobileView ? style.mobileOverlay : ''}`} style={{ display: showCodeEditor ? 'none' : 'flex' }}>
                <div className={`${style.container} ${!isMobileView && showFileInfoModal ? style.containerWithPanelSpace : ''} ${isMobileView ? style.mobileContainer : ''}`} ref={containerRef}>

                    <div className={style.mainContentArea}>
                        {showControls && (
                            <div className={`${style.header} ${isMobileView ? style.mobileHeader : ''}`}>
                                {isMobileView ? (
                                    <>
                                        <button
                                            className={style.mobileBackButton}
                                            onClick={onClose}
                                            title="Back"
                                        >
                                            <ArrowLeft size={24} />
                                        </button>

                                        <div className={style.mobileActions}>
                                            <button
                                                className={style.mobileActionButton}
                                                onClick={() => handleAction('favorite')}
                                                title="Favorite"
                                            >
                                                <Star size={20} fill={currentFile.isFavourited ? "currentColor" : "none"} />
                                            </button>

                                            <div className={style.dropdown} ref={dropdownRef}>
                                                <button
                                                    className={style.mobileActionButton}
                                                    onClick={() => setShowDropdown(!showDropdown)}
                                                    title="More options"
                                                >
                                                    <MoreVertical size={20} />
                                                </button>

                                                {showDropdown && (
                                                    <div className={`${style.dropdownMenu} ${style.mobileDropdownMenu}`}>
                                                        <button
                                                            className={style.dropdownItem}
                                                            onClick={handleDownload}
                                                        >
                                                            Download
                                                        </button>

                                                        <button
                                                            className={style.dropdownItem}
                                                            onClick={() => {
                                                                handleAction('share');
                                                                setShowDropdown(false);
                                                            }}
                                                        >
                                                            Share
                                                        </button>

                                                        <button
                                                            className={style.dropdownItem}
                                                            onClick={handleFileInfo}
                                                        >
                                                            File Info
                                                        </button>

                                                        {getFileType(currentFile.name) === 'image' && (
                                                            <button
                                                                className={style.dropdownItem}
                                                                onClick={handlePrint}
                                                            >
                                                                Print
                                                            </button>
                                                        )}

                                                        <button
                                                            className={style.dropdownItem}
                                                            onClick={handleDeleteConfirm}
                                                        >
                                                            Delete
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div className={style.fileInfo}>
                                            <h3 className={style.fileName}>{currentFile.name}</h3>
                                            <span className={style.fileCounter}>
                                                {currentFileIndex + 1} of {files.length}
                                            </span>
                                        </div>

                                        <div className={style.headerControls}>
                                            {isEditableFile(currentFile?.name) && (
                                                <button
                                                    className={style.editButton}
                                                    onClick={openCodeEditor}
                                                    title="Edit file"
                                                >
                                                    <Edit size={20} />
                                                </button>
                                            )}

                                            {isHtmlFile(currentFile?.name) && (
                                                <button
                                                    className={`${style.controlButton} ${isHtmlPreview ? style.previewButtonActive : ''}`}
                                                    onClick={() => setIsHtmlPreview(!isHtmlPreview)}
                                                    title={isHtmlPreview ? "Show code" : "Preview HTML"}
                                                >
                                                    {isHtmlPreview ? <FileText size={20} /> : <Eye size={20} />}
                                                </button>
                                            )}

                                            {isMarkdownFile(currentFile?.name) && (
                                                <button
                                                    className={`${style.controlButton} ${isHtmlPreview ? style.previewButtonActive : ''}`}
                                                    onClick={() => setIsHtmlPreview(!isHtmlPreview)}
                                                    title={isHtmlPreview ? "Show code" : "Preview Markdown"}
                                                >
                                                    {isHtmlPreview ? <FileText size={20} /> : <Eye size={20} />}
                                                </button>
                                            )}

                                            <button
                                                className={style.controlButton}
                                                onClick={handleDownload}
                                                title="Download"
                                            >
                                                <Download size={20} />
                                            </button>

                                            <div className={style.dropdown} ref={dropdownRef}>
                                                <button
                                                    className={style.controlButton}
                                                    onClick={() => setShowDropdown(!showDropdown)}
                                                    title="More options"
                                                >
                                                    <MoreVertical size={20} />
                                                </button>

                                                {showDropdown && (
                                                    <div className={style.dropdownMenu}>

                                                        {(currentFile.canRename) && (
                                                            <>
                                                                <button
                                                                    className={style.dropdownItem}
                                                                    onClick={() => handleAction('rename')}
                                                                >
                                                                    Rename
                                                                </button>

                                                                <div className={style.dropdownSeparator}></div>
                                                            </>
                                                        )}

                                                        {getFileType(currentFile.name) === 'image' && (
                                                            <>
                                                                <button
                                                                    className={style.dropdownItem}
                                                                    onClick={handlePrint}
                                                                >
                                                                    Print
                                                                </button>

                                                                <div className={style.dropdownSeparator}></div>
                                                            </>
                                                        )}

                                                        <button
                                                            className={style.dropdownItem}
                                                            onClick={() => {
                                                                handleAction('share');
                                                                setShowDropdown(false);
                                                            }}
                                                        >
                                                            Share
                                                        </button>

                                                        <button
                                                            className={style.dropdownItem}
                                                            onClick={handleFileInfo}
                                                        >
                                                            Properties
                                                        </button>
                                                    </div>
                                                )}
                                            </div>

                                            <button
                                                className={style.controlButton}
                                                onClick={onClose}
                                                title="Close (Esc)"
                                            >
                                                <X size={20} />
                                            </button>
                                        </div>
                                    </>
                                )}
                            </div>
                        )}

                        {!isMobileView && showControls && currentFileIndex > 0 && (
                            <button
                                className={`${style.navButton} ${style.navLeft}`}
                                onClick={() => onNavigate(currentFileIndex - 1)}
                                title="Previous file"
                            >
                                <ChevronLeft size={24} />
                            </button>
                        )}

                        {!isMobileView && showControls && currentFileIndex < files.length - 1 && (
                            <button
                                className={`${style.navButton} ${style.navRight}`}
                                onClick={() => onNavigate(currentFileIndex + 1)}
                                title="Next file"
                            >
                                <ChevronRight size={24} />
                            </button>
                        )}

                        <div
                            className={`${style.fileContainer} ${(supportsZoom && imageScale > 1) ? style.zoomActive : ''}`}
                            onClick={toggleControls}
                            onTouchStart={handleFileSwipeStart}
                            onTouchMove={handleFileSwipeMove}
                            onTouchEnd={handleFileSwipeEnd}
                        >
                            {isLoading && <SoftLoading />}
                            {!isLoading && renderFileContent()}
                        </div>

                        {isMobileView && showControls && (
                            <>
                                {currentFileIndex > 0 && (
                                    <button
                                        className={`${style.navButton} ${style.navLeft} ${style.mobileNav}`}
                                        onClick={goToPreviousFile}
                                        title="Previous file"
                                    >
                                        <ChevronLeft size={20} />
                                    </button>
                                )}

                                {currentFileIndex < files.length - 1 && (
                                    <button
                                        className={`${style.navButton} ${style.navRight} ${style.mobileNav}`}
                                        onClick={goToNextFile}
                                        title="Next file"
                                    >
                                        <ChevronRight size={20} />
                                    </button>
                                )}
                            </>
                        )}

                        {supportsZoom && !isLoading && !fileError && showControls && (
                            <div className={`${style.zoomControls} ${!isMobileView && showFileInfoModal ? style.zoomControlsWithSidePanel : ''}`}>
                                <button
                                    className={style.zoomButton}
                                    onClick={handleZoomOut}
                                    title="Zoom out (-)"
                                >
                                    <ZoomOut size={16} />
                                </button>

                                <span className={style.zoomLevel}>
                                    {Math.round(imageScale * 100)}%
                                </span>

                                <button
                                    className={style.zoomButton}
                                    onClick={handleZoomIn}
                                    title="Zoom in (+)"
                                >
                                    <ZoomIn size={16} />
                                </button>

                                <button
                                    className={style.zoomButton}
                                    onClick={resetZoom}
                                    title="Reset zoom (0)"
                                    aria-label="Reset zoom"
                                >
                                    <Undo2 size={16} />
                                </button>
                            </div>
                        )}

                    </div>
                </div>

            </div>

            {!isMobileView && (
                <div ref={sidePanelRef} className={`${style.sidePanel} ${showFileInfoModal ? style.sidePanelOpen : ''}`}>
                    <div className={style.sidePanelHeader}>
                        <h3>File Properties</h3>
                        <button onClick={() => {
                            setShowFileInfoModal(false);
                            setFileInfoMenuSwipePosition(0);
                            setFileInfoMenuInitialY(0);
                            if (lastFocusedElementRef.current && lastFocusedElementRef.current.focus) {
                                lastFocusedElementRef.current.focus();
                            }
                        }}><X /></button>
                    </div>
                    <div className={style.sidePanelContent}>
                        <div className={style.fileInfoItem}>
                            <span>Name:</span>
                            <span>{currentFile.name}</span>
                        </div>
                        <div className={style.fileInfoItem}>
                            <span>Size:</span>
                            <span>{formatFileSize(currentFile.size)}</span>
                        </div>
                        <div className={style.fileInfoItem}>
                            <span>Type:</span>
                            <span>{t(FILE_TYPE_TRANSLATION_KEYS[getFileType(currentFile.name)] || 'File')}</span>
                        </div>
                        {currentFile.name && currentFile.name.includes('.') && (
                            <div className={style.fileInfoItem}>
                                <span>Extension:</span>
                                <span>.{currentFile.name.split('.').pop().toLowerCase()}</span>
                            </div>
                        )}
                        <div className={style.fileInfoItem}>
                            <span>Path:</span>
                            <span>{currentFile.path}</span>
                        </div>
                        {currentFile.modified && (
                            <div className={style.fileInfoItem}>
                                <span>Modified:</span>
                                <span>{formatDate(currentFile.modified)}</span>
                            </div>
                        )}
                        {currentFile.createdAt && (
                            <div className={style.fileInfoItem}>
                                <span>Created:</span>
                                <span>{formatDate(currentFile.createdAt)}</span>
                            </div>
                        )}
                        {currentFile.mime && (
                            <div className={style.fileInfoItem}>
                                <span>MIME Type:</span>
                                <span>{currentFile.mime}</span>
                            </div>
                        )}
                        {hasGPSData(currentFile) && (
                            <div className={style.fileInfoItem}>
                                <span>GPS Location:</span>
                                <span>{formatGPS(fileMetadata?.gps?.latitude, fileMetadata?.gps?.longitude)}</span>
                            </div>
                        )}
                        {fileMetadata?.gps?.altitude && (
                            <div className={style.fileInfoItem}>
                                <span>Altitude:</span>
                                <span>{fileMetadata.gps.altitude.toFixed(2)} m</span>
                            </div>
                        )}
                        {fileMetadata?.camera?.make && (
                            <div className={style.fileInfoItem}>
                                <span>Camera:</span>
                                <span>{fileMetadata.camera.make} {fileMetadata.camera.model || ''}</span>
                            </div>
                        )}
                        {fileMetadata?.camera?.lens && (
                            <div className={style.fileInfoItem}>
                                <span>Lens:</span>
                                <span>{fileMetadata.camera.lens}</span>
                            </div>
                        )}
                        {fileMetadata?.camera?.settings && (
                            <div className={style.fileInfoItem}>
                                <span>Camera Settings:</span>
                                <span>{fileMetadata.camera.settings}</span>
                            </div>
                        )}
                        {fileMetadata?.dateTime && (
                            <div className={style.fileInfoItem}>
                                <span>Date Taken:</span>
                                <span>{formatDate(fileMetadata.dateTime)}</span>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {isMobileView && showFileInfoModal && (
                <div className={mainStyle.popupModalMenuOverlay} style={{ zIndex: 3100 }} onClick={() => {
                    setShowFileInfoModal(false);
                    setFileInfoMenuSwipePosition(0);
                    setFileInfoMenuInitialY(0);
                }}>
                    <div
                        ref={fileInfoSheetRef}
                        className={mainStyle.popupModalMenu}
                        style={{
                            transform: `translateY(${fileInfoMenuSwipePosition}px)`,
                            transition: isDraggingFileInfoSheet ? 'none' : `transform ${fileInfoSheetTransitionMs}ms cubic-bezier(0.22, 0.61, 0.36, 1)`
                        }}
                        onTouchStart={handleFileInfoMenuTouchStart}
                        onTouchMove={handleFileInfoMenuTouchMove}
                        onTouchEnd={handleFileInfoMenuTouchEnd}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className={mainStyle.popupModalMenuHeader}>
                            <div className={mainStyle.dragHandle}></div>
                            <div>
                                <h3>File Properties</h3>
                                <button onClick={() => {
                                    setShowFileInfoModal(false);
                                    setFileInfoMenuSwipePosition(0);
                                    setFileInfoMenuInitialY(0);
                                }}><X /></button>
                            </div>
                        </div>
                        <div className={`${mainStyle.popupModalMenuOptions} ${style.mobileSheetContent}`}>

                            <div className={style.propertySection}>
                                <h4 className={style.sectionTitle}>General</h4>
                                <div className={style.fileInfoItem}>
                                    <span>Name:</span>
                                    <span>{currentFile.name}</span>
                                </div>
                                <div className={style.fileInfoItem}>
                                    <span>Size:</span>
                                    <span>{formatFileSize(currentFile.size)}</span>
                                </div>
                                <div className={style.fileInfoItem}>
                                    <span>Type:</span>
                                    <span>{t(FILE_TYPE_TRANSLATION_KEYS[getFileType(currentFile.name)] || 'File')}</span>
                                </div>
                                {currentFile.name && currentFile.name.includes('.') && (
                                    <div className={style.fileInfoItem}>
                                        <span>Extension:</span>
                                        <span>.{currentFile.name.split('.').pop().toLowerCase()}</span>
                                    </div>
                                )}
                                <div className={style.fileInfoItem}>
                                    <span>Path:</span>
                                    <span>{currentFile.path}</span>
                                </div>
                            </div>

                            <div className={style.propertySection}>
                                <h4 className={style.sectionTitle}>Dates</h4>
                                {currentFile.createdAt && (
                                    <div className={style.fileInfoItem}>
                                        <span>Created:</span>
                                        <span>{formatDate(currentFile.createdAt)}</span>
                                    </div>
                                )}
                                {currentFile.modified && (
                                    <div className={style.fileInfoItem}>
                                        <span>Modified:</span>
                                        <span>{formatDate(currentFile.modified)}</span>
                                    </div>
                                )}
                                {currentFile.accessedAt && (
                                    <div className={style.fileInfoItem}>
                                        <span>Accessed:</span>
                                        <span>{formatDate(currentFile.accessedAt)}</span>
                                    </div>
                                )}
                            </div>

                            <div className={style.propertySection}>
                                <h4 className={style.sectionTitle}>Technical Details</h4>
                                {currentFile.mime && (
                                    <div className={style.fileInfoItem}>
                                        <span>MIME Type:</span>
                                        <span>{currentFile.mime}</span>
                                    </div>
                                )}
                                {currentFile.encoding && (
                                    <div className={style.fileInfoItem}>
                                        <span>Encoding:</span>
                                        <span>{currentFile.encoding}</span>
                                    </div>
                                )}
                                {currentFile.permissions && (
                                    <div className={style.fileInfoItem}>
                                        <span>Permissions:</span>
                                        <span>{currentFile.permissions}</span>
                                    </div>
                                )}
                            </div>

                            {hasGPSData(currentFile) && (
                                <div className={style.propertySection}>
                                    <h4 className={style.sectionTitle}>Location</h4>
                                    <div className={style.fileInfoItem}>
                                        <span>GPS Coordinates:</span>
                                        <span>{formatGPS(fileMetadata?.gps?.latitude, fileMetadata?.gps?.longitude)}</span>
                                    </div>
                                    {fileMetadata?.gps?.altitude && (
                                        <div className={style.fileInfoItem}>
                                            <span>Altitude:</span>
                                            <span>{fileMetadata.gps.altitude.toFixed(2)} meters</span>
                                        </div>
                                    )}
                                    {fileMetadata?.gps?.location && (
                                        <div className={style.fileInfoItem}>
                                            <span>Location:</span>
                                            <span>{fileMetadata.gps.location}</span>
                                        </div>
                                    )}
                                </div>
                            )}

                            {fileMetadata?.camera && (
                                <div className={style.propertySection}>
                                    <h4 className={style.sectionTitle}>Camera Information</h4>
                                    {fileMetadata.camera.make && (
                                        <div className={style.fileInfoItem}>
                                            <span>Camera Make:</span>
                                            <span>{fileMetadata.camera.make}</span>
                                        </div>
                                    )}
                                    {fileMetadata.camera.model && (
                                        <div className={style.fileInfoItem}>
                                            <span>Camera Model:</span>
                                            <span>{fileMetadata.camera.model}</span>
                                        </div>
                                    )}
                                    {fileMetadata?.dateTime && (
                                        <div className={style.fileInfoItem}>
                                            <span>Date Taken:</span>
                                            <span>{formatDate(fileMetadata.dateTime)}</span>
                                        </div>
                                    )}
                                    {fileMetadata.camera.lens && (
                                        <div className={style.fileInfoItem}>
                                            <span>Lens:</span>
                                            <span>{fileMetadata.camera.lens}</span>
                                        </div>
                                    )}
                                    {fileMetadata.camera.settings && (
                                        <div className={style.fileInfoItem}>
                                            <span>Camera Settings:</span>
                                            <span>{fileMetadata.camera.settings}</span>
                                        </div>
                                    )}
                                    {fileMetadata.camera.software && (
                                        <div className={style.fileInfoItem}>
                                            <span>Software:</span>
                                            <span>{fileMetadata.camera.software}</span>
                                        </div>
                                    )}
                                </div>
                            )}

                            {fileMetadata && (fileMetadata.image || fileMetadata.settings) && (
                                <div className={style.propertySection}>
                                    <h4 className={style.sectionTitle}>Image Details</h4>
                                    {fileMetadata.image?.width && fileMetadata.image?.height && (
                                        <div className={style.fileInfoItem}>
                                            <span>Dimensions:</span>
                                            <span>{fileMetadata.image.width} × {fileMetadata.image.height} pixels</span>
                                        </div>
                                    )}
                                    {fileMetadata.settings?.iso && (
                                        <div className={style.fileInfoItem}>
                                            <span>ISO:</span>
                                            <span>{fileMetadata.settings.iso}</span>
                                        </div>
                                    )}
                                    {fileMetadata.settings?.aperture && (
                                        <div className={style.fileInfoItem}>
                                            <span>Aperture:</span>
                                            <span>f/{fileMetadata.settings.aperture}</span>
                                        </div>
                                    )}
                                    {fileMetadata.settings?.shutterSpeed && (
                                        <div className={style.fileInfoItem}>
                                            <span>Shutter Speed:</span>
                                            <span>{fileMetadata.settings.shutterSpeed}</span>
                                        </div>
                                    )}
                                    {fileMetadata.settings?.flash && (
                                        <div className={style.fileInfoItem}>
                                            <span>Flash:</span>
                                            <span>{fileMetadata.settings.flash}</span>
                                        </div>
                                    )}
                                    {fileMetadata.settings?.whiteBalance && (
                                        <div className={style.fileInfoItem}>
                                            <span>White Balance:</span>
                                            <span>{fileMetadata.settings.whiteBalance}</span>
                                        </div>
                                    )}
                                    {fileMetadata.image?.orientation && (
                                        <div className={style.fileInfoItem}>
                                            <span>Orientation:</span>
                                            <span>{fileMetadata.image.orientation}</span>
                                        </div>
                                    )}
                                    {fileMetadata.image?.colorSpace && (
                                        <div className={style.fileInfoItem}>
                                            <span>Color Space:</span>
                                            <span>{fileMetadata.image.colorSpace}</span>
                                        </div>
                                    )}
                                </div>
                            )}

                            {fileMetadata?.device && (
                                <div className={style.propertySection}>
                                    <h4 className={style.sectionTitle}>Device Information</h4>
                                    {fileMetadata.device.manufacturer && (
                                        <div className={style.fileInfoItem}>
                                            <span>Manufacturer:</span>
                                            <span>{fileMetadata.device.manufacturer}</span>
                                        </div>
                                    )}
                                    {fileMetadata.device.model && (
                                        <div className={style.fileInfoItem}>
                                            <span>Device Model:</span>
                                            <span>{fileMetadata.device.model}</span>
                                        </div>
                                    )}
                                    {fileMetadata.device.osVersion && (
                                        <div className={style.fileInfoItem}>
                                            <span>OS Version:</span>
                                            <span>{fileMetadata.device.osVersion}</span>
                                        </div>
                                    )}
                                    {fileMetadata.device.appVersion && (
                                        <div className={style.fileInfoItem}>
                                            <span>App Version:</span>
                                            <span>{fileMetadata.device.appVersion}</span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {showDeleteModal && (
                <div className={mainStyle.popupModalMenuOverlay} style={{ zIndex: 3100 }} onClick={() => {
                    setShowDeleteModal(false);
                    setDeleteMenuSwipePosition(0);
                    setDeleteMenuInitialY(0);
                }}>
                    <div
                        ref={deleteSheetRef}
                        className={mainStyle.popupModalMenu}
                        style={{
                            transform: `translateY(${deleteMenuSwipePosition}px)`,
                            transition: isDraggingDeleteSheet ? 'none' : `transform ${deleteSheetTransitionMs}ms cubic-bezier(0.22, 0.61, 0.36, 1)`
                        }}
                        onTouchStart={handleDeleteMenuTouchStart}
                        onTouchMove={handleDeleteMenuTouchMove}
                        onTouchEnd={handleDeleteMenuTouchEnd}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className={mainStyle.popupModalMenuHeader}>
                            <div className={mainStyle.dragHandle}></div>
                            <div>
                                <h3>Delete File</h3>
                                <button onClick={() => {
                                    setShowDeleteModal(false);
                                    setDeleteMenuSwipePosition(0);
                                    setDeleteMenuInitialY(0);
                                }}><X /></button>
                            </div>
                        </div>
                        <div className={mainStyle.popupModalMenuOptions}>
                            <div style={{ padding: '0 20px' }}>
                                <p style={{ margin: '16px 0 8px 0', fontSize: '16px', textAlign: 'center' }}>Are you sure you want to delete "{currentFile.name}"?</p>
                                <p className={style.deleteWarning}>This action cannot be undone.</p>
                            </div>
                            <div style={{ display: 'flex', gap: '10px', padding: '16px 20px' }}>
                                <button
                                    className={style.modalCancelButton}
                                    onClick={() => {
                                        setShowDeleteModal(false);
                                        setDeleteMenuSwipePosition(0);
                                        setDeleteMenuInitialY(0);
                                    }}
                                >
                                    Cancel
                                </button>
                                <button
                                    className={style.modalDeleteButton}
                                    onClick={confirmDelete}
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showCodeEditor && isEditableFile(currentFile?.name) && (
                <CodeEditor
                    file={currentFile}
                    content={fileContent}
                    onSave={handleCodeEditorSave}
                    onClose={() => setShowCodeEditor(false)}
                />
            )}
        </>
    );
}

const getVideoMimeType = (filename) => {
    if (!filename) return 'video/mp4';

    const ext = filename.split('.').pop()?.toLowerCase();
    const mimeTypes = {
        'mp4': 'video/mp4',
        'webm': 'video/webm',
        'ogg': 'video/ogg',
        'avi': 'video/x-msvideo',
        'mov': 'video/quicktime',
        'wmv': 'video/x-ms-wmv',
        'mkv': 'video/x-matroska',
        'm4v': 'video/mp4',
        'flv': 'video/x-flv'
    };

    return mimeTypes[ext] || 'video/mp4';
};
