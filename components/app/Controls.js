// components/app/Controls.js
"use client";

import React, { useState, useRef, useEffect } from 'react';
import { useLanguage } from "@/context/LanguageProvider";
import styles from './Controls.module.css';
import {
    Plus,
    FolderPlus,
    FileText,
    Edit3,
    Upload,
    Download,
    Smartphone,
    Trash2,
    ArrowUpDown,
    Eye,
    MoreHorizontal,
    Star,
    Settings,
    ChevronDown,
    Check,
    Calendar,
    FileIcon,
    Ruler,
    Image,
    Square,
    SquareDot,
    Grid3x3,
    List,
    BarChart3,
    LayoutGrid,
    RefreshCw,
    Share2
} from 'lucide-react';

const AnimatedDropdownMenu = ({ open, className = "", children }) => {
    const [mounted, setMounted] = useState(open);
    const [closing, setClosing] = useState(false);
    const closeTimerRef = useRef(null);

    useEffect(() => {
        if (open) {
            if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
            setMounted(true);
            setClosing(false);
            return;
        }

        if (!mounted) return;
        setClosing(true);
        closeTimerRef.current = setTimeout(() => {
            setMounted(false);
            setClosing(false);
            closeTimerRef.current = null;
        }, 150);
        return () => {
            if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        };
    }, [open, mounted]);

    useEffect(() => () => {
        if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    }, []);

    if (!mounted) return null;

    return (
        <div
            className={`${className} ${closing ? styles.dropdownMenuClosing : ""}`}
            aria-hidden={!open}
            inert={!open}
        >
            {children}
        </div>
    );
};

const Controls = ({
    currentPath,
    selectedItems = [],
    onOpenNewItemModal,
    onUpload,
    onDownload,
    onGenerateQR,
    onDelete,
    onRename,
    onFavorite,
    onProperties,
    sortBy,
    onSortChange,
    viewMode,
    onViewChange,
    onRefresh,
    onShare,
    hideDetailsView = false,
    shareDisabled = false,
    favoriteDisabled = false,
    privateMode = false,
    trashEnabled = true,
    disabled = false,
}) => {
    const { t } = useLanguage();
    const selectedArray = Array.isArray(selectedItems)
        ? selectedItems
        : Array.from(selectedItems || []);

    const [showNewDropdown, setShowNewDropdown] = useState(false);
    const [showSortDropdown, setShowSortDropdown] = useState(false);
    const [showViewDropdown, setShowViewDropdown] = useState(false);
    const [showMoreDropdown, setShowMoreDropdown] = useState(false);
    const [showUploadDropdown, setShowUploadDropdown] = useState(false);
    const [showDownloadDropdown, setShowDownloadDropdown] = useState(false);

    const newDropdownRef = useRef(null);
    const sortDropdownRef = useRef(null);
    const viewDropdownRef = useRef(null);
    const moreDropdownRef = useRef(null);
    const uploadDropdownRef = useRef(null);
    const downloadDropdownRef = useRef(null);

    const collectFilesFromDirectoryHandle = async (directoryHandle, prefix = '') => {
        if (!directoryHandle) return [];

        const nextPrefix = `${prefix}${directoryHandle.name}/`;
        const files = [];

        for await (const [, handle] of directoryHandle.entries()) {
            if (handle.kind === 'file') {
                const file = await handle.getFile();
                const relativePath = `${nextPrefix}${file.name}`;

                try {
                    Object.defineProperty(file, '__relativePath', {
                        value: relativePath,
                        configurable: true,
                        writable: true
                    });
                } catch {
                    file.__relativePath = relativePath;
                }

                files.push(file);
            } else if (handle.kind === 'directory') {
                files.push(...await collectFilesFromDirectoryHandle(handle, nextPrefix));
            }
        }

        return files;
    };
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (newDropdownRef.current && !newDropdownRef.current.contains(event.target)) setShowNewDropdown(false);
            if (sortDropdownRef.current && !sortDropdownRef.current.contains(event.target)) setShowSortDropdown(false);
            if (viewDropdownRef.current && !viewDropdownRef.current.contains(event.target)) setShowViewDropdown(false);
            if (moreDropdownRef.current && !moreDropdownRef.current.contains(event.target)) setShowMoreDropdown(false);
            if (uploadDropdownRef.current && !uploadDropdownRef.current.contains(event.target)) setShowUploadDropdown(false);
            if (downloadDropdownRef.current && !downloadDropdownRef.current.contains(event.target)) setShowDownloadDropdown(false);
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const hasSelection = selectedArray.length > 0;
    const isSpecialPath = currentPath === 'favourites';

    const sortOptions = [
        { value: 'name', label: 'Name', icon: <Edit3 size={16} /> },
        { value: 'date', label: 'Date modified', icon: <Calendar size={16} /> },
        { value: 'type', label: 'Type', icon: <FileIcon size={16} /> },
        { value: 'size', label: 'Size', icon: <Ruler size={16} /> }
    ];

    const viewOptions = [
        { value: 'extraLargeIcons', label: 'Extra Large Icons', icon: <Image size={16} /> },
        { value: 'largeIcons', label: 'Large Icons', icon: <Square size={16} /> },
        { value: 'mediumIcons', label: 'Medium Icons', icon: <SquareDot size={16} /> },
        { value: 'smallIcons', label: 'Small Icons', icon: <Grid3x3 size={16} /> },
        { value: 'list', label: 'List', icon: <List size={16} /> },
        { value: 'details', label: 'Details', icon: <BarChart3 size={16} /> },
        { value: 'tiles', label: 'Tiles', icon: <LayoutGrid size={16} /> }
    ].filter((option) => !hideDetailsView || option.value !== 'details');

    return (
        <div className={styles.controls}>
            <div className={styles.section}>
                <div className={styles.dropdown} ref={newDropdownRef}>
                    {!privateMode && <button
                        className={`${styles.button} ${styles.newButton}`}
                        onClick={() => setShowNewDropdown(!showNewDropdown)}
                        disabled={isSpecialPath || disabled}
                        title={t("New")}
                    >
                        <span className={styles.icon}><Plus size={16} /></span>
                        <span className={styles.label}>{t("New")}</span>
                        <span className={styles.arrow}><ChevronDown size={12} /></span>
                    </button>}
                    <AnimatedDropdownMenu open={showNewDropdown && !isSpecialPath && !disabled} className={styles.dropdownMenu}>
                            {!privateMode && <button
                                className={styles.dropdownItem}
                                onClick={() => {
                                    onOpenNewItemModal?.('folder');
                                    setShowNewDropdown(false);
                                }}
                            >
                                <span className={styles.dropdownIcon}><FolderPlus size={16} /></span>
                                {t("Folder")}
                            </button>}
                            {!privateMode && <button
                                className={styles.dropdownItem}
                                onClick={() => {
                                    onOpenNewItemModal?.('file');
                                    setShowNewDropdown(false);
                                }}
                            >
                                <span className={styles.dropdownIcon}><FileIcon size={16} /></span>
                                {t("File")}
                            </button>}
                            <button
                                className={styles.dropdownItem}
                                onClick={() => {
                                    onOpenNewItemModal?.('text');
                                    setShowNewDropdown(false);
                                }}
                            >
                                <span className={styles.dropdownIcon}><FileText size={16} /></span>
                                {t("Text Document")}
                            </button>
                    </AnimatedDropdownMenu>
                </div>

                <div className={styles.dropdown} ref={uploadDropdownRef}>
                    <button
                        className={`${styles.button} ${styles.compactAtMedium}`}
                        onClick={() => setShowUploadDropdown(!showUploadDropdown)}
                        disabled={isSpecialPath || disabled}
                        title={t("Upload")}
                    >
                        <span className={styles.icon}><Upload size={16} /></span>
                        <span className={styles.label}>{t("Upload")}</span>
                        <span className={styles.arrow}><ChevronDown size={12} /></span>
                    </button>
                    <AnimatedDropdownMenu open={showUploadDropdown && !isSpecialPath && !disabled} className={styles.dropdownMenu}>
                            <button
                                className={styles.dropdownItem}
                                onClick={() => {
                                    onUpload();
                                    setShowUploadDropdown(false);
                                }}
                            >
                                <span className={styles.dropdownIcon}><Upload size={16} /></span>
                                {t("Upload Files")}
                            </button>
                            <button
                                className={styles.dropdownItem}
                                onClick={async () => {
                                    setShowUploadDropdown(false);

                                    try {
                                        if (typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function') {
                                            const directoryHandle = await window.showDirectoryPicker({ mode: 'read' });
                                            const files = await collectFilesFromDirectoryHandle(directoryHandle);
                                            if (files.length > 0) {
                                                onUpload(files);
                                            }
                                            return;
                                        }
                                    } catch {
                                    }

                                    const input = document.createElement('input');
                                    input.type = 'file';
                                    input.webkitdirectory = true;
                                    input.directory = true;
                                    input.multiple = true;
                                    input.onchange = (e) => {
                                        if (e.target.files && e.target.files.length > 0) {
                                            onUpload(Array.from(e.target.files));
                                        }
                                    };
                                    input.click();
                                }}
                            >
                                <span className={styles.dropdownIcon}><FolderPlus size={16} /></span>
                                {t("Upload Folder")}
                            </button>
                            <button
                                className={styles.dropdownItem}
                                onClick={() => {
                                    onGenerateQR?.('upload', []);
                                    setShowUploadDropdown(false);
                                }}
                            >
                                <span className={styles.dropdownIcon}><Smartphone size={16} /></span>
                                {t("Upload via QR Code")}
                            </button>
                    </AnimatedDropdownMenu>
                </div>
                <div className={styles.dropdown} ref={downloadDropdownRef}>
                    <button
                        className={`${styles.button} ${styles.compactAtMedium} ${!hasSelection ? styles.disabled : ''}`}
                        onClick={() => hasSelection && !disabled && setShowDownloadDropdown(!showDownloadDropdown)}
                        disabled={!hasSelection || disabled}
                        title={t("Download")}
                    >
                        <span className={styles.icon}><Download size={16} /></span>
                        <span className={styles.label}>{t("Download")}</span>
                        <span className={styles.arrow}><ChevronDown size={12} /></span>
                    </button>
                    <AnimatedDropdownMenu open={showDownloadDropdown && hasSelection && !disabled} className={styles.dropdownMenu}>
                            <button
                                className={styles.dropdownItem}
                                onClick={() => {
                                    onDownload?.();
                                    setShowDownloadDropdown(false);
                                }}
                            >
                                <span className={styles.dropdownIcon}><Download size={16} /></span>
                                {t("Download")}
                            </button>
                            <button
                                className={styles.dropdownItem}
                                onClick={() => {
                                    onGenerateQR?.('download', selectedArray);
                                    setShowDownloadDropdown(false);
                                }}
                            >
                                <span className={styles.dropdownIcon}><Smartphone size={16} /></span>
                                {t("Download via QR Code")}
                            </button>
                    </AnimatedDropdownMenu>
                </div>
            </div>

            <div className={styles.separator}></div>

            <div className={styles.section}>
                <button
                    className={`${styles.button} ${styles.compactAtMedium} ${!hasSelection ? styles.disabled : ''}`}
                    onClick={onDelete}
                    disabled={!hasSelection || isSpecialPath || disabled}
                    title={t(trashEnabled ? "Move to Bin" : "Delete")}
                >
                    <span className={styles.icon}><Trash2 size={16} /></span>
                    <span className={styles.label}>{t(trashEnabled ? "Move to Bin" : "Delete")}</span>
                </button>

                <button
                    className={`${styles.button} ${styles.compactAtMedium} ${!hasSelection ? styles.disabled : ''}`}
                    onClick={onRename}
                    disabled={!hasSelection || selectedArray.length !== 1 || disabled}
                    title={t("Rename")}
                >
                    <span className={styles.icon}><Edit3 size={16} /></span>
                    <span className={styles.label}>{t("Rename")}</span>
                </button>

                {!shareDisabled && (
                    <button
                        className={`${styles.button} ${styles.compactAtMedium} ${!hasSelection ? styles.disabled : ''}`}
                        onClick={() => onShare?.(selectedArray)}
                        disabled={!hasSelection || disabled}
                        title={t("Share")}
                    >
                        <span className={styles.icon}><Share2 size={16} /></span>
                        <span className={styles.label}>{t("Share")}</span>
                    </button>
                )}

                <button
                    className={`${styles.button} ${styles.compactAtMedium}`}
                    onClick={onRefresh}
                    disabled={disabled}
                    title={t("Refresh")}
                >
                    <span className={styles.icon}><RefreshCw size={16} /></span>
                    <span className={styles.label}>{t("Refresh")}</span>
                </button>
            </div>

            <div className={styles.separator}></div>

            <div className={styles.section}>
                <div className={styles.dropdown} ref={sortDropdownRef}>
                    <button
                        className={styles.button}
                        onClick={() => !disabled && setShowSortDropdown(!showSortDropdown)}
                        disabled={disabled}
                        title={t("Sort")}
                    >
                        <span className={styles.icon}><ArrowUpDown size={16} /></span>
                        <span className={styles.label}>{t("Sort")}</span>
                        <span className={styles.arrow}><ChevronDown size={12} /></span>
                    </button>
                    <AnimatedDropdownMenu open={showSortDropdown && !disabled} className={styles.dropdownMenu}>
                            {sortOptions.map((option) => (
                                <button
                                    key={option.value}
                                    className={`${styles.dropdownItem} ${sortBy === option.value ? styles.active : ''}`}
                                    onClick={() => {
                                        onSortChange(option.value);
                                        setShowSortDropdown(false);
                                    }}
                                >
                                    <span className={styles.dropdownIcon}>{option.icon}</span>
                                    {t(option.label)}
                                    {sortBy === option.value && <span className={styles.checkmark}><Check size={16} /></span>}
                                </button>
                            ))}
                    </AnimatedDropdownMenu>
                </div>

                <div className={styles.dropdown} ref={viewDropdownRef}>
                    <button
                        className={styles.button}
                        onClick={() => !disabled && setShowViewDropdown(!showViewDropdown)}
                        disabled={disabled}
                        title={t("View")}
                    >
                        <span className={styles.icon}><Eye size={16} /></span>
                        <span className={styles.label}>{t("View")}</span>
                        <span className={styles.arrow}><ChevronDown size={12} /></span>
                    </button>
                    <AnimatedDropdownMenu open={showViewDropdown && !disabled} className={styles.dropdownMenu}>
                            {viewOptions.map((option) => (
                                <button
                                    key={option.value}
                                    className={`${styles.dropdownItem} ${viewMode === option.value ? styles.active : ''}`}
                                    onClick={() => {
                                        onViewChange(option.value);
                                        setShowViewDropdown(false);
                                    }}
                                >
                                    <span className={styles.dropdownIcon}>{option.icon}</span>
                                    {t(option.label)}
                                    {viewMode === option.value && <span className={styles.checkmark}><Check size={16} /></span>}
                                </button>
                            ))}
                    </AnimatedDropdownMenu>
                </div>
            </div>

            <div className={styles.separator}></div>

            <div className={styles.section}>
                <div className={styles.dropdown} ref={moreDropdownRef}>
                    <button
                        className={styles.button}
                        onClick={() => !disabled && setShowMoreDropdown(!showMoreDropdown)}
                        disabled={disabled}
                        title={t("More")}
                    >
                        <span className={styles.icon}><MoreHorizontal size={16} /></span>
                        <span className={styles.label}>{t("More")}</span>
                        <span className={styles.arrow}><ChevronDown size={12} /></span>
                    </button>
                    <AnimatedDropdownMenu open={showMoreDropdown && !disabled} className={`${styles.dropdownMenu} ${styles.dropdownMenuRight}`}>
                            {!favoriteDisabled && (
                                <button
                                    className={`${styles.dropdownItem} ${!hasSelection ? styles.disabled : ''}`}
                                    onClick={() => {
                                        onFavorite();
                                        setShowMoreDropdown(false);
                                    }}
                                    disabled={!hasSelection || isSpecialPath || disabled}
                                >
                                    <span className={styles.dropdownIcon}><Star size={16} /></span>
                                    {t("Favorite")}
                                </button>
                            )}
                            <button
                                className={`${styles.dropdownItem} ${!hasSelection ? styles.disabled : ''}`}
                                onClick={() => {
                                    onProperties();
                                    setShowMoreDropdown(false);
                                }}
                                disabled={!hasSelection || disabled}
                            >
                                <span className={styles.dropdownIcon}><Settings size={16} /></span>
                                Properties
                            </button>
                    </AnimatedDropdownMenu>
                </div>
            </div>
        </div>
    );
};

export default Controls;
