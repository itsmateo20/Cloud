// components/app/FilePropertiesModal.js

"use client";

import React, { useEffect, useCallback, useRef, useState } from 'react';
import styles from './FilePropertiesModal.module.css';
import { X, Copy, Star, FileText, Image, Video, Music, Archive, Camera } from 'lucide-react';
import { useIsMobile } from '@/utils/useIsMobile';
import { getCurrentLocale } from "@/lib/locale";
import { useLanguage } from "@/context/LanguageProvider";

const FILE_TYPE_TRANSLATION_KEYS = {
    folder: 'File folder',
    file: 'File',
    image: 'Image',
    raw: 'Raw Image',
    'raw image': 'Raw Image',
    video: 'Video',
    audio: 'Audio',
    document: 'Document',
    code: 'Code',
    archive: 'Archive',
    executable: 'Executable',
    other: 'Other',
    unknown: 'Unknown'
};

function formatSize(size) {
    if (size == null) return '—';
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    if (size < 1024 * 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1)} MB`;
    return `${(size / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function getFileIcon(filename, isDirectory) {
    if (isDirectory) return null;
    const ext = filename?.split('.').pop()?.toLowerCase();
    if (!ext) return <FileText size={16} />;

    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'].includes(ext)) return <Image size={16} />;
    if (['nef', 'cr2', 'arw', 'dng', 'raf', 'rw2', 'orf', 'srw', 'pef', 'x3f', '3fr', 'erf', 'sr2', 'kdc', 'mef', 'mos', 'bay', 'rwl', 'raw'].includes(ext)) return <Camera size={16} />;
    if (['mp4', 'avi', 'mov', 'webm', 'mkv', 'wmv', 'flv'].includes(ext)) return <Video size={16} />;
    if (['mp3', 'wav', 'ogg', 'flac', 'm4a', 'm4b', 'aac', 'acc', 'oga', 'opus', 'wma', 'aif', 'aiff'].includes(ext)) return <Music size={16} />;
    if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2'].includes(ext)) return <Archive size={16} />;
    return <FileText size={16} />;
}

function getMimeTypeCategory(filename) {
    if (!filename) return 'Unknown';
    const ext = filename.split('.').pop()?.toLowerCase();
    if (!ext) return 'Unknown';

    const categories = {
        image: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg', 'ico', 'tiff'],
        raw: ['nef', 'cr2', 'arw', 'dng', 'raf', 'rw2', 'orf', 'srw', 'pef', 'x3f', '3fr', 'erf', 'sr2', 'kdc', 'mef', 'mos', 'bay', 'rwl', 'raw'],
        video: ['mp4', 'avi', 'mov', 'webm', 'mkv', 'wmv', 'flv', 'm4v', '3gp'],
        audio: ['mp3', 'wav', 'ogg', 'flac', 'm4a', 'm4b', 'aac', 'acc', 'oga', 'opus', 'wma', 'aif', 'aiff'],
        document: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'rtf'],
        code: ['js', 'jsx', 'ts', 'tsx', 'html', 'css', 'json', 'xml', 'py', 'java', 'c', 'cpp'],
        archive: ['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz'],
        executable: ['exe', 'msi', 'dmg', 'pkg', 'deb', 'rpm']
    };

    for (const [category, extensions] of Object.entries(categories)) {
        if (extensions.includes(ext)) {
            if (category === 'raw') {
                return 'Raw Image';
            }
            return category.charAt(0).toUpperCase() + category.slice(1);
        }
    }
    return 'Other';
}

export default function FilePropertiesModal({ open, items = [], onClose }) {
    const isMobile = useIsMobile();
    const { t, language } = useLanguage();
    const [visible, setVisible] = useState(open);
    const [closing, setClosing] = useState(false);
    const [metadata, setMetadata] = useState({});
    const [dragY, setDragY] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [sheetTransitionMs, setSheetTransitionMs] = useState(200);
    const bodyRef = useRef(null);
    const modalRef = useRef(null);
    const swipeAllowedRef = useRef(true);
    const touchLastYRef = useRef(0);
    const touchLastTimeRef = useRef(0);
    const touchVelocityRef = useRef(0);

    useEffect(() => {
        if (open) {
            setVisible(true);
            setClosing(false);
        } else if (visible) {
            setClosing(true);
            const t = setTimeout(() => { setVisible(false); setClosing(false); }, 160);
            return () => clearTimeout(t);
        }
    }, [open, visible]);

    useEffect(() => {
        if (open && items.length === 1) {
            const item = items[0];
            const newMetadata = {
                extension: (item.isDirectory || item.type === 'folder') ? null : (item.name?.split('.').pop()?.toUpperCase() || 'N/A'),
                category: (item.isDirectory || item.type === 'folder') ? 'Folder' : getMimeTypeCategory(item.name),
                created: item.createdAt || item.created,
                accessed: item.accessedAt || item.accessed,
                encoding: (item.isDirectory || item.type === 'folder') ? null : (item.encoding || 'UTF-8'),
                permissions: item.permissions || '644',

                itemCount: (item.isDirectory || item.type === 'folder') ? item.itemCount : null,
                folderSize: (item.isDirectory || item.type === 'folder') ? item.folderSize : null,
                hasSubfolders: (item.isDirectory || item.type === 'folder') ? item.hasSubfolders : null,
                lastActivity: (item.isDirectory || item.type === 'folder') ? item.lastActivity : null
            };

            if (item.metadata && !(item.isDirectory || item.type === 'folder')) {
                newMetadata.exif = item.metadata;
            }

            setMetadata(newMetadata);
        } else {
            setMetadata({});
        }
    }, [open, items]);

    const escHandler = useCallback((e) => { if ((open || closing) && e.key === 'Escape') onClose?.(); }, [open, closing, onClose]);
    useEffect(() => {
        if (open && visible) {
            document.addEventListener('keydown', escHandler);
            document.body.style.overflow = 'hidden';
            return () => { document.removeEventListener('keydown', escHandler); document.body.style.overflow = ''; };
        }
        if (closing) {
            document.body.style.overflow = 'hidden';
            const t = setTimeout(() => { document.body.style.overflow = ''; }, 160);
            return () => clearTimeout(t);
        }
    }, [open, visible, closing, escHandler]);

    if (!visible || !items.length) return null;

    const closeModal = () => {
        if (closing) return;
        onClose?.();
    };

    const handleTouchStart = (e) => {
        if (isMobile !== true || !e.touches?.length) return;
        const touchTarget = e.target;
        if (bodyRef.current?.contains(touchTarget) && bodyRef.current.scrollTop > 0) {
            swipeAllowedRef.current = false;
            return;
        }
        swipeAllowedRef.current = true;
        const startY = e.touches[0].clientY;
        const target = e.currentTarget;
        target.dataset.swipeStartY = String(startY);
        target.dataset.swipeLastY = String(startY);
        touchLastYRef.current = startY;
        touchLastTimeRef.current = performance.now();
        touchVelocityRef.current = 0;
        setIsDragging(true);
    };

    const handleTouchMove = (e) => {
        if (isMobile !== true || !isDragging || !swipeAllowedRef.current || !e.touches?.length) return;
        const target = e.currentTarget;
        const startY = Number(target.dataset.swipeStartY || '0');
        const currentY = e.touches[0].clientY;
        const now = performance.now();
        const dt = Math.max(1, now - touchLastTimeRef.current);
        const dy = currentY - touchLastYRef.current;
        touchVelocityRef.current = dy / dt;
        touchLastYRef.current = currentY;
        touchLastTimeRef.current = now;
        const delta = Math.max(0, currentY - startY);
        target.dataset.swipeLastY = String(currentY);
        setDragY(delta);
    };

    const handleTouchEnd = (e) => {
        if (isMobile !== true || !isDragging || !swipeAllowedRef.current) {
            setIsDragging(false);
            setDragY(0);
            return;
        }
        const target = e.currentTarget;
        const startY = Number(target.dataset.swipeStartY || '0');
        const endY = Number(target.dataset.swipeLastY || String(startY));
        const delta = Math.max(0, endY - startY);
        const velocity = Math.max(0, touchVelocityRef.current || 0);
        const shouldClose = delta > 110 || velocity > 0.9;
        const duration = Math.max(110, Math.min(280, Math.round(260 - velocity * 140)));
        setSheetTransitionMs(duration);

        setIsDragging(false);

        if (shouldClose) {
            const sheetHeight = modalRef.current?.offsetHeight || window.innerHeight;
            setDragY(sheetHeight);
            setTimeout(() => {
                setDragY(0);
                closeModal();
            }, duration);
            return;
        }

        setDragY(0);
    };

    const first = items[0];
    const multiple = items.length > 1;
    const totalSize = items.reduce((acc, it) => acc + (it.size || 0), 0);
    const distinctTypes = [...new Set(items.map(it => it.type || (it.isDirectory ? 'Folder' : 'File')))].slice(0, 6);

    const copy = (text) => navigator.clipboard?.writeText(text).catch(() => { });

    const dateString = (ts) => {
        if (!ts) return '—';
        const date = new Date(ts);
        const locale = getCurrentLocale();
        return date.toLocaleString(locale) + ` (${date.toLocaleDateString(locale)})`;
    };

    const formatAge = (ts) => {
        if (!ts) return '—';
        const now = new Date();
        const then = new Date(ts);
        const diffMs = now - then;
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (language === 'pl_PL') {
            if (diffDays === 0) return t('Today');
            if (diffDays === 1) return '1 dzień temu';
            if (diffDays < 30) return `${diffDays} dni temu`;
            if (diffDays < 365) {
                const months = Math.floor(diffDays / 30);
                if (months === 1) return '1 miesiąc temu';
                if (months >= 2 && months <= 4) return `${months} miesiące temu`;
                return `${months} miesięcy temu`;
            }
            const years = Math.floor(diffDays / 365);
            if (years === 1) return '1 rok temu';
            const lastTwo = years % 100;
            const lastOne = years % 10;
            if (lastOne >= 2 && lastOne <= 4 && (lastTwo < 12 || lastTwo > 14)) {
                return `${years} lata temu`;
            }
            return `${years} lat temu`;
        }

        if (diffDays === 0) return t('Today');
        if (diffDays === 1) return t('Yesterday');
        if (diffDays < 30) return `${diffDays} ${t('days ago')}`;
        if (diffDays < 365) return `${Math.floor(diffDays / 30)} ${t('months ago')}`;
        return `${Math.floor(diffDays / 365)} ${t('years ago')}`;
    };

    return (
        <div
            className={`${styles.backdrop} ${closing ? styles.backdropClosing : ''}`}
            onMouseDown={(e) => { if (e.target === e.currentTarget) closeModal(); }}
            onTouchStart={(e) => { if (e.target === e.currentTarget) closeModal(); }}
        >
            <div
                ref={modalRef}
                className={`${styles.modal} ${closing ? styles.modalClosing : ''} ${isMobile === true ? styles.modalMobile : ''} ${isDragging ? styles.modalDragging : ''}`}
                style={isMobile === true ? {
                    transform: `translateY(${dragY}px)`,
                    transition: isDragging ? 'none' : `transform ${sheetTransitionMs}ms cubic-bezier(0.22, 0.61, 0.36, 1)`
                } : undefined}
                onClick={(e) => e.stopPropagation()}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
            >
                {isMobile === true ? <div className={styles.mobileHandle} /> : null}
                <div className={styles.header}>
                    <div className={styles.titleRow}>
                        {!multiple && getFileIcon(first.name, first.isDirectory)}
                        <h3 className={styles.title}>{multiple ? `${items.length} ${t("items selected")}` : first.name}</h3>
                        {!multiple && first.isFavourited && <Star size={16} className={styles.favoriteStar} />}
                    </div>
                    <button className={styles.closeBtn} onClick={closeModal}><X size={18} /></button>
                </div>
                <div className={styles.body} ref={bodyRef}>
                    <div className={styles.section}>
                        <div className={styles.sectionTitle}>{t("General")}</div>
                        <div className={styles.kv}>
                            <div className={styles.kvLabel}>{t("Name")}</div>
                            <div className={styles.kvValue}>{multiple ? `— (${t("multiple")})` : first.name}</div>
                            {!multiple && <button className={styles.copyBtn} onClick={() => copy(first.name)}><Copy size={14} /></button>}
                        </div>
                        <div className={styles.kv}>
                            <div className={styles.kvLabel}>{t("Type")}</div>
                            <div className={styles.kvValue}>
                                {multiple ? `${distinctTypes.length} ${t("types")}` : t(FILE_TYPE_TRANSLATION_KEYS[String(first.type || (first.isDirectory ? 'folder' : metadata.category || 'File')).toLowerCase()] || first.type || metadata.category || 'File')}
                            </div>
                        </div>
                        {!multiple && !(first.isDirectory || first.type === 'folder') && metadata.extension && (
                            <div className={styles.kv}>
                                <div className={styles.kvLabel}>{t("Extension")}</div>
                                <div className={styles.kvValue}>.{metadata.extension.toLowerCase()}</div>
                            </div>
                        )}
                        <div className={styles.kv}>
                            <div className={styles.kvLabel}>{t("Location")}</div>
                            <div className={styles.kvValue}>{multiple ? `— (${t("multiple")})` : first.path || '/'}</div>
                            {!multiple && <button className={styles.copyBtn} onClick={() => copy(first.path || '/')}><Copy size={14} /></button>}
                        </div>
                        <div className={styles.kv}>
                            <div className={styles.kvLabel}>{t("Size")}</div>
                            <div className={styles.kvValue}>
                                {multiple ? formatSize(totalSize) : formatSize(first.size)}
                                {!multiple && first.size && (
                                    <span className={styles.sizeDetails}> ({first.size?.toLocaleString(getCurrentLocale())} {t("bytes")})</span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className={styles.section}>
                        <div className={styles.sectionTitle}>{t("Dates")}</div>
                        <div className={styles.kv}>
                            <div className={styles.kvLabel}>{t("Created")}</div>
                            <div className={styles.kvValue}>
                                {multiple ? `— (${t("varies")})` : dateString(metadata.created || first.createdAt)}
                                {!multiple && metadata.created && (
                                    <span className={styles.ageInfo}> • {formatAge(metadata.created)}</span>
                                )}
                            </div>
                        </div>
                        <div className={styles.kv}>
                            <div className={styles.kvLabel}>{t("Modified")}</div>
                            <div className={styles.kvValue}>
                                {multiple ? `— (${t("varies")})` : dateString(first.modified || first.modifiedAt || first.updatedAt)}
                                {!multiple && first.modified && (
                                    <span className={styles.ageInfo}> • {formatAge(first.modified)}</span>
                                )}
                            </div>
                        </div>
                        {!multiple && metadata.accessed && (
                            <div className={styles.kv}>
                                <div className={styles.kvLabel}>{t("Accessed")}</div>
                                <div className={styles.kvValue}>
                                    {dateString(metadata.accessed)}
                                    <span className={styles.ageInfo}> • {formatAge(metadata.accessed)}</span>
                                </div>
                            </div>
                        )}
                    </div>

                    {!multiple && (first.isDirectory || first.type === 'folder') && (
                        <div className={styles.section}>
                            <div className={styles.sectionTitle}>{t("Folder Details")}</div>
                            {metadata.itemCount != null && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Items")}</div>
                                    <div className={styles.kvValue}>{metadata.itemCount.toLocaleString(getCurrentLocale())} {metadata.itemCount !== 1 ? t("items") : t("item")}</div>
                                </div>
                            )}
                            {metadata.hasSubfolders != null && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Contains Subfolders")}</div>
                                    <div className={styles.kvValue}>{metadata.hasSubfolders ? t("Yes") : t("No")}</div>
                                </div>
                            )}
                            {metadata.folderSize != null && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Total Size")}</div>
                                    <div className={styles.kvValue}>
                                        {formatSize(metadata.folderSize)}
                                        {metadata.folderSize > 0 && (
                                            <span className={styles.sizeDetails}> ({metadata.folderSize.toLocaleString(getCurrentLocale())} {t("bytes")})</span>
                                        )}
                                    </div>
                                </div>
                            )}
                            {metadata.lastActivity && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Last Activity")}</div>
                                    <div className={styles.kvValue}>
                                        {dateString(metadata.lastActivity)}
                                        <span className={styles.ageInfo}> • {formatAge(metadata.lastActivity)}</span>
                                    </div>
                                </div>
                            )}
                            {metadata.permissions && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Permissions")}</div>
                                    <div className={styles.kvValue}>{metadata.permissions}</div>
                                </div>
                            )}
                        </div>
                    )}

                    {!multiple && !(first.isDirectory || first.type === 'folder') && (
                        <div className={styles.section}>
                            <div className={styles.sectionTitle}>{t("Technical Details")}</div>
                            {metadata.encoding && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Encoding")}</div>
                                    <div className={styles.kvValue}>{metadata.encoding}</div>
                                </div>
                            )}
                            {metadata.permissions && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Permissions")}</div>
                                    <div className={styles.kvValue}>{metadata.permissions}</div>
                                </div>
                            )}
                            {first.mime && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("MIME Type")}</div>
                                    <div className={styles.kvValue}>{first.mime}</div>
                                    <button className={styles.copyBtn} onClick={() => copy(first.mime)}><Copy size={14} /></button>
                                </div>
                            )}
                        </div>
                    )}

                    {!multiple && metadata.exif && metadata.exif.gps && (
                        <div className={styles.section}>
                            <div className={styles.sectionTitle}>{t("Location")}</div>
                            {metadata.exif.gps.latitude && metadata.exif.gps.longitude && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("GPS Coordinates")}</div>
                                    <div className={styles.kvValue}>
                                        {metadata.exif.gps.latitude.toFixed(6)}, {metadata.exif.gps.longitude.toFixed(6)}
                                        <button className={styles.copyBtn} onClick={() => copy(`${metadata.exif.gps.latitude}, ${metadata.exif.gps.longitude}`)}><Copy size={14} /></button>
                                    </div>
                                </div>
                            )}
                            {metadata.exif.gps.altitude && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Altitude")}</div>
                                    <div className={styles.kvValue}>{metadata.exif.gps.altitude.toFixed(2)} {t("meters")}</div>
                                </div>
                            )}
                            {metadata.exif.gps.location && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Location")}</div>
                                    <div className={styles.kvValue}>{metadata.exif.gps.location}</div>
                                </div>
                            )}
                        </div>
                    )}

                    {!multiple && metadata.exif && (metadata.exif.camera || metadata.exif.dateTime) && (
                        <div className={styles.section}>
                            <div className={styles.sectionTitle}>{t("Camera Information")}</div>
                            {metadata.exif.camera?.make && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Camera Make")}</div>
                                    <div className={styles.kvValue}>{metadata.exif.camera.make}</div>
                                </div>
                            )}
                            {metadata.exif.camera?.model && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Camera Model")}</div>
                                    <div className={styles.kvValue}>{metadata.exif.camera.model}</div>
                                </div>
                            )}
                            {metadata.exif.dateTime && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Date Taken")}</div>
                                    <div className={styles.kvValue}>{dateString(metadata.exif.dateTime)}</div>
                                </div>
                            )}
                            {metadata.exif.camera?.lens && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Lens")}</div>
                                    <div className={styles.kvValue}>{metadata.exif.camera.lens}</div>
                                </div>
                            )}
                            {metadata.exif.camera?.settings && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Camera Settings")}</div>
                                    <div className={styles.kvValue}>{metadata.exif.camera.settings}</div>
                                </div>
                            )}
                            {metadata.exif.camera?.software && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Software")}</div>
                                    <div className={styles.kvValue}>{metadata.exif.camera.software}</div>
                                </div>
                            )}
                        </div>
                    )}

                    {!multiple && metadata.exif && (metadata.exif.image || metadata.exif.settings) && (
                        <div className={styles.section}>
                            <div className={styles.sectionTitle}>{t("Image Details")}</div>
                            {metadata.exif.image?.width && metadata.exif.image?.height && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Dimensions")}</div>
                                    <div className={styles.kvValue}>{metadata.exif.image.width} × {metadata.exif.image.height} {t("pixels")}</div>
                                </div>
                            )}
                            {metadata.exif.settings?.iso && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("ISO")}</div>
                                    <div className={styles.kvValue}>{metadata.exif.settings.iso}</div>
                                </div>
                            )}
                            {metadata.exif.settings?.aperture && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Aperture")}</div>
                                    <div className={styles.kvValue}>f/{metadata.exif.settings.aperture}</div>
                                </div>
                            )}
                            {metadata.exif.settings?.shutterSpeed && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Shutter Speed")}</div>
                                    <div className={styles.kvValue}>{metadata.exif.settings.shutterSpeed}</div>
                                </div>
                            )}
                            {metadata.exif.settings?.flash && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Flash")}</div>
                                    <div className={styles.kvValue}>{metadata.exif.settings.flash}</div>
                                </div>
                            )}
                            {metadata.exif.settings?.whiteBalance && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("White Balance")}</div>
                                    <div className={styles.kvValue}>{metadata.exif.settings.whiteBalance}</div>
                                </div>
                            )}
                            {metadata.exif.image?.orientation && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Orientation")}</div>
                                    <div className={styles.kvValue}>{metadata.exif.image.orientation}</div>
                                </div>
                            )}
                            {metadata.exif.image?.colorSpace && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Color Space")}</div>
                                    <div className={styles.kvValue}>{metadata.exif.image.colorSpace}</div>
                                </div>
                            )}
                        </div>
                    )}

                    {!multiple && metadata.exif && metadata.exif.device && (
                        <div className={styles.section}>
                            <div className={styles.sectionTitle}>{t("Device Information")}</div>
                            {metadata.exif.device?.manufacturer && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Manufacturer")}</div>
                                    <div className={styles.kvValue}>{metadata.exif.device.manufacturer}</div>
                                </div>
                            )}
                            {metadata.exif.device?.model && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("Device Model")}</div>
                                    <div className={styles.kvValue}>{metadata.exif.device.model}</div>
                                </div>
                            )}
                            {metadata.exif.device?.osVersion && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("OS Version")}</div>
                                    <div className={styles.kvValue}>{metadata.exif.device.osVersion}</div>
                                </div>
                            )}
                            {metadata.exif.device?.appVersion && (
                                <div className={styles.kv}>
                                    <div className={styles.kvLabel}>{t("App Version")}</div>
                                    <div className={styles.kvValue}>{metadata.exif.device.appVersion}</div>
                                </div>
                            )}
                        </div>
                    )}

                    {multiple && (
                        <div className={styles.section}>
                            <div className={styles.sectionTitle}>{t("Selection Summary")}</div>
                            <div className={styles.kv}>
                                <div className={styles.kvLabel}>{t("Items")}</div>
                                <div className={styles.kvValue}>{items.length}</div>
                            </div>
                            <div className={styles.kv}>
                                <div className={styles.kvLabel}>{t("File Types")}</div>
                                <div className={styles.kvValue}>
                                    <div className={styles.inlineBadges}>
                                        {distinctTypes.map((badgeType) => {
                                            const badgeKey = FILE_TYPE_TRANSLATION_KEYS[String(badgeType).toLowerCase()] || badgeType;
                                            return <span key={badgeType} className={styles.badge}>{t(badgeKey)}</span>;
                                        })}
                                    </div>
                                </div>
                            </div>
                            <div className={styles.kv}>
                                <div className={styles.kvLabel}>{t("Folders")}</div>
                                <div className={styles.kvValue}>{items.filter(i => i.isDirectory).length}</div>
                            </div>
                            <div className={styles.kv}>
                                <div className={styles.kvLabel}>{t("Files")}</div>
                                <div className={styles.kvValue}>{items.filter(i => !i.isDirectory).length}</div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
