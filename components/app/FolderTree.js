// components/app/FolderTree.js
"use client";

import { useEffect, useState } from "react";
import styles from "./FolderTree.module.css";
import { api } from "@/utils/api";
import { useLanguage } from "@/context/LanguageProvider";
import SoftLoading from "../SoftLoading";
import { Star, FolderClosed, FolderOpen, Save, Share2, Trash2, LockKeyhole } from 'lucide-react';

const SPECIAL_PATHS = new Set(["favourites", "shared", "trash", "private"]);

export default function FolderTree({
    socket,
    onFolderSelect,
    onOpenShared,
    onOpenTrash,
    onOpenPrivate,
    selectedPath,
    onInitialLoadComplete,
    mobile = false,
    privateMode = false,
}) {
    const { t } = useLanguage();
    const [rootFolders, setRootFolders] = useState([]);
    const [expandedFolders, setExpandedFolders] = useState(new Set());
    const [folderContents, setFolderContents] = useState(new Map());
    const [loading, setLoading] = useState(true);
    const [showLoadingOverlay, setShowLoadingOverlay] = useState(true);

    const [tabVisibility, setTabVisibility] = useState({
        favourites: false,
        shared: false,
        trash: false,
    });

    useEffect(() => {
        if (!socket) return;

        const handleContentChange = async () => {
            try {
                await checkTabVisibility();
                if (selectedPath === 'favourites') {
                    const favouritesData = await api.get("/api/user/favourites");
                    const hasFavourites = favouritesData.success && (
                        (favouritesData.files && favouritesData.files.length > 0) ||
                        (favouritesData.folders && favouritesData.folders.length > 0)
                    );
                    if (!hasFavourites) onFolderSelect("");
                }
            } catch (e) {
                if (selectedPath === 'favourites') onFolderSelect("");
            }
        };

        const handleFolderStructure = (payload) => {
            handleFolderStructureUpdate(payload);
            handleContentChange();
        };

        const handleFileUpdated = (payload) => {
            if (!payload) return;
            const { action, path: affectedPath } = payload;
            if (action === 'delete') {
                const deletedFolders = (payload.deletedItems || []).filter(item => item.type === 'folder');
                if (deletedFolders.length > 0) handleFolderDeletion(affectedPath || '', deletedFolders);
                return;
            }
            if (action === 'upload' || action === 'create') {
                const pathToRefresh = (affectedPath === '.' ? '' : (affectedPath || ''));
                if (pathToRefresh !== undefined && pathToRefresh !== null) {
                    setExpandedFolders(prev => {
                        const toExpand = new Set(prev);
                        const parts = (pathToRefresh || '').split('/').filter(Boolean);
                        for (let i = 0; i < parts.length; i++) {
                            const segPath = parts.slice(0, i + 1).join('/');
                            toExpand.add(segPath);
                        }
                        return toExpand;
                    });
                }
                loadFolderContents(pathToRefresh);
                return;
            }
        };

        socket.on('folder-structure-updated', handleFolderStructure);
        socket.on('file-updated', handleFileUpdated);
        socket.on('favourites-updated', handleContentChange);
        socket.on('trash-updated', handleContentChange);
        window.addEventListener('trash-updated', handleContentChange);

        return () => {
            socket.off('folder-structure-updated', handleFolderStructure);
            socket.off('file-updated', handleFileUpdated);
            socket.off('favourites-updated', handleContentChange);
            socket.off('trash-updated', handleContentChange);
            window.removeEventListener('trash-updated', handleContentChange);
        };
    }, [socket, selectedPath, onFolderSelect]);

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

    useEffect(() => {
        let isCurrent = true;
        Promise.all([loadFolderContents(""), checkTabVisibility()])
            .finally(() => {
                if (!isCurrent) return;
                onInitialLoadComplete?.();
            });
        return () => { isCurrent = false; };
    }, [privateMode, onInitialLoadComplete]);

    useEffect(() => {
        if (selectedPath && selectedPath !== "" && !SPECIAL_PATHS.has(selectedPath)) {
            const pathParts = selectedPath.split('/').filter(Boolean);
            const newExpanded = new Set(expandedFolders);

            for (let i = 0; i < pathParts.length; i++) {
                const pathToExpand = pathParts.slice(0, i + 1).join('/');
                if (!newExpanded.has(pathToExpand)) {
                    newExpanded.add(pathToExpand);
                    if (!folderContents.has(pathToExpand)) {
                        loadFolderContents(pathToExpand);
                    }
                }
            }

            if (newExpanded.size !== expandedFolders.size) {
                setExpandedFolders(newExpanded);
            }
        }
    }, [selectedPath]);

    const handleFolderStructureUpdate = (payload) => {
        switch (payload.action) {
            case 'rename':
                handleFolderRename(payload.oldPath, payload.newPath, payload.oldName, payload.newName);
                break;
            case 'create':
                const parentPath = payload.newPath ? payload.newPath.split('/').slice(0, -1).join('/') : '';
                loadFolderContents(parentPath);
                break;
            case 'delete':
                const deletedFolders = payload.deletedItems.filter(item => item.type === 'folder');
                if (deletedFolders.length > 0) handleFolderDeletion(payload.path, deletedFolders);
                break;
            default:
                loadFolderContents("");
                break;
        }
    };

    const handleFolderRename = (oldPath, newPath, oldName, newName) => {
        setRootFolders(prev => prev.map(folder => {
            if (folder.path === oldPath) return { ...folder, name: newName, path: newPath };
            return folder;
        }));

        setFolderContents(prev => {
            const newContents = new Map();
            prev.forEach((folders, path) => {
                const updatedFolders = folders.map(folder => {
                    if (folder.path === oldPath) return { ...folder, name: newName, path: newPath };
                    return folder;
                });
                newContents.set(path, updatedFolders);
            });
            return newContents;
        });

        setExpandedFolders(prev => {
            const newExpanded = new Set();
            prev.forEach(path => {
                if (path === oldPath) newExpanded.add(newPath);
                else newExpanded.add(path);
            });
            return newExpanded;
        });
    };

    const handleFolderDeletion = (parentPath, deletedFolders) => {
        const deletedNames = deletedFolders.map(folder => folder.name);

        if (parentPath === '') setRootFolders(prev => prev.filter(folder => !deletedNames.includes(folder.name)));

        setFolderContents(prev => {
            const newContents = new Map(prev);
            if (newContents.has(parentPath)) {
                const updatedFolders = newContents.get(parentPath).filter(
                    folder => !deletedNames.includes(folder.name)
                );
                newContents.set(parentPath, updatedFolders);
            }
            return newContents;
        });

        setExpandedFolders(prev => {
            const newExpanded = new Set();
            prev.forEach(path => {
                const folderName = path.split('/').pop();
                if (!deletedNames.includes(folderName)) newExpanded.add(path);
            });
            return newExpanded;
        });
    };

    const loadFolderContents = async (folderPath) => {
        try {
            const endpoint = privateMode ? "/api/user/private/files" : "/api/files";
            const url = `${endpoint}?path=${encodeURIComponent(folderPath)}`;
            const data = await api.get(url);

            if (folderPath === "") {
                setRootFolders(data.folders || []);
                setLoading(false);
            } else setFolderContents(prev => new Map(prev).set(folderPath, data.folders || []));
        } catch (error) {
            if (folderPath === "") setLoading(false);
        }
    };

    const toggleFolder = async (folderPath) => {
        const isExpanded = expandedFolders.has(folderPath);

        if (isExpanded) {
            const newExpanded = new Set(expandedFolders);
            newExpanded.delete(folderPath);
            setExpandedFolders(newExpanded);
        } else {
            const newExpanded = new Set(expandedFolders);
            newExpanded.add(folderPath);
            setExpandedFolders(newExpanded);

            if (!folderContents.has(folderPath)) await loadFolderContents(folderPath);
        }
    };

    const handleFolderClick = (folder) => {
        onFolderSelect(folder.path);
    };

    const checkTabVisibility = async () => {
        try {
            const check = async (url) => {
                return api.get(url);
            };
            const [favouritesData, sharedData, trashData] = await Promise.all([
                check("/api/user/favourites"),
                check("/api/shares/shared"),
                check("/api/user/trash")
            ]);
            const hasFavourites = favouritesData.success && (
                (favouritesData.files && favouritesData.files.length > 0) ||
                (favouritesData.folders && favouritesData.folders.length > 0)
            );
            const hasShared = sharedData.success && (sharedData.shares || []).length > 0;
            const hasTrash = trashData.success && (trashData.items || []).length > 0;

            setTabVisibility({
                favourites: hasFavourites,
                shared: hasShared,
                trash: hasTrash,
            });
        } catch (error) {
            setTabVisibility({
                favourites: false,
                shared: false,
                trash: false,
            });
        }
    };

    const renderFolder = (folder, level = 0) => {
        const isExpanded = expandedFolders.has(folder.path);
        const isSelected = selectedPath === folder.path;
        const subfolders = folderContents.get(folder.path) || [];

        return (
            <div key={folder.path}>
                <div
                    className={`${styles.folderItem} ${isSelected ? styles.selected : ""}`}
                    style={{ paddingLeft: `${level * 20}px` }}
                >
                    <div className={styles.folderContent}>
                        {folder.hasSubfolders ? (
                            <button
                                className={styles.expandButton}
                                onClick={() => toggleFolder(folder.path)}
                                aria-label={t(isExpanded ? "Collapse folder" : "Expand folder")}
                            >
                                <svg
                                    width="12"
                                    height="12"
                                    viewBox="0 0 12 12"
                                    className={`${styles.arrow} ${isExpanded ? styles.expanded : ""}`}
                                >
                                    <path d="M4 2L8 6L4 10" stroke="currentColor" strokeWidth="1.5" fill="none" />
                                </svg>
                            </button>
                        ) : (
                            <div className={styles.expandButton}></div>
                        )}

                        <div
                            className={styles.folderIcon}
                            onClick={() => handleFolderClick(folder)}
                        >
                            {isExpanded ? <FolderOpen size={16} /> : <FolderClosed size={16} />}
                        </div>

                        <span
                            className={styles.folderName}
                            onClick={() => handleFolderClick(folder)}
                            title={folder.name}
                        >
                            {folder.name}
                        </span>
                    </div>
                </div>

                {isExpanded && subfolders.length > 0 && (
                    <div className={styles.subfolders}>
                        {subfolders.map(subfolder => renderFolder(subfolder, level + 1))}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className={styles.folderTree}>
            {showLoadingOverlay && <SoftLoading active={loading} />}
            <div className={styles.header}>
                <div
                    className={`${styles.rootFolder} ${!privateMode && selectedPath === "" ? styles.selected : ""}`}
                    onClick={() => onFolderSelect("")}
                >
                    <div className={styles.folderIcon}>
                        <Save size={20} />
                    </div>
                    <span>{t("This Disk")}</span>
                </div>

                <div className={`${styles.specialItem} ${selectedPath === 'private' || (privateMode && selectedPath === '') ? styles.selected : ''}`} onClick={() => onOpenPrivate?.()}>
                    <span className={styles.folderIcon}><LockKeyhole size={18} /></span>
                    <span>{t("Private Disk")}</span>
                </div>

                {tabVisibility.favourites && (
                    <div
                        className={`${styles.specialItem} ${selectedPath === 'favourites' ? styles.selected : ''}`}
                        onClick={() => onFolderSelect('favourites')}
                    >
                        <span className={styles.folderIcon}><Star size={20} fill="currentColor" /></span>
                        <span>{t("Favourites")}</span>
                    </div>
                )}

                {tabVisibility.shared && (
                    <div
                        className={`${styles.specialItem} ${selectedPath === 'shared' ? styles.selected : ''}`}
                        onClick={() => onOpenShared ? onOpenShared() : onFolderSelect('')}
                    >
                        <span className={styles.folderIcon}><Share2 size={18} /></span>
                        <span>{t("Shared")}</span>
                    </div>
                )}

                {tabVisibility.trash && (
                    <div
                        className={`${styles.specialItem} ${selectedPath === 'trash' ? styles.selected : ''}`}
                        onClick={() => onOpenTrash?.()}
                    >
                        <span className={styles.folderIcon}><Trash2 size={18} /></span>
                        <span>{t("Bin")}</span>
                    </div>
                )}
            </div>

            <div className={styles.folders}>
                {rootFolders.map(folder => renderFolder(folder))}
            </div>
        </div>
    );
}
