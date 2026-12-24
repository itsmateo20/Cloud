// app/page.js
"use client";

import style from "@/public/styles/main.module.css";

import { useAuth } from "@/context/AuthProvider";
import { useLanguage } from "@/context/LanguageProvider";
import { io } from "socket.io-client";

import { useEffect, useState, useRef, useCallback } from "react";
import Image from "next/image";

import Layout from "@/components/Layout";
import { useToast } from '@/components/app/ToastProvider';
import FilePropertiesModal from '@/components/app/FilePropertiesModal';
import NewItemModal from '@/components/app/NewItemModal';
import FolderTree from "@/components/app/FolderTree";
import FileList from "@/components/app/FileList";
import Controls from "@/components/app/Controls";
import Settings from "@/components/app/Settings";
import Shared from "@/components/app/Shared";
import TrashView from "@/components/app/TrashView";
import PrivateDisk from "@/components/app/PrivateDisk";
import AdminUsersPanel from "@/components/app/AdminUsersPanel";
import StorageRootErrorScreen from "@/components/app/StorageRootErrorScreen";
import SoftLoading from "@/components/SoftLoading";
import Loading from "@/components/Loading";

import { downloadFile, downloadFolder, downloadMultipleFiles, downloadPrivateFile } from "@/utils/downloadUtils";
import { api } from "@/utils/api";
import { appendMetadataToFormData } from "@/utils/fileMetadata.client";
import { normalizeRelativeUploadPath } from "@/utils/uploadPath";
import { uploadFile as uploadLargeFile } from "@/utils/uploadUtils";
import { useIsMobile } from "@/utils/useIsMobile";
import { withBasePath } from "@/lib/basePath";

import { Resizable } from "re-resizable";
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Download,
  EllipsisVertical,
  FileSpreadsheet,
  FileText,
  Folder,
  HardDrive,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  List,
  LockKeyhole,
  Music,
  Paperclip,
  Plus,
  Share2,
  Star,
  Trash2,
  Video,
  X,
  XCircle
} from "lucide-react";
import ConfirmModal from '@/components/app/ConfirmModal';
import fileListStyles from '@/components/app/FileList.module.css';
import { useModalEscape } from '@/components/app/useModalEscape';

const normalizeUploadSelection = (files) => {
  if (!files) return [];

  if (Array.isArray(files)) {
    return files.filter(Boolean);
  }

  if (typeof File !== 'undefined' && files instanceof File) {
    return [files];
  }

  if (typeof files === 'object' && typeof files.length === 'number' && typeof files !== 'string') {
    return Array.from(files).filter(Boolean);
  }

  return [files].filter(Boolean);
};

const getUploadFileKey = (file) => {
  const relativePath = normalizeRelativeUploadPath(file?.webkitRelativePath || file?.__relativePath || file?.relativePath || '');
  if (relativePath) return relativePath;

  return [
    file?.name || '',
    file?.size ?? '',
    file?.lastModified ?? '',
    file?.type || ''
  ].join('::');
};

const dedupeUploadSelection = (files) => {
  const normalizedFiles = normalizeUploadSelection(files);
  const seen = new Set();
  const uniqueFiles = [];

  for (const file of normalizedFiles) {
    const key = getUploadFileKey(file);
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueFiles.push(file);
  }

  return uniqueFiles;
};

const createUploadId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
};

const resolveThumbnailSizeParam = (resolution) => {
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

let socket;

export default function Page() {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  const fileListRef = useRef(null);
  const sharedAccessRef = useRef(null);
  const privateDiskRef = useRef(null);
  const toast = useToast();
  const [mobileNotificationOpen, setMobileNotificationOpen] = useState(false);

  const [currentPath, setCurrentPath] = useState(undefined);
  const [selectedItems, setSelectedItems] = useState([]);
  const [sortBy, setSortBy] = useState("name");
  const [desktopViewMode, setDesktopViewMode] = useState("details");
  const [mobileViewMode, setMobileViewMode] = useState("list");
  const [sharedAccessViewMode, setSharedAccessViewMode] = useState("grid");
  const [thumbnailResolution, setThumbnailResolution] = useState("medium");
  const [favourites, setFavourites] = useState({ files: [], folders: [] });
  const [trashItemCount, setTrashItemCount] = useState(0);
  const [storageInfo, setStorageInfo] = useState({ totalSize: 0, totalFiles: 0 });
  const [storageLoading, setStorageLoading] = useState(false);
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [sortMenuPosition, setSortMenuPosition] = useState({ top: 0, left: 12 });
  const [showSortOptionsMenu, setShowSortOptionsMenu] = useState(false);
  const [sortMenuSwipePosition, setSortMenuSwipePosition] = useState(0);
  const [isSwipingSort, setIsSwipingSort] = useState(false);
  const [sortMenuInitialY, setSortMenuInitialY] = useState(0);
  const [sortMenuTransitionMs, setSortMenuTransitionMs] = useState(200);
  const sortTouchLastYRef = useRef(0);
  const sortTouchLastTimeRef = useRef(0);
  const sortTouchVelocityRef = useRef(0);
  const [showNewFolderPopup, setShowNewFolderPopup] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [confirmState, setConfirmState] = useState({ open: false, title: '', message: '', action: '' });
  const [sharedQrModal, setSharedQrModal] = useState({ open: false, type: 'download', qrCode: null, items: [], loading: false });
  useModalEscape(sharedQrModal.open, () => setSharedQrModal({ open: false, type: 'download', qrCode: null, items: [], loading: false }));
  const [showSettings, setShowSettings] = useState(false);
  const [settingsInitialSection, setSettingsInitialSection] = useState('profile');
  const [showShares, setShowShares] = useState(false);
  const [showSharedWithYou, setShowSharedWithYou] = useState(false);
  const [sharedSubtab, setSharedSubtab] = useState("to");
  const [showTrash, setShowTrash] = useState(false);
  const [showPrivate, setShowPrivate] = useState(false);
  const [privateUnlocked, setPrivateUnlocked] = useState(false);
  const [privatePath, setPrivatePath] = useState('');

  const lockPrivateDisk = useCallback(() => {
    fetch(withBasePath('/api/user/private'), {
      method: 'DELETE',
      credentials: 'same-origin',
      keepalive: true
    }).catch(() => { });
    setShowPrivate(false);
    setPrivateUnlocked(false);
    setPrivatePath('');
  }, []);

  useEffect(() => {
    if (!showPrivate) return;

    const lockPrivateDiskOnExit = () => lockPrivateDisk();
    window.addEventListener('pagehide', lockPrivateDiskOnExit);
    return () => window.removeEventListener('pagehide', lockPrivateDiskOnExit);
  }, [showPrivate, lockPrivateDisk]);
  const [trashEnabled, setTrashEnabled] = useState(true);
  const [showAdminUsers, setShowAdminUsers] = useState(false);
  const [adminPanelOpenToken, setAdminPanelOpenToken] = useState(0);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [menuLayoutStyle, setMenuLayoutStyle] = useState("compact-rail");
  const [folderNavigationTarget, setFolderNavigationTarget] = useState(null);
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('cloud-sidebar-width');
      return saved ? parseInt(saved) : 300;
    }
    return 300;
  });
  const [controlsDisabled, setControlsDisabled] = useState(false);
  const [sharedAccessSelectedItems, setSharedAccessSelectedItems] = useState([]);
  const [sharedAccessReady, setSharedAccessReady] = useState(false);

  const [isGlobalDragOver, setIsGlobalDragOver] = useState(false);
  const [isDragInvalid, setIsDragInvalid] = useState(false);
  const dragCounterRef = useRef(0);
  const [propertiesState, setPropertiesState] = useState({ open: false, items: [] });
  const [showPageLoading, setShowPageLoading] = useState(true);
  const [fadeOutPageLoading, setFadeOutPageLoading] = useState(false);
  const [storageRootChecked, setStorageRootChecked] = useState(false);
  const [storageRootError, setStorageRootError] = useState(null);
  const [folderTreeInitialLoadComplete, setFolderTreeInitialLoadComplete] = useState(false);
  const [fileListInitialLoadComplete, setFileListInitialLoadComplete] = useState(false);
  const [mobileInitialDataChecked, setMobileInitialDataChecked] = useState(false);
  const historyInitializedRef = useRef(false);
  const skipInitialHistorySyncRef = useRef(true);
  const lastHistoryViewRef = useRef(null);
  const markFolderTreeInitialLoadComplete = useCallback(() => setFolderTreeInitialLoadComplete(true), []);
  const markFileListInitialLoadComplete = useCallback(() => setFileListInitialLoadComplete(true), []);

  const isMobile = useIsMobile();
  const desktopFileListRequired = isMobile === false && (
    showPrivate
      ? privateUnlocked
      : !showSettings && !showSharedWithYou && !showTrash && !showShares && !showAdminUsers
  );
  const latestNotification = toast.toasts[toast.toasts.length - 1];

  const currentViewState = {
    version: 1,
    currentPath,
    showSettings,
    settingsInitialSection,
    showShares,
    showSharedWithYou,
    sharedSubtab,
    showTrash,
    showPrivate,
    privatePath,
    showAdminUsers
  };

  const applyViewState = (viewState) => {
    setCurrentPath(viewState.currentPath);
    setShowSettings(viewState.showSettings);
    setSettingsInitialSection(viewState.settingsInitialSection);
    setShowShares(viewState.showShares);
    setShowSharedWithYou(viewState.showSharedWithYou);
    setSharedSubtab(viewState.sharedSubtab);
    setShowTrash(viewState.showTrash);
    setShowPrivate(viewState.showPrivate);
    setPrivatePath(viewState.privatePath);
    setPrivateUnlocked((unlocked) => viewState.showPrivate && unlocked);
    setShowAdminUsers(viewState.showAdminUsers);
    if (viewState.showAdminUsers) {
      setAdminPanelOpenToken((value) => value + 1);
    }
  };

  const readHistoryViewState = (state) => {
    const viewState = state?.cloudViewState;
    if (
      !viewState ||
      viewState.version !== 1 ||
      (viewState.currentPath !== undefined && typeof viewState.currentPath !== 'string') ||
      typeof viewState.showSettings !== 'boolean' ||
      typeof viewState.settingsInitialSection !== 'string' ||
      typeof viewState.showShares !== 'boolean' ||
      typeof viewState.showSharedWithYou !== 'boolean' ||
      !['to', 'by', 'access'].includes(viewState.sharedSubtab) ||
      typeof viewState.showTrash !== 'boolean' ||
      typeof viewState.showPrivate !== 'boolean' ||
      typeof viewState.privatePath !== 'string' ||
      typeof viewState.showAdminUsers !== 'boolean'
    ) {
      return null;
    }
    return viewState;
  };

  const writeHistoryViewState = (viewState, method) => {
    window.history[method](
      { ...(window.history.state || {}), cloudViewState: viewState },
      '',
      window.location.href
    );
    lastHistoryViewRef.current = viewState;
  };

  useEffect(() => {
    if (isMobile === null) return;

    if (!historyInitializedRef.current) {
      const savedViewState = readHistoryViewState(window.history.state);
      if (savedViewState) {
        const restoredViewState = isMobile === false
          && savedViewState.currentPath === undefined
          && !savedViewState.showSettings
          && !savedViewState.showSharedWithYou
          && !savedViewState.showTrash
          && !savedViewState.showPrivate
          && !savedViewState.showShares
          && !savedViewState.showAdminUsers
          ? { ...savedViewState, currentPath: "" }
          : savedViewState;
        lastHistoryViewRef.current = restoredViewState;
        applyViewState(restoredViewState);
        if (restoredViewState !== savedViewState) writeHistoryViewState(restoredViewState, "replaceState");
      } else {
        const initialViewState = {
          ...currentViewState,
          currentPath: isMobile ? undefined : ''
        };
        writeHistoryViewState(initialViewState, 'replaceState');
        setCurrentPath(initialViewState.currentPath);
      }
      historyInitializedRef.current = true;
    }

    const handlePopState = (event) => {
      const viewState = readHistoryViewState(event.state);
      if (!viewState) return;
      lastHistoryViewRef.current = viewState;
      applyViewState(viewState);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isMobile]);

  useEffect(() => {
    if (!historyInitializedRef.current) return;
    if (skipInitialHistorySyncRef.current) {
      skipInitialHistorySyncRef.current = false;
      return;
    }

    const previousViewState = lastHistoryViewRef.current;
    const hasViewChanged = !previousViewState ||
      Object.keys(currentViewState).some((key) => currentViewState[key] !== previousViewState[key]);
    if (hasViewChanged) {
      writeHistoryViewState(currentViewState, 'pushState');
    }
  }, [
    currentPath,
    showSettings,
    settingsInitialSection,
    showShares,
    showSharedWithYou,
    sharedSubtab,
    showTrash,
    showPrivate,
    privatePath,
    showAdminUsers
  ]);

  useEffect(() => {
    if (!latestNotification) setMobileNotificationOpen(false);
  }, [latestNotification]);

  const NotificationIcon = latestNotification?.type === 'success'
    ? CheckCircle2
    : latestNotification?.type === 'error'
      ? XCircle
      : latestNotification?.type === 'warning'
        ? AlertTriangle
        : Info;

  const viewMode = isMobile ? mobileViewMode : desktopViewMode;
  const sharedAccessActive = showSharedWithYou && sharedSubtab === 'access';
  const effectiveTrashEnabled = sharedAccessActive ? false : trashEnabled;
  const sharedViewsHideDetails = showSharedWithYou && sharedSubtab !== 'by';
  const activeSelection = sharedAccessActive ? sharedAccessSelectedItems : selectedItems;
  const sharedToYouDownloadActive = showSharedWithYou && sharedSubtab === 'to' && activeSelection.length > 0;
  const specialControlsDisabled = Boolean(
    showSettings || showShares || showAdminUsers || showTrash ||
    (showSharedWithYou && !sharedAccessActive) ||
    (sharedAccessActive && !sharedAccessReady) ||
    currentPath === 'favourites' ||
    (showPrivate && !privateUnlocked)
  );
  const specialMenuActive = Boolean(
    showSettings || showShares || showSharedWithYou || showAdminUsers || showTrash || currentPath === 'favourites'
  );
  const slideAwayNavigation = specialMenuActive && menuLayoutStyle === "slide-away";
  const compactNavigationRail = specialMenuActive && menuLayoutStyle === "compact-rail";
  const mobileSelectionActive = Boolean(isMobile && !specialControlsDisabled && activeSelection && activeSelection.length > 0);
  const selectedTotalSize = (activeSelection || []).reduce((total, item) => total + (Number(item?.size) || 0), 0);
  const selectedFavouritedCount = (activeSelection || []).filter((item) => Boolean(item?.isFavourited)).length;
  const selectedUnfavouritedCount = Math.max(0, (activeSelection?.length || 0) - selectedFavouritedCount);
  const mobileShouldUnfavorite = activeSelection.length > 0 && selectedUnfavouritedCount === 0;
  const mobileFavoriteActionLabel = mobileShouldUnfavorite ? 'Unfavourite' : 'Favourite';
  const mobileInSpecialPage = Boolean(showSettings || showShares || showSharedWithYou || showAdminUsers || showTrash || (showPrivate && !privateUnlocked));
  const mobileHidePath = Boolean(mobileInSpecialPage || currentPath === 'favourites');
  const mobilePageTitle = showSettings
    ? t('Settings')
    : showShares
      ? t('Shared')
      : showSharedWithYou
        ? t('Shared')
        : showTrash
          ? t('Bin')
          : showPrivate
            ? t('Private Storage')
            : showAdminUsers
              ? 'Admin Panel'
              : (currentPath === '' ? 'Main Storage' : currentPath === 'favourites' ? 'Favourites' : currentPath?.split('/').pop() || 'Files');

  const handleStorageRootError = useCallback((error) => {
    if (!error) {
      setStorageRootError(null);
      return;
    }

    setStorageRootError({
      code: error.code || 'storage_root_unavailable',
      message: error.message || 'The upload folder configured in your .env file could not be loaded.'
    });
  }, []);

  const initialDataChecksComplete = mobileInitialDataChecked ||
    (folderTreeInitialLoadComplete && (!desktopFileListRequired || fileListInitialLoadComplete));
  const startupChecksPending = [
    loading && 'authentication session',
    !settingsLoaded && 'user settings',
    !storageRootChecked && 'storage root',
    isMobile === null && 'device detection',
    isMobile === true && !mobileInitialDataChecked && 'mobile favourites/trash',
    isMobile === false && !folderTreeInitialLoadComplete && 'sidebar favourites/shares/trash',
    desktopFileListRequired && !fileListInitialLoadComplete && 'main file list',
  ].filter(Boolean);
  const startupDebugMessage = startupChecksPending.join(', ') || 'finishing touches';

  useEffect(() => {
    if (loading || !settingsLoaded || !storageRootChecked || !initialDataChecksComplete) {
      setShowPageLoading(true);
      setFadeOutPageLoading(false);
      return;
    }

    setFadeOutPageLoading(true);
    const timer = setTimeout(() => {
      setShowPageLoading(false);
    }, 420);

    return () => clearTimeout(timer);
  }, [loading, settingsLoaded, storageRootChecked, initialDataChecksComplete]);

  useEffect(() => {
    const checkStorageRoot = async () => {
      if (loading || !settingsLoaded || !user?.id) {
        setStorageRootChecked(false);
        setStorageRootError(null);
        return;
      }

      setStorageRootChecked(false);

      try {
        const response = await api.get('/api/storage/check');

        if (!response?.success && response?.code !== 'unauthorized') {
          setStorageRootError({
            code: response?.code || 'storage_root_unavailable',
            message: response?.message || response?.error || 'The upload folder configured in your .env file could not be loaded.'
          });
        } else {
          setStorageRootError(null);
        }
      } catch (error) {
        setStorageRootError({
          code: error?.code || 'storage_root_unavailable',
          message: error?.message || 'The upload folder configured in your .env file could not be loaded.'
        });
      } finally {
        setStorageRootChecked(true);
      }
    };

    checkStorageRoot();
  }, [loading, settingsLoaded, user?.id]);

  useEffect(() => {
    const loadSettings = async () => {
      let settings = null;

      if (user && !loading) {
        try {
          const response = await api.get('/api/user/settings');
          if (response.success && response.settings) {
            settings = response.settings;
            setTrashEnabled(response.settings.trashEnabled !== false);
            setMenuLayoutStyle(response.settings.menuLayoutStyle || "compact-rail");
          }
        } catch (error) {
          console.error('Failed to load settings from API:', error);
        }
      }

      let savedTheme = settings?.theme;
      if (!savedTheme && typeof window !== 'undefined') {
        savedTheme = localStorage.getItem('cloud-theme') || 'device';
      }

      if (savedTheme) {
        const html = document.documentElement;

        html.removeAttribute('data-theme');
        html.removeAttribute('data-color-scheme');

        switch (savedTheme) {
          case 'light':
            html.setAttribute('data-color-scheme', 'light');
            break;
          case 'dark':
            html.setAttribute('data-color-scheme', 'dark');
            break;
          case 'high-contrast':
            html.setAttribute('data-theme', 'high-contrast');
            break;
          case 'device':
          default:

            break;
        }
      }

      if (settings) {
        setDesktopViewMode(settings.defaultView);
        setSortBy(settings.defaultSort);
        setThumbnailResolution(settings.thumbnailResolution || 'medium');
      } else if (typeof window !== 'undefined') {

        const savedView = localStorage.getItem('cloud-default-view') || 'details';
        const savedSort = localStorage.getItem('cloud-default-sort') || 'name';
        const savedThumbnailResolution = localStorage.getItem('cloud-thumbnail-resolution') || 'medium';
        setMenuLayoutStyle(localStorage.getItem('cloud-menu-layout-style') || "compact-rail");
        setDesktopViewMode(savedView);
        setSortBy(savedSort);
        setThumbnailResolution(savedThumbnailResolution);
      }

    };

    if (!loading) {
      loadSettings()
        .catch((error) => console.error('Failed to load settings:', error))
        .finally(() => setSettingsLoaded(true));
    }
  }, [user, loading]);

  useEffect(() => {
    if (!socket) socket = io({ path: `${withBasePath('/socket.io')}/` });

    if (isMobile === null) return;

    if (isMobile && user) {
      loadStorageInfo();
      Promise.all([loadFavourites(), loadTrashVisibility()])
        .finally(() => setMobileInitialDataChecked(true));
    }
  }, [isMobile, user]);

  useEffect(() => {
    if (!socket) return;

    const debounceMap = new Map();

    const schedule = (key, fn, wait = 160) => {
      if (debounceMap.get(key)) clearTimeout(debounceMap.get(key));
      const t = setTimeout(() => { fn(); debounceMap.delete(key); }, wait);
      debounceMap.set(key, t);
    };

    const handleFileUpdated = (payload) => {
      if (!fileListRef.current) return;
      const current = currentPath || '';
      switch (payload.action) {
        case 'rename':
        case 'delete':
        case 'create':
        case 'upload':
        case 'refresh':
        default:
          if ((payload.path || '') === current) {
            schedule('refresh-current', () => fileListRef.current?.refresh?.());
          }
          break;
      }
    };

    const handleFolderStructure = (payload) => {
      if (!fileListRef.current) return;
      if (payload?.path === currentPath || payload?.oldPath?.startsWith(currentPath || '') || payload?.newPath?.startsWith(currentPath || '')) {
        schedule('refresh-structure', () => fileListRef.current?.refresh?.());
      } else if (currentPath === '' && (payload?.path === '' || !payload?.path)) {
        schedule('refresh-root', () => fileListRef.current?.refresh?.());
      }
    };

    if (user?.id) {
      try { socket.emit('register-user', { userId: user.id }); } catch { }
    }

    const handleConnect = () => {
      try {
        if (user?.id) socket.emit('register-user', { userId: user.id });
      } catch { }
    };
    socket.on('connect', handleConnect);

    socket.on('file-updated', handleFileUpdated);
    socket.on('folder-structure-updated', handleFolderStructure);
    socket.on('favourites-updated', async (payload) => {
      if (payload && user?.id && payload.userId && payload.userId !== user.id) return;
      try {
        const response = await api.get('/api/user/favourites');
        if (response.success) {
          setFavourites({ files: response.files || [], folders: response.folders || [] });
          const hasAny = (response.files && response.files.length > 0) || (response.folders && response.folders.length > 0);
          if (!hasAny && currentPath === 'favourites') setCurrentPath('');
        }
      } catch { }
    });
    const handleTrashUpdated = () => loadTrashVisibility();
    socket.on('trash-updated', handleTrashUpdated);

    const handleAuthTokenRecheck = async () => {
      try {
        const sessionCheck = await api.post('/api/auth/session');
        if (!sessionCheck?.success && sessionCheck?.code === 'token_revoked') {
          window.location.href = withBasePath('/logged-out?reason=remote');
        }
      } catch { }
    };
    socket.on('auth-token-recheck', handleAuthTokenRecheck);

    return () => {
      socket.off('folder-structure-updated', handleFolderStructure);
      socket.off('favourites-updated');
      socket.off('trash-updated', handleTrashUpdated);
      socket.off('file-updated', handleFileUpdated);
      socket.off('auth-token-recheck', handleAuthTokenRecheck);
      socket.off('connect', handleConnect);
      debounceMap.forEach(t => clearTimeout(t));
    };
  }, [currentPath, user]);

  useEffect(() => {
    if (!showSortMenu) return;

    const closeSortMenu = () => setShowSortMenu(false);
    window.addEventListener('resize', closeSortMenu);
    window.addEventListener('scroll', closeSortMenu, true);

    return () => {
      window.removeEventListener('resize', closeSortMenu);
      window.removeEventListener('scroll', closeSortMenu, true);
    };
  }, [showSortMenu]);

  useEffect(() => {
    return () => {
      if (socket) {
        socket.disconnect();
        socket = null;
      }
    };
  }, []);

  const loadFavourites = async () => {
    try {
      const response = await api.get('/api/user/favourites');
      if (response.success) {
        setFavourites({
          files: response.files || [],
          folders: response.folders || []
        });
      }
    } catch (error) {
    }
  };

  const loadTrashVisibility = async () => {
    try {
      const response = await api.get('/api/user/trash');
      setTrashItemCount(response?.success ? (response.items || []).length : 0);
    } catch {
      setTrashItemCount(0);
    }
  };

  const loadStorageInfo = async () => {
    try {
      setStorageLoading(true);
      const response = await api.get('/api/user/storage-info');
      if (response.success) {
        setStorageInfo({
          totalSize: response.totalSize || 0,
          totalFiles: response.totalFiles || 0
        });
      }
    } catch (error) {
      setStorageInfo({
        totalSize: 0,
        totalFiles: 0
      });
    } finally {
      setStorageLoading(false);
    }
  };

  const handleFavoriteClick = (item) => {
    if (item.type === 'folder') {
      const pathParts = item.path.split('/');
      const parentPath = pathParts.slice(0, -1).join('/');
      setCurrentPath(parentPath);
    } else {
      const pathParts = item.path.split('/');
      const parentPath = pathParts.slice(0, -1).join('/');
      setCurrentPath(parentPath);
    }
  };

  const FavoriteFileItem = ({ file, onFavoriteClick }) => {
    const [imageLoading, setImageLoading] = useState(false);
    const [thumbError, setThumbError] = useState(false);
    const thumbnail = getFileThumbnail(file);
    const ext = file.name.split('.').pop()?.toLowerCase();
    const isGif = ext === 'gif';

    useEffect(() => {
      if (thumbnail) {
        setImageLoading(true);
        setThumbError(false);
      }
    }, [thumbnail]);

    return (
      <div
        className={style.favouriteItem}
        onClick={() => onFavoriteClick(file)}
      >
        <div className={style.favouriteMediaContainer}>
          {thumbnail && (
            <div className={style.thumbnailLoading}>
              <SoftLoading active={imageLoading} />
            </div>
          )}
          {thumbnail && !thumbError ? (
            isGif ? (
              <img
                src={thumbnail}
                alt={file.name}
                className={`${style.favouriteThumbnail} ${style.animatedThumbnail}`}
                onLoad={() => setImageLoading(false)}
                onError={() => {
                  setImageLoading(false);
                  setThumbError(true);
                }}
              />
            ) : (
              <img
                src={thumbnail}
                alt={file.name}
                className={style.favouriteThumbnail}
                onLoad={() => setImageLoading(false)}
                onError={() => {
                  setImageLoading(false);
                  setThumbError(true);
                }}
              />
            )
          ) : null}
          <div
            className={style.favouriteIcon}
            style={{ display: thumbnail && !thumbError ? 'none' : 'flex' }}
          >
            {getFileIcon(file.name)}
          </div>
          <div className={style.favouriteInfo}>
            <span className={style.favouriteName}>{file.name}</span>
            <span className={style.favouriteFolderName}>
              {file.path.split('/').slice(0, -1).join('/') || 'Root'}
            </span>
          </div>
        </div>
      </div>
    );
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (filename) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
      case 'bmp':
      case 'webp':
        return <ImageIcon size={22} />;
      case 'pdf':
        return <FileText size={22} />;
      case 'doc':
      case 'docx':
        return <FileText size={22} />;
      case 'xls':
      case 'xlsx':
        return <FileSpreadsheet size={22} />;
      case 'txt':
        return <FileText size={22} />;
      case 'zip':
      case 'rar':
        return <Archive size={22} />;
      case 'mp4':
      case 'avi':
      case 'mov':
      case 'webm':
      case 'mkv':
        return <Video size={22} />;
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
        return <Music size={22} />;
      case 'nef':
      case 'cr2':
      case 'arw':
      case 'dng':
      case 'raf':
      case 'rw2':
      case 'orf':
      case 'srw':
      case 'pef':
      case 'x3f':
      case '3fr':
      case 'erf':
      case 'sr2':
      case 'kdc':
      case 'mef':
      case 'mos':
      case 'bay':
      case 'rwl':
      case 'raw':
        return <Camera size={22} />;
      default:
        return <Paperclip size={22} />;
    }
  };

  const getFileThumbnail = (file) => {
    if (!file || !file.name) return null;
    const normalizedPath = String(file.path || '')
      .replace(/\\/g, '/')
      .replace(/^\/+/, '')
      .replace(/^uploads\/\d+\//, '');
    if (!normalizedPath) return null;

    const thumbnailSize = resolveThumbnailSizeParam(thumbnailResolution);

    const ext = file.name.split('.').pop()?.toLowerCase();
    const isImage = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(ext);
    const isVideo = ['mp4', 'avi', 'mov', 'webm', 'mkv', 'wmv'].includes(ext);

    if (isImage) {
      const thumbnailUrl = withBasePath(`/api/files/thumbnail?path=${encodeURIComponent(normalizedPath)}&size=${thumbnailSize}`);
      return thumbnailUrl;
    }

    if (isVideo) {
      const thumbnailUrl = withBasePath(`/api/files/video-thumbnail?path=${encodeURIComponent(normalizedPath)}&size=${thumbnailSize}`);
      return thumbnailUrl;
    }

    return null;
  };

  const getBreadcrumbs = () => {
    const activePath = showPrivate ? privatePath : currentPath;
    const rootName = showPrivate ? t('Private Storage') : t('Main Storage');
    if (activePath === 'favourites') return [{ name: t('Favourites'), path: 'favourites' }];
    if (activePath === '' || activePath === undefined) return [{ name: rootName, path: '' }];

    const parts = activePath.split('/').filter(Boolean);
    const breadcrumbs = [{ name: rootName, path: '' }];

    let currentBreadcrumbPath = '';
    for (const part of parts) {
      currentBreadcrumbPath += (currentBreadcrumbPath ? '/' : '') + part;
      breadcrumbs.push({ name: part, path: currentBreadcrumbPath });
    }

    if (breadcrumbs.length > 5) {
      return breadcrumbs.slice(-5);
    }

    return breadcrumbs;
  };

  const navigateToBreadcrumb = (breadcrumbPath) => {
    if (showPrivate) setPrivatePath(breadcrumbPath);
    else setCurrentPath(breadcrumbPath);
  };

  const navigateToFolder = (folderPath) => {
    if (folderPath === currentPath) return;
    setCurrentPath(folderPath);
  };

  const handleFolderSelect = (folderPath) => {
    if (showPrivate) {
      lockPrivateDisk();
    }
    setCurrentPath(folderPath || '');
    setShowSettings(false);
    setShowShares(false);
    setShowSharedWithYou(false);
    setShowAdminUsers(false);
    setShowTrash(false);
    setShowPrivate(false);
    setShowSortMenu(false);
    setShowSortOptionsMenu(false);
    setSelectedItems([]);
    setPropertiesState({ open: false, items: [] });
    setControlsDisabled(false);
    fileListRef.current?.closeMenus?.();
    fileListRef.current?.closeShareManager?.();
  };

  const handleOpenShares = useCallback(() => {
    lockPrivateDisk();
    setShowSettings(false);
    setShowShares(false);
    setShowSharedWithYou(false);
    setSharedSubtab("by");
    setShowSharedWithYou(true);
    setShowAdminUsers(false);
    setCurrentPath('');
  }, [lockPrivateDisk]);

  const handleOpenShared = useCallback(() => {
    lockPrivateDisk();
    setShowSettings(false);
    setShowShares(false);
    setSharedSubtab("to");
    setShowSharedWithYou(true);
    setShowAdminUsers(false);
    setCurrentPath('shared');
    fileListRef.current?.closeShareManager?.();
  }, [lockPrivateDisk]);

  const handleOpenTrash = useCallback(() => {
    lockPrivateDisk();
    setShowSettings(false);
    setShowShares(false);
    setShowSharedWithYou(false);
    setShowAdminUsers(false);
    setShowTrash(true);
    setCurrentPath('trash');
    fileListRef.current?.closeShareManager?.();
  }, [lockPrivateDisk]);

  const handleOpenPrivate = useCallback(() => {
    setShowSettings(false);
    setShowShares(false);
    setShowSharedWithYou(false);
    setShowAdminUsers(false);
    setShowTrash(false);
    setShowPrivate(false);
    setShowPrivate(true);
    setPrivateUnlocked(false);
    setPrivatePath('');
    setCurrentPath('private');
    fileListRef.current?.closeShareManager?.();
  }, []);

  const handleOpenAdminUsers = useCallback(() => {
    lockPrivateDisk();
    setShowSettings(false);
    setShowShares(false);
    setShowSharedWithYou(false);
    setShowTrash(false);
    setShowPrivate(false);
    setShowAdminUsers(true);
    setAdminPanelOpenToken((value) => value + 1);
    setCurrentPath('');
    fileListRef.current?.closeShareManager?.();
  }, [lockPrivateDisk]);

  const handleOpenSettings = useCallback(() => {
    setSettingsInitialSection('profile');
    lockPrivateDisk();
    setShowSettings(true);
    setShowShares(false);
    setShowSharedWithYou(false);
    setShowAdminUsers(false);
    setShowTrash(false);
    setShowPrivate(false);
    setCurrentPath('');
    fileListRef.current?.closeShareManager?.();
  }, [lockPrivateDisk]);

  const handleThemeChange = (newTheme) => {

    const html = document.documentElement;

    html.removeAttribute('data-theme');
    html.removeAttribute('data-color-scheme');

    switch (newTheme) {
      case 'light':
        html.setAttribute('data-color-scheme', 'light');
        break;
      case 'dark':
        html.setAttribute('data-color-scheme', 'dark');
        break;
      case 'high-contrast':
        html.setAttribute('data-theme', 'high-contrast');
        break;
      case 'device':
      default:

        break;
    }
  };

  const handleFolderDoubleClick = (folderPath) => {
    navigateToFolder(folderPath);
  };
  const handleNewFolder = async () => {
    setShowNewFolderPopup(true);
  };

  const createNewFolder = async () => {
    if (!newFolderName.trim()) return;

    try {
      const result = await api.post('/api/files', JSON.stringify({
        action: 'create_folder',
        path: currentPath === 'favourites' ? '' : currentPath,
        name: newFolderName
      }));

      if (result.success) {
        setShowNewFolderPopup(false);
        setNewFolderName('');
        if (fileListRef.current) {
          fileListRef.current.refresh();
        }
        return;
      } else {
        alert(`Folder creation failed: ${result.message}`);
      }

    } catch (error) {
      alert('Folder creation failed: Network error');
    }
  };

  const cancelNewFolder = () => {
    setShowNewFolderPopup(false);
    setNewFolderName('');
  };

  const handleSelectAll = () => {
    if (sharedAccessActive) {
      const count = Number(sharedAccessRef.current?.getSelectableCount?.() || 0);
      if (count > 0 && sharedAccessSelectedItems.length >= count) {
        sharedAccessRef.current?.clearSelection?.();
        return;
      }
      sharedAccessRef.current?.selectAll?.();
      return;
    }
    const totalSelectable = Number(fileListRef.current?.getSelectableCount?.() || 0);
    const allSelected = totalSelectable > 0 && selectedItems.length >= totalSelectable;
    if (allSelected) {
      fileListRef.current?.clearSelection?.();
      setSelectedItems([]);
      return;
    }
    fileListRef.current?.selectAll?.();
  };

  const toggleViewMode = () => {
    if (showSharedWithYou && sharedSubtab === 'access') {
      setSharedAccessViewMode(prevMode => prevMode === 'list' ? 'grid' : 'list');
      return;
    }
    if (isMobile) {
      setMobileViewMode(prevMode => prevMode === 'list' ? 'grid' : 'list');
    } else {
      setDesktopViewMode(prevMode => {

        switch (prevMode) {
          case 'details': return 'list';
          case 'list': return 'largeIcons';
          case 'largeIcons': return 'details';
          default: return 'details';
        }
      });
    }
  };

  const handleOpenSortMenu = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const menuWidth = 220;
    const viewportPadding = 12;
    const left = Math.max(
      viewportPadding,
      Math.min(rect.right - menuWidth - 8, window.innerWidth - menuWidth - viewportPadding)
    );

    setSortMenuPosition({
      top: rect.bottom + 8,
      left
    });
    setShowSortMenu(true);
  };

  const handleSortByOption = (sortOption) => {
    setSortBy(sortOption);
    setShowSortOptionsMenu(false);
    setSortMenuSwipePosition(0);
    setSortMenuTransitionMs(200);
    if (fileListRef.current) {
      fileListRef.current.refresh();
    }
  };

  const handleSortMenuTouchStart = (e) => {
    const touch = e.touches[0];
    setSortMenuInitialY(touch.clientY);
    setIsSwipingSort(true);
    setSortMenuSwipePosition(0);
    sortTouchLastYRef.current = touch.clientY;
    sortTouchLastTimeRef.current = performance.now();
    sortTouchVelocityRef.current = 0;
  };

  const handleSortMenuTouchMove = (e) => {
    if (!isSwipingSort) return;
    const touch = e.touches[0];
    const currentY = touch.clientY;
    const now = performance.now();
    const dt = Math.max(1, now - sortTouchLastTimeRef.current);
    const dy = currentY - sortTouchLastYRef.current;
    sortTouchVelocityRef.current = dy / dt;
    sortTouchLastYRef.current = currentY;
    sortTouchLastTimeRef.current = now;
    const deltaY = currentY - sortMenuInitialY;

    if (deltaY > 0) {
      setSortMenuSwipePosition(deltaY);
    } else {
      setSortMenuSwipePosition(0);
    }
  };

  const handleSortMenuTouchEnd = () => {
    setIsSwipingSort(false);

    const velocity = Math.max(0, sortTouchVelocityRef.current || 0);
    const shouldClose = sortMenuSwipePosition > 100 || velocity > 0.9;
    const duration = Math.max(110, Math.min(280, Math.round(260 - velocity * 140)));
    setSortMenuTransitionMs(duration);

    if (shouldClose) {
      setSortMenuSwipePosition(window.innerHeight);
      setTimeout(() => {
        setShowSortOptionsMenu(false);
        setSortMenuSwipePosition(0);
        setSortMenuInitialY(0);
      }, duration);
    } else {
      setSortMenuSwipePosition(0);
    }
  }; const handleNewFile = async () => {
    const fileName = prompt('Enter file name:', 'New File.txt');

    if (!fileName) return;

    try {
      const result = await api.post('/api/files', JSON.stringify({
        action: 'create_file',
        path: currentPath,
        name: fileName,
        content: ''
      }));

      if (result.success) return
      else alert(`File creation failed: ${result.message}`);

    } catch (error) {
      alert('File creation failed: Network error');
    }
  };

  const handleNewTextFile = async () => {
    const fileName = prompt('Enter text file name:', 'New Document.txt');

    if (!fileName) return;
    const finalName = fileName.endsWith('.txt') ? fileName : fileName + '.txt';

    try {
      const result = await api.post('/api/files', JSON.stringify({
        action: 'create_file',
        path: currentPath,
        name: finalName,
        content: ''
      }));

      if (result.success) return
      else alert(`Text file creation failed: ${result.message}`);

    } catch (error) {
      alert('Text file creation failed: Network error');
    }
  };

  const handleUpload = (files = null) => {
    if (showSharedWithYou && sharedSubtab === 'access') {
      const selection = normalizeUploadSelection(files);
      sharedAccessRef.current?.uploadFiles(selection.length ? selection : null);
      return;
    }
    if (showPrivate) {
      if (privateUnlocked) {
        const selected = normalizeUploadSelection(files);
        if (selected.length) {
          const formData = new FormData();
          formData.append('path', privatePath);
          selected.forEach((file) => formData.append('files', file));
          formData.append('storage', 'private');
          api.upload('/api/files/upload', formData).then((response) => {
            if (response?.success) fileListRef.current?.refresh?.();
            else toast?.addError(response?.message || 'Private upload failed');
          });
        } else {
          const input = document.createElement('input');
          input.type = 'file';
          input.multiple = true;
          input.onchange = (event) => handleUpload(Array.from(event.target.files || []));
          input.click();
        }
        return;
      }
      if (files) {
        privateDiskRef.current?.uploadFiles?.(normalizeUploadSelection(files));
      } else {
        privateDiskRef.current?.openUpload?.();
      }
      return;
    }
    const uploadSelection = normalizeUploadSelection(files);

    if (uploadSelection.length > 0) {

      uploadFiles(uploadSelection).catch((error) => {
        console.error('Upload selection error:', error);
        toast?.addError(`Upload failed: ${error?.message || 'Unknown error'}`);
      });
      return;
    }

    if (typeof document === 'undefined') return;

    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.style.display = 'none';
    document.body.appendChild(input);
    input.onchange = (e) => {
      const fileList = normalizeUploadSelection(e.target.files);
      if (fileList.length > 0) {
        uploadFiles(fileList).catch((error) => {
          console.error('Upload selection error:', error);
          toast?.addError(`Upload failed: ${error?.message || 'Unknown error'}`);
        });
      }
      input.remove();
    };
    input.oncancel = () => input.remove();
    input.click();
  };

  const readDirectoryEntries = async (directoryReader) => {
    const entries = [];
    while (true) {
      const batch = await new Promise((resolve, reject) => {
        directoryReader.readEntries(resolve, reject);
      });
      if (!batch || batch.length === 0) break;
      entries.push(...batch);
    }
    return entries;
  };

  const extractFilesFromHandle = async (handle, prefix = '') => {
    if (!handle) return [];

    if (handle.kind === 'file') {
      const file = await handle.getFile();
      const relativePath = normalizeRelativeUploadPath(`${prefix}${file.name}`);

      try {
        Object.defineProperty(file, '__relativePath', {
          value: relativePath,
          configurable: true,
          writable: true
        });
      } catch {
        file.__relativePath = relativePath;
      }

      return [file];
    }

    if (handle.kind === 'directory') {
      const nextPrefix = `${prefix}${handle.name}/`;
      const nested = [];

      for await (const [, child] of handle.entries()) {
        nested.push(...await extractFilesFromHandle(child, nextPrefix));
      }

      return nested;
    }

    return [];
  };

  const extractFilesFromEntry = async (entry, prefix = '') => {
    if (!entry) return [];

    if (entry.isFile) {
      const file = await new Promise((resolve, reject) => {
        entry.file(resolve, reject);
      });
      const relativePath = normalizeRelativeUploadPath(`${prefix}${file.name}`);
      try {
        Object.defineProperty(file, '__relativePath', {
          value: relativePath,
          configurable: true,
          writable: true
        });
      } catch {
        file.__relativePath = relativePath;
      }
      return [file];
    }

    if (entry.isDirectory) {
      const reader = entry.createReader();
      const children = await readDirectoryEntries(reader);
      const nested = await Promise.all(
        children.map((child) => extractFilesFromEntry(child, `${prefix}${entry.name}/`))
      );
      return nested.flat();
    }

    return [];
  };

  const extractDroppedFiles = async (dataTransfer) => {
    if (!dataTransfer) return [];

    const directFiles = Array.from(dataTransfer.files || []);
    if (directFiles.length > 0) return dedupeUploadSelection(directFiles);

    const items = Array.from(dataTransfer.items || []);
    const itemFileGroups = await Promise.all(items.map(async (item) => {
      try {
        if (typeof item.getAsFileSystemHandle === 'function') {
          const handle = await item.getAsFileSystemHandle();
          if (handle) {
            return await extractFilesFromHandle(handle);
          }
        }

        if (typeof item.webkitGetAsEntry === 'function') {
          const entry = item.webkitGetAsEntry();
          if (entry) {
            return await extractFilesFromEntry(entry);
          }
        }
      } catch {
      }

      return [];
    }));

    const itemFiles = dedupeUploadSelection(itemFileGroups.flat());
    if (itemFiles.length > 0) {
      return itemFiles;
    }

    return dedupeUploadSelection(directFiles);
  };

  const uploadFiles = async (files) => {
    const uploadSelection = normalizeUploadSelection(files);
    if (uploadSelection.length === 0) return;

    const totalFilesCount = uploadSelection.length;
    const totalBytes = uploadSelection.reduce((sum, file) => sum + (file.size || 0), 0);
    let uploadedBytesCommitted = 0;
    const uploadId = createUploadId();
    const abortController = new AbortController();
    const handleUploadCancel = (event) => {
      if (event.detail?.id === uploadId) abortController.abort();
    };
    const throwIfUploadCancelled = () => {
      if (!abortController.signal.aborted) return;
      const error = new Error('Upload cancelled');
      error.name = 'AbortError';
      throw error;
    };
    window.addEventListener('uploadCancel', handleUploadCancel);
    let lastProgressAt = Date.now();
    let lastLoaded = 0;

    const emitUploadProgress = (loaded, total = totalBytes) => {
      const now = Date.now();
      const deltaSeconds = Math.max(0.001, (now - lastProgressAt) / 1000);
      const speed = Math.max(0, (loaded - lastLoaded) / deltaSeconds);
      lastProgressAt = now;
      lastLoaded = loaded;
      window.dispatchEvent(new CustomEvent('uploadProgress', { detail: { id: uploadId, loaded, total, speed } }));
    };

    window.dispatchEvent(new CustomEvent('uploadStart', {
      detail: {
        id: uploadId,
        fileName: totalFilesCount === 1 ? uploadSelection[0].name : `${totalFilesCount} files`,
        fileSize: totalBytes,
        type: totalFilesCount > 1 ? 'multi' : 'file'
      }
    }));
    emitUploadProgress(0, totalBytes);

    try {
      throwIfUploadCancelled();

      const folderStructure = new Map();
      const foldersToCreate = new Set();

      for (const file of uploadSelection) {
        const relativePath = normalizeRelativeUploadPath(file.webkitRelativePath || file.__relativePath || file.relativePath || '');
        if (relativePath) {

          const pathParts = String(relativePath).replace(/\\/g, '/').split('/');
          const fileName = pathParts.pop();
          const folderPath = pathParts.join('/');

          if (folderPath) {

            let currentFolderPath = '';
            for (const part of pathParts) {
              currentFolderPath = currentFolderPath ? `${currentFolderPath}/${part}` : part;
              foldersToCreate.add(currentFolderPath);
            }

            if (!folderStructure.has(folderPath)) {
              folderStructure.set(folderPath, []);
            }
            folderStructure.get(folderPath).push({
              file,
              fileName
            });
          } else {

            if (!folderStructure.has('')) {
              folderStructure.set('', []);
            }
            folderStructure.get('').push({
              file,
              fileName: fileName || file.name
            });
          }
        } else {

          if (!folderStructure.has('')) {
            folderStructure.set('', []);
          }
          folderStructure.get('').push({
            file,
            fileName: file.name
          });
        }
      }

      if (foldersToCreate.size > 0) {
        toast.addInfo(`Creating ${foldersToCreate.size} folder${foldersToCreate.size > 1 ? 's' : ''}...`);

        const sortedFolders = Array.from(foldersToCreate).sort((a, b) => {
          return a.split('/').length - b.split('/').length;
        });

        for (const folderPath of sortedFolders) {
          throwIfUploadCancelled();
          try {
            const folderName = folderPath.split('/').pop();
            const parentPath = folderPath.includes('/') ?
              (currentPath ? `${currentPath}/${folderPath.substring(0, folderPath.lastIndexOf('/'))}` : folderPath.substring(0, folderPath.lastIndexOf('/'))) :
              currentPath;

            const result = await api.post('/api/files/create', {
              name: folderName,
              type: 'folder',
              currentPath: parentPath
            }, { signal: abortController.signal });
            throwIfUploadCancelled();

            if (!result.success && result.code !== 'exists') {
              console.warn(`Failed to create folder ${folderName}: ${result.message}`);
              toast.addError(`Failed to create folder: ${folderName}`);
              window.dispatchEvent(new CustomEvent('uploadComplete', { detail: { id: uploadId, success: false, error: `Failed to create folder: ${folderName}` } }));
              return;
            }
          } catch (error) {
            if (abortController.signal.aborted) throw error;
            console.warn(`Error creating folder ${folderPath}:`, error);
            toast.addError(`Error creating folder: ${folderPath}`);
            window.dispatchEvent(new CustomEvent('uploadComplete', { detail: { id: uploadId, success: false, error: `Error creating folder: ${folderPath}` } }));
            return;
          }
        }

        await new Promise(resolve => setTimeout(resolve, 300));
      }

      let totalUploaded = 0;
      let totalSize = 0;
      uploadSelection.forEach(file => totalSize += file.size);

      const sizeText = totalSize > 1024 * 1024
        ? `${(totalSize / (1024 * 1024)).toFixed(1)}MB`
        : `${(totalSize / 1024).toFixed(1)}KB`;

      toast.addInfo(`Uploading ${uploadSelection.length} file${uploadSelection.length > 1 ? 's' : ''} (${sizeText})...`);

      for (const [folderPath, fileGroup] of folderStructure) {
        throwIfUploadCancelled();
        const targetPath = folderPath
          ? (currentPath ? `${currentPath}/${folderPath}` : folderPath)
          : (currentPath || '');

        const smallFiles = [];

        for (const { file } of fileGroup) {
          throwIfUploadCancelled();
          if (file.size > 8 * 1024 * 1024) {
            const baseBytes = uploadedBytesCommitted;

            const largeResult = await uploadLargeFile(file, targetPath, (uploaded, total) => {
              const currentUploaded = Math.min(baseBytes + uploaded, totalBytes);
              emitUploadProgress(currentUploaded, totalBytes);
            }, abortController.signal);
            throwIfUploadCancelled();

            if (largeResult?.success) {
              totalUploaded += 1;
              uploadedBytesCommitted += file.size;
              emitUploadProgress(uploadedBytesCommitted, totalBytes);
            } else {
              toast.addError(`${largeResult?.error || 'Upload failed'} (${file.name})`);
            }
          } else {
            smallFiles.push(file);
          }
        }

        if (smallFiles.length > 0) {
          const formData = new FormData();
          formData.append('path', targetPath);

          for (const file of smallFiles) {
            formData.append('files', file);
          }

          appendMetadataToFormData(formData, smallFiles);

          try {
            const result = await api.upload('/api/files/upload', formData, { signal: abortController.signal });
            throwIfUploadCancelled();

            if (result.success) {
              totalUploaded += smallFiles.length;
              uploadedBytesCommitted += smallFiles.reduce((sum, file) => sum + (file.size || 0), 0);
              emitUploadProgress(uploadedBytesCommitted, totalBytes);
            } else {
              let errorMsg = 'Upload failed';
              switch (result.code) {
                case 'no_files':
                  errorMsg = 'No files selected for upload';
                  break;
                case 'directory_error':
                  errorMsg = `Directory access error: ${result.message}`;
                  break;
                case 'upload_failed':
                  errorMsg = `Upload failed: ${result.message}`;
                  break;
                case 'network_error':
                  errorMsg = 'Network error occurred during upload';
                  break;
                case 'folder_auth_failed':
                  errorMsg = 'Permission denied for current folder';
                  break;
                case 'explorer_invalid_path':
                  errorMsg = 'Invalid file path detected';
                  break;
                default:
                  errorMsg = result.message || 'Unknown upload error';
              }
              toast.addError(`${errorMsg} (folder: ${folderPath || 'current folder'})`);
            }
          } catch (error) {
            if (abortController.signal.aborted) throw error;
            console.error('Upload error:', error);
            toast.addError(`Network error uploading to folder: ${folderPath || 'current folder'}`);
          }
        }
      }

      if (totalUploaded > 0) {
        toast.addSuccess(`Uploaded ${totalUploaded} file${totalUploaded > 1 ? 's' : ''}`);
        if (fileListRef.current) {
          fileListRef.current.refresh();
        }
      }

      throwIfUploadCancelled();
      emitUploadProgress(totalBytes, totalBytes);
      window.dispatchEvent(new CustomEvent('uploadComplete', { detail: { id: uploadId, success: true } }));

    } catch (error) {
      if (abortController.signal.aborted || error.name === 'AbortError') {
        toast.addWarning('Upload cancelled');
      } else if (error.message?.includes('fetch')) {
        toast.addError('Network error: Check your connection and try again');
      } else {
        toast.addError(`Upload failed: ${error.message || 'Unknown error'}`);
      }
      window.dispatchEvent(new CustomEvent('uploadComplete', {
        detail: {
          id: uploadId,
          success: false,
          error: error?.message || 'Upload failed'
        }
      }));
    } finally {
      window.removeEventListener('uploadCancel', handleUploadCancel);
    }
  };

  const handleGlobalDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();

    const dragTypes = Array.from(e.dataTransfer?.types || []);
    const hasFiles = dragTypes.some((type) => type === 'Files' || type === 'application/x-moz-file' || type === 'text/uri-list')
      || Array.from(e.dataTransfer?.items || []).some((item) => item?.kind === 'file');

    if (!hasFiles) return;

    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'copy';
    }

    if (currentPath === 'favourites') {
      setIsDragInvalid(true);
      setIsGlobalDragOver(false);
    } else {
      setIsDragInvalid(false);
      setIsGlobalDragOver(true);
    }
  };

  const handleGlobalDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();

    const dragTypes = Array.from(e.dataTransfer?.types || []);
    const hasFiles = dragTypes.some((type) => type === 'Files' || type === 'application/x-moz-file' || type === 'text/uri-list')
      || Array.from(e.dataTransfer?.items || []).some((item) => item?.kind === 'file');

    if (hasFiles) {
      dragCounterRef.current++;
    }
  };

  const handleGlobalDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (dragCounterRef.current > 0) {
      dragCounterRef.current--;
    }

    if (dragCounterRef.current === 0) {
      setIsGlobalDragOver(false);
      setIsDragInvalid(false);
    }
  };

  const handleGlobalDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    setIsGlobalDragOver(false);
    setIsDragInvalid(false);
    dragCounterRef.current = 0;

    if (currentPath === 'favourites') {
      toast?.addError('Cannot upload files to favourites');
      return;
    }

    try {
      const files = await extractDroppedFiles(e.dataTransfer);
      if (files.length > 0) {
        await handleFilesUpload(files);
      } else {
        toast?.addError('No files were found in the dropped item');
      }
    } catch (error) {
      console.error('Drop handling error:', error);
      toast?.addError(`Upload failed: ${error?.message || 'Failed to process dropped files'}`);
    }
  };

  const generateSharedQr = async (type, items) => {
    if (type === 'download' && !items?.length) return;
    setSharedQrModal({ open: true, type, qrCode: null, items: items || [], loading: true });
    try {
      let mode = null;
      let extra = {};
      if (showSharedWithYou && sharedSubtab === 'access') {
        mode = 'sharedAccess';
        extra.shareId = sharedAccessRef.current?.getShareId?.();
        if (type === 'upload') extra.currentPath = sharedAccessRef.current?.getBrowsePath?.() || "";
      } else if (showSharedWithYou && sharedSubtab === 'to') {
        mode = 'sharedToYou';
        extra.shareToken = items[0]?.__shareToken;
        extra.passcode = items[0]?.__sharePasscode || "";
      }
      if (!mode) return;
      const response = await api.post('/api/qr/generate', {
        type,
        mode,
        items: items.map((item) => ({ path: item.path, name: item.name, type: item.type })),
        ...extra
      });
      if (!response.success) throw new Error(response.message || 'Failed to generate QR code');
      setSharedQrModal({ open: true, type, qrCode: response.qrCode, items: items || [], loading: false });
    } catch (error) {
      setSharedQrModal({ open: false, type: 'download', qrCode: null, items: [], loading: false });
      toast?.addError(error.message || 'Failed to generate QR code');
    }
  };

  const handleDownload = () => {
    if (showSharedWithYou && sharedSubtab === 'access') {
      sharedAccessRef.current?.downloadSelected();
      return;
    }
    if (showSharedWithYou && sharedSubtab === 'to' && activeSelection.length > 0) {
      const token = activeSelection[0].__shareToken;
      const passcode = activeSelection[0].__sharePasscode;
      if (!token) return;
      const passcodeParam = passcode ? `&passcode=${encodeURIComponent(passcode)}` : "";
      fetch(withBasePath(`/api/shares/access/${token}/download-all?paths=${encodeURIComponent(JSON.stringify(activeSelection.map((item) => item.path)))}${passcodeParam}`), {
        credentials: 'same-origin'
      }).then(async (response) => {
        if (!response.ok) throw new Error('Failed to download selected items');
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `shared-selection-${activeSelection.length}.zip`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        toast?.addInfo(`Started download of ${activeSelection.length} selected item${activeSelection.length > 1 ? "s" : ""}`);
      }).catch((error) => toast?.addError(error.message || 'Failed to download selected items'));
      return;
    }
    if (!selectedItems || selectedItems.length === 0) {
      return;
    }

    if (selectedItems.length > 1) {
      const zipName = `selection-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.zip`;
      downloadMultipleFiles(selectedItems.map(item => ({ path: item.path, name: item.name })), zipName);
      toast.addInfo(`Started zip download for ${selectedItems.length} items`);
      return;
    }

    selectedItems.forEach(item => {
      if (item.type === 'file') (showPrivate ? downloadPrivateFile : downloadFile)(item.path, item.name);
      else if (item.type === 'folder') downloadFolder(item.path, item.name, showPrivate);
      else return
    });
    toast.addInfo(`Started download of ${selectedItems.length} item${selectedItems.length > 1 ? 's' : ''}`);
  };

  const handleDelete = async () => {
    if (showSharedWithYou && sharedSubtab === 'access') {
      sharedAccessRef.current?.deleteSelected();
      return;
    }
    if (!selectedItems || selectedItems.length === 0) return;

    const itemNames = selectedItems.map(item => item.name).join(', ');
    const deleteActionLabel = trashEnabled ? 'Move to Bin' : 'Delete';
    setConfirmState({
      open: true,
      title: `${deleteActionLabel} ${selectedItems.length} item${selectedItems.length > 1 ? 's' : ''}`,
      message: trashEnabled ? `Move these items to the bin: ${itemNames}?` : `Are you sure you want to delete: ${itemNames}? This cannot be undone.`,
      action: 'bulk-delete'
    });
  };

  const handleRename = () => {
    if (showSharedWithYou && sharedSubtab === 'access') {
      sharedAccessRef.current?.renameSelected();
      return;
    }
    if (!selectedItems || selectedItems.length !== 1) return;
    if (fileListRef.current) {
      fileListRef.current.startRename?.(selectedItems[0]);
    }
  };

  const executeConfirmed = async () => {
    if (confirmState.action === 'bulk-delete') {
      try {
        const paths = selectedItems.map(item => item.path);
        const result = await api.post('/api/files/delete', {
          paths,
          storage: showPrivate ? 'private' : 'main'
        });
        if (result.success) {
          toast.addSuccess(`${trashEnabled ? 'Moved to bin' : 'Deleted'} ${paths.length} item${paths.length > 1 ? 's' : ''}`);
          setSelectedItems([]);
          fileListRef.current?.refresh?.();
        } else {
          toast.addError(`Delete failed: ${result.message}`);
        }
      } catch (e) {
        toast.addError('Delete failed: network error');
      } finally {
        setConfirmState({ open: false, title: '', message: '', action: '' });
      }
    } else {
      setConfirmState({ open: false, title: '', message: '', action: '' });
    }
  };

  const handleFavorite = () => {
    if (!selectedItems || selectedItems.length === 0) return;
    if (fileListRef.current) {
      fileListRef.current.triggerFavorite(selectedItems, mobileShouldUnfavorite ? 'remove' : 'add');
      toast.addInfo(selectedItems.length === 1 ? 'Toggled favorite' : 'Favourites updated');
    }
  };

  const handleProperties = (items = null) => {
    const itemsToUse = items || selectedItems;
    if (!itemsToUse || itemsToUse.length === 0) return;
    setControlsDisabled(true);
    setPropertiesState({ open: true, items: itemsToUse.map(i => ({ ...i })) });
  };

  const handleCloseProperties = () => {
    setPropertiesState({ open: false, items: [] });
    setControlsDisabled(false);
  };

  const handleRefresh = async () => {
    if (showSharedWithYou && sharedSubtab === 'access') {
      sharedAccessRef.current?.refresh();
      toast?.addSuccess('Refreshed');
      return;
    }
    if (showPrivate) {
      privateDiskRef.current?.refresh?.();
      toast?.addSuccess('Refreshed');
      return;
    }
    if (fileListRef.current) {
      try {
        const folderExists = await checkFolderExists(currentPath);
        if (!folderExists) {
          let checkPath = currentPath;
          while (checkPath && checkPath !== '') {
            const parentPath = checkPath.split('/').slice(0, -1).join('/');
            const exists = await checkFolderExists(parentPath);
            if (exists) {
              setCurrentPath(parentPath);
              toast?.addWarning(`Folder no longer exists. Navigated to: ${parentPath || 'Root'}`);
              return;
            }
            checkPath = parentPath;
          }
          setCurrentPath('');
          toast?.addWarning('Folder no longer exists. Navigated to Root');
          return;
        }
        fileListRef.current.refresh?.();
        toast?.addSuccess('Refreshed');
      } catch (error) {
        toast?.addError('Failed to refresh');
      }
    }
  };

  const checkFolderExists = async (path) => {
    try {
      const response = await api.get(`/api/files?path=${encodeURIComponent(path || '')}`);
      if (response?.success === false) return false;
      if (Array.isArray(response?.folders) || Array.isArray(response?.files)) return true;
      return Boolean(response?.success);
    } catch {
      return false;
    }
  };

  const handleSortChange = (newSortBy) => {
    setSortBy(newSortBy);
  };

  const handleViewChange = (newViewMode) => {
    if (showSharedWithYou && sharedSubtab === 'access') {
      if (newViewMode === 'list' || newViewMode === 'grid') {
        setSharedAccessViewMode(newViewMode);
      }
      return;
    }
    if (isMobile) {

      if (newViewMode === 'list' || newViewMode === 'grid') {
        setMobileViewMode(newViewMode);
      }
    } else {
      setDesktopViewMode(newViewMode);
    }
  };

  const handleSelectionChange = useCallback((items) => {
    setSelectedItems(items);
  }, []);

  const handleCloseMobileSpecialPage = () => {
    lockPrivateDisk();
    setShowSettings(false);
    setShowShares(false);
    setShowSharedWithYou(false);
    setShowAdminUsers(false);
    setShowTrash(false);
    setShowPrivate(false);
    setCurrentPath(undefined);
  };

  const handleClearMobileSelection = () => {
    fileListRef.current?.clearSelection?.();
    setSharedAccessSelectedItems([]);
    setSelectedItems([]);
  };

  const handleMobileSelectionShare = () => {
    if (!activeSelection || activeSelection.length === 0) return;
    if (sharedAccessActive) {
      sharedAccessRef.current?.openShareModal(activeSelection);
      return;
    }
    fileListRef.current?.openShareCreate?.(selectedItems);
  };

  const handleFilesUpload = (files) => {
    const selectedFiles = normalizeUploadSelection(files);

    if (selectedFiles.length > 0) {
      if (showSharedWithYou && sharedSubtab === 'access') {
        sharedAccessRef.current?.uploadFiles(selectedFiles);
        return;
      }
      if (showPrivate && privateUnlocked) {
        const uploadPrivateFiles = async () => {
          const groups = new Map();
          for (const file of selectedFiles) {
            const relativePath = normalizeRelativeUploadPath(file.webkitRelativePath || file.__relativePath || file.relativePath || '');
            const parts = relativePath ? relativePath.split('/') : [];
            parts.pop();
            const targetPath = parts.length
              ? `${privatePath ? `${privatePath}/` : ''}${parts.join('/')}`
              : privatePath;
            if (!groups.has(targetPath)) groups.set(targetPath, []);
            groups.get(targetPath).push(file);
          }

          for (const [targetPath, groupedFiles] of groups) {
            const formData = new FormData();
            formData.append('path', targetPath || '');
            formData.append('storage', 'private');
            groupedFiles.forEach((file) => formData.append('files', file));
            const response = await api.upload('/api/files/upload', formData);
            if (!response?.success) {
              throw new Error(response?.message || 'Private upload failed');
            }
          }

          fileListRef.current?.refresh?.();
        };

        uploadPrivateFiles().catch((error) => {
          toast?.addError(error.message || 'Private upload failed');
        });
        return;
      }

      uploadFiles(selectedFiles);
      return;
    }

    if (typeof document === 'undefined') return;

    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.style.display = 'none';
    document.body.appendChild(input);
    input.onchange = (event) => {
      const pickedFiles = normalizeUploadSelection(event.target.files);
      if (pickedFiles.length > 0) {
        handleFilesUpload(pickedFiles);
      }
      input.remove();
    };
    input.click();
  };

  const handleBackNavigation = () => {
    if (showPrivate && privateUnlocked) {
      if (!privatePath) {
        handleCloseMobileSpecialPage();
      } else {
        const pathParts = privatePath.split('/');
        setPrivatePath(pathParts.length === 1 ? '' : pathParts.slice(0, -1).join('/'));
      }
      return;
    }

    if (currentPath === undefined || currentPath === '' || currentPath === 'favourites') {

      setCurrentPath(undefined);
    } else {

      const pathParts = currentPath.split('/');
      if (pathParts.length === 1) {

        setCurrentPath('');
      } else {

        const parentPath = pathParts.slice(0, -1).join('/');
        setCurrentPath(parentPath);
      }
    }
  };

  const [newItemModalOpen, setNewItemModalOpen] = useState(false);
  const [newItemInitialType, setNewItemInitialType] = useState('folder');

  const openNewItemModal = (initialType = 'folder') => {
    setNewItemInitialType(initialType);
    setNewItemModalOpen(true);
  };

  const existingNames = (fileListRef.current?.getItems?.() || []).map(i => i.name);

  const handleCreateItem = async ({ type, name }) => {
    if (showPrivate) {
      if (privateUnlocked) {
        const formData = new FormData();
        formData.append('action', type === 'folder' ? 'create_folder' : 'create_file');
        formData.append('path', privatePath);
        formData.append('name', name);
        const response = await api.upload('/api/user/private/files', formData);
        if (response?.success) {
          fileListRef.current?.refresh?.();
          toast.addSuccess(`${type === 'folder' ? 'Folder' : 'File'} "${name}" created`);
          return { success: true };
        }
        toast.addError(response?.message || 'Failed to create private item');
        return { success: false, error: response?.message };
      }
      const result = await privateDiskRef.current?.createItem?.({ type, name });
      if (result?.success) toast.addSuccess(`${type === 'folder' ? 'Folder' : 'File'} "${name}" created`);
      else toast.addError(result?.error || "Failed to create private item");
      return result || { success: false, error: "Private Disk is not ready" };
    }
    try {
      const data = await api.post('/api/files/create', { name, type, currentPath });
      if (!data.success) {
        toast.addError(`Failed to create ${type}: ${data.message || data.code}`);
        return { success: false, error: data.message || data.code };
      }
      fileListRef.current?.refresh?.();
      toast.addSuccess(`${type === 'folder' ? 'Folder' : type === 'text' ? 'Text document' : 'File'} "${name}" created`);
      return { success: true };
    } catch (e) {
      toast.addError(`Create failed: ${e.message}`);
      return { success: false, error: e.message };
    }
  };

  const handleFileViewerAction = (action, payload) => {
    if (action === 'content-updated') {
      const { file, content, saved } = payload || {};
      if (file && typeof content === 'string') {
        const optimisticSize = new Blob([content]).size;
        fileListRef.current?.updateItem?.(file.path, { size: optimisticSize, modified: new Date() });
        if (saved) toast.addSuccess(`Saved changes to ${file.name}`);
      }
      return;
    }
  };

  if (!user) return null;

  if (storageRootError) {
    return (
      <StorageRootErrorScreen
        error={storageRootError}
        onRetry={() => window.location.reload()}
      />
    );
  }

  return (
    <div
      onDragOver={handleGlobalDragOver}
      onDragEnter={handleGlobalDragEnter}
      onDragLeave={handleGlobalDragLeave}
      onDrop={handleGlobalDrop}
      style={{ position: 'relative', height: '100%', width: '100%' }}
    >
      {showPageLoading && <Loading fadeOut={fadeOutPageLoading} debugMessage={startupDebugMessage} />}
      { }
      {isGlobalDragOver && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '32px',
          fontWeight: '600',
          color: 'white',
          zIndex: 9999,
          pointerEvents: 'none'
        }}>
          Drop files here to upload
        </div>
      )}
      {isDragInvalid && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(220, 53, 69, 0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '32px',
          fontWeight: '600',
          color: 'white',
          zIndex: 9999,
          pointerEvents: 'none'
        }}>
          Cannot upload to favourites
        </div>
      )}

      <Layout styleStyle={style.main} loading={loading} user={user} sideNav={true} currentPath={currentPath} onOpenSettings={handleOpenSettings} onOpenShares={handleOpenShares} onOpenAdminUsers={handleOpenAdminUsers}>
        <ConfirmModal
          open={confirmState.open}
          title={confirmState.title}
          message={confirmState.message}
          destructive={confirmState.action === 'bulk-delete'}
          confirmLabel={confirmState.action === 'bulk-delete' ? 'Delete' : 'Confirm'}
          cancelLabel="Cancel"
          onCancel={() => setConfirmState({ open: false, title: '', message: '', action: '' })}
          onConfirm={executeConfirmed}
        />
        {sharedQrModal.open && (
          <div className={fileListStyles.qrModalOverlay} role="dialog" aria-modal="true">
            <div className={fileListStyles.qrModal}>
              <div className={fileListStyles.qrModalHeader}>
                <h3>{sharedQrModal.type === 'upload' ? 'Upload Files via QR Code' : 'Download Files via QR Code'}</h3>
                <button
                  className={fileListStyles.qrModalClose}
                  onClick={() => setSharedQrModal({ open: false, type: 'download', qrCode: null, items: [], loading: false })}
                >
                  ×
                </button>
              </div>
              <div className={fileListStyles.qrModalContent}>
                {sharedQrModal.loading ? (
                  <p>Generating QR code...</p>
                ) : sharedQrModal.qrCode ? (
                  <>
                    <div className={fileListStyles.qrCodeContainer}>
                      <img src={sharedQrModal.qrCode} alt="QR Code" className={fileListStyles.qrCodeImage} />
                    </div>
                    <div className={fileListStyles.qrInstructions}>
                      <p>
                        {sharedQrModal.type === 'download'
                          ? 'Scan this QR code with your mobile device to download the selected files.'
                          : 'Scan this QR code with your mobile device to upload files to this folder.'}
                      </p>
                      <p><strong>This QR code expires in 1 hour.</strong></p>
                      <p>No login required on mobile device.</p>
                      {sharedQrModal.type === 'download' && sharedQrModal.items.length > 0 && (
                        <div className={fileListStyles.qrFileList}>
                          <p><strong>Files to download:</strong></p>
                          <ul>
                            {sharedQrModal.items.map((item, index) => (
                              <li key={`${item.path}-${index}`}>{item.name}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        )}
        <FilePropertiesModal
          open={propertiesState.open}
          items={propertiesState.items}
          onClose={handleCloseProperties}
        />
        {isMobile === false && (
          <div className={style.desktopContainer}>
            <div className={`${style.toolbarRegion} ${compactNavigationRail ? style.toolbarRegionCollapsed : ""}`}>
              <div className={`${style.toolbarControls} ${slideAwayNavigation || compactNavigationRail ? style.toolbarControlsHidden : ""}`}>
                <Controls
                  currentPath={currentPath}
                  selectedItems={activeSelection}
                  onOpenNewItemModal={(type) => {
                    if (!sharedAccessActive) {
                      openNewItemModal(type);
                    } else if (type === 'folder') {
                      sharedAccessRef.current?.createFolder();
                    } else {
                      sharedAccessRef.current?.createTextFile();
                    }
                  }}
                  onUpload={handleUpload}
                  onDownload={handleDownload}
                  onGenerateQR={(type, items) => {
                    if ((sharedAccessActive) || (showSharedWithYou && sharedSubtab === 'to' && type === 'download')) {
                      generateSharedQr(type, items?.length ? items : activeSelection);
                      return;
                    }
                    fileListRef.current?.generateQRCode?.(type, items);
                  }}
                  onDelete={handleDelete}
                  onRename={handleRename}
                  onFavorite={handleFavorite}
                  onProperties={handleProperties}
                  sortBy={sortBy}
                  onSortChange={handleSortChange}
                  viewMode={sharedAccessActive ? sharedAccessViewMode : (sharedViewsHideDetails && viewMode === 'details' ? 'largeIcons' : viewMode)}
                  onViewChange={handleViewChange}
                  onRefresh={handleRefresh}
                  onShare={(items) => fileListRef.current?.openShareCreate?.(items)}
                  navbarDisabled={specialControlsDisabled && !sharedAccessActive}
                  sharedAccessViewOnly={sharedAccessActive}
                  hideDetailsView={sharedViewsHideDetails}
                  shareDisabled={sharedAccessActive}
                  downloadEnabledOverride={sharedToYouDownloadActive}
                  qrDisabled={sharedAccessActive}
                  trashEnabled={effectiveTrashEnabled}
                  disabled={controlsDisabled || propertiesState.open || (showSharedWithYou && sharedSubtab === 'to')}
                  favoriteDisabled={sharedAccessActive}
                  propertiesDisabled={sharedAccessActive}
                />
              </div>
              <div className={style.folderNavigationHost} ref={setFolderNavigationTarget} />
            </div>
            <div className={style.diskContainerRow}>
              <Resizable
                className={`${style.sidebarResizable} ${slideAwayNavigation ? style.sidebarSlideAway : ""}`}
                size={{ width: slideAwayNavigation ? 0 : compactNavigationRail ? 72 : sidebarWidth, height: "100%" }}
                onResizeStop={(e, direction, ref, d) => {
                  const newWidth = sidebarWidth + d.width;
                  setSidebarWidth(newWidth);
                  localStorage.setItem('cloud-sidebar-width', newWidth.toString());
                }}
                minWidth={slideAwayNavigation ? 0 : compactNavigationRail ? 72 : 200}
                maxWidth={slideAwayNavigation ? 0 : compactNavigationRail ? 72 : 500}
                minHeight="100%"
                maxHeight="100%"
                enable={{
                  top: false,
                  right: !specialMenuActive,
                  bottom: false,
                  left: false,
                  topRight: false,
                  bottomRight: false,
                  bottomLeft: false,
                  topLeft: false
                }}
              >
                <div className={style.folderStructureSidebar}>
                  <Image
                    src={withBasePath("/assets/app/corner.svg")}
                    alt="corner"
                    width={30}
                    height={30}
                    loading="eager"
                    className={style.corner}
                  />
                  <FolderTree
                    socket={socket}
                    onInitialLoadComplete={markFolderTreeInitialLoadComplete}
                    onFolderSelect={showPrivate && privateUnlocked ? (path) => path ? setPrivatePath(path) : handleFolderSelect('') : handleFolderSelect}
                    onOpenShared={handleOpenShared}
                    onOpenTrash={handleOpenTrash}
                    onOpenPrivate={handleOpenPrivate}
                    selectedPath={showPrivate ? (privateUnlocked ? privatePath : 'private') : currentPath}
                    mobile={isMobile}
                    privateMode={showPrivate && privateUnlocked}
                    specialMenuActive={specialMenuActive}
                    navigationStyle={menuLayoutStyle}
                    navigationTarget={folderNavigationTarget}
                  />
                </div>
              </Resizable>
              <div className={style.fileListContainer}>
                {showSettings ? (
                  <Settings
                    onClose={() => {
                      lockPrivateDisk();
                      setShowSettings(false);
                    }}
                    onThemeChange={handleThemeChange}
                    onViewModeChange={setDesktopViewMode}
                    onSortByChange={setSortBy}
                    onThumbnailResolutionChange={setThumbnailResolution}
                    onMenuLayoutStyleChange={setMenuLayoutStyle}
                    initialSection={settingsInitialSection}
                    isMobile={false}
                  />
                ) : showSharedWithYou ? (
                  <Shared
                    initialSubtab={sharedSubtab}
                    setInitialSubtab={setSharedSubtab}
                    toast={toast}
                    fileListRef={fileListRef}
                    sharedAccessRef={sharedAccessRef}
                    onSharedAccessSelectionChange={setSharedAccessSelectedItems}
                    onSharedAccessReadyChange={setSharedAccessReady}
                    socket={socket}
                    currentPath={currentPath}
                    onFolderDoubleClick={handleFolderDoubleClick}
                    onRootLoadError={handleStorageRootError}
                    onSelectionChange={handleSelectionChange}
                    onFilesUpload={handleFilesUpload}
                    onNavigateToFile={(path) => setCurrentPath(path)}
                    onProperties={handleProperties}
                    sortBy={sortBy}
                    viewMode={sharedAccessActive ? sharedAccessViewMode : viewMode}
                    user={user}
                    mobile={isMobile}
                    thumbnailResolution={thumbnailResolution}
                    trashEnabled={trashEnabled}
                  />
                ) : showTrash ? (
                  <TrashView toast={toast} />
                ) : showPrivate ? (
                  privateUnlocked ? (
                    <FileList
                      key="private-explorer-desktop"
                      ref={fileListRef}
                      socket={socket}
                      onInitialLoadComplete={markFileListInitialLoadComplete}
                      currentPath={privatePath}
                      onFolderDoubleClick={setPrivatePath}
                      onRootLoadError={handleStorageRootError}
                      onSelectionChange={handleSelectionChange}
                      onFilesUpload={handleFilesUpload}
                      onNavigateToFile={setPrivatePath}
                      onProperties={handleProperties}
                      sortBy={sortBy}
                      viewMode={sharedAccessActive ? sharedAccessViewMode : viewMode}
                      user={user}
                      mobile={isMobile}
                      privateMode
                    />
                  ) : <PrivateDisk ref={privateDiskRef} toast={toast} onUnlocked={() => setPrivateUnlocked(true)} />
                ) : showShares ? (
                  <FileList
                    key="desktop-shares"
                    ref={fileListRef}
                    socket={socket}
                    currentPath={currentPath}
                    onFolderDoubleClick={handleFolderDoubleClick}
                    onRootLoadError={handleStorageRootError}
                    onSelectionChange={handleSelectionChange}
                    onFilesUpload={handleFilesUpload}
                    onNavigateToFile={(path) => {
                      setCurrentPath(path);
                      setShowShares(false);
                      setShowSharedWithYou(false);
                      setShowAdminUsers(false);
                    }}
                    onProperties={handleProperties}
                    sortBy={sortBy}
                    viewMode={viewMode}
                    user={user}
                    mobile={isMobile}
                    thumbnailResolution={thumbnailResolution}
                    trashEnabled={trashEnabled}
                    sharesOnly={true}
                  />
                ) : showAdminUsers ? (
                  <AdminUsersPanel
                    openToken={adminPanelOpenToken}
                    onClose={() => setShowAdminUsers(false)}
                  />
                ) : (
                  <FileList
                    key="desktop-explorer"
                    ref={fileListRef}
                    socket={socket}
                    onInitialLoadComplete={markFileListInitialLoadComplete}
                    currentPath={currentPath}
                    onFolderDoubleClick={handleFolderDoubleClick}
                    onRootLoadError={handleStorageRootError}
                    onSelectionChange={handleSelectionChange}
                    onFilesUpload={handleFilesUpload}
                    onNavigateToFile={showPrivate ? setPrivatePath : setCurrentPath}
                    onProperties={handleProperties}
                    sortBy={sortBy}
                    viewMode={viewMode}
                    user={user}
                    mobile={isMobile}
                    thumbnailResolution={thumbnailResolution}
                    trashEnabled={trashEnabled}
                  />
                )}
              </div>
            </div>
          </div>
        )}
        <NewItemModal
          isOpen={newItemModalOpen}
          existingNames={existingNames}
          onClose={() => setNewItemModalOpen(false)}
          onCreate={handleCreateItem}
          initialType={newItemInitialType}
        />
        {isMobile === true && (
          <div className={style.mobileContainer}>
            <div className={style.favouritesContainer}>
              <div className={style.favouritesHeader}>
                <h2 className={style.favouritesTitle}>{t("Favourites")}</h2>
                {(favourites.files.length > 0 || favourites.folders.length > 0) && (
                  <button
                    className={style.viewAllButton}
                    onClick={() => setCurrentPath('favourites')}
                  >
                    {t("View All")}
                  </button>
                )}
              </div>
              {(favourites.files.length > 0 || favourites.folders.length > 0) ? (
                <div className={style.favouritesList}>
                  {favourites.folders.map((folder) => (
                    <div
                      key={`folder-${folder.id}`}
                      className={style.favouriteItem}
                      onClick={() => handleFavoriteClick(folder)}
                    >
                      <div className={style.favouriteMediaContainer}>
                        <div className={style.favouriteIcon}>
                          <Folder size={20} />
                        </div>
                        <div className={style.favouriteInfo}>
                          <span className={style.favouriteName}>{folder.name}</span>
                          <span className={style.favouriteFolderName}>
                            {folder.path.split('/').slice(0, -1).join('/') || 'Root'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}

                  {favourites.files.map((file) => (
                    <FavoriteFileItem
                      key={`file-${file.id}`}
                      file={file}
                      onFavoriteClick={handleFavoriteClick}
                    />
                  ))}
                </div>
              ) : (
                <div className={style.favouritesEmpty}>
                  <span>{t("No favourites yet")}</span>
                  <small>{t("Star files and folders to see them here")}</small>
                </div>
              )}
            </div>

            <div className={style.storageContainer}>
              <h2 className={style.storageTitle}>{t("All storage")}</h2>
              <div className={style.storageList}>
                <div
                  className={style.storageItem}
                  onClick={() => {
                    handleFolderSelect('');
                    setShowSettings(false);
                    setShowShares(false);
                    setShowSharedWithYou(false);
                    setShowAdminUsers(false);
                  }}
                >
                  <div className={style.storageIcon}>
                    <HardDrive size={25} />
                  </div>
                  <div className={style.storageInfo}>
                    <span className={style.storageName}>{t("Main Storage")}</span>
                    <span className={style.storageSize}>
                      {storageLoading ? (
                        ''
                      ) : (
                        `${formatFileSize(storageInfo.totalSize)} • ${storageInfo.totalFiles} files`
                      )}
                    </span>
                  </div>
                </div>

                <div
                  className={style.storageItem}
                  onClick={handleOpenPrivate}
                >
                  <div className={style.storageIcon}>
                    <LockKeyhole size={25} />
                  </div>
                  <div className={style.storageInfo}>
                    <span className={style.storageName}>{t("Private Storage")}</span>
                    <span className={style.storageSize}>{t("Secure folder")}</span>
                  </div>
                </div>

                <div
                  className={style.storageItem}
                  onClick={handleOpenShared}
                >
                  <div className={style.storageIcon}>
                    <Share2 size={25} />
                  </div>
                  <div className={style.storageInfo}>
                    <span className={style.storageName}>{t("Shared")}</span>
                    <span className={style.storageSize}>{t("Shared with you")}</span>
                  </div>
                </div>

                <div
                  className={style.storageItem}
                  onClick={() => {
                    setCurrentPath('favourites');
                    setShowSettings(false);
                    setShowShares(false);
                    setShowSharedWithYou(false);
                    setShowAdminUsers(false);
                  }}
                >
                  <div className={style.storageIcon}>
                    <Star size={25} />
                  </div>
                  <div className={style.storageInfo}>
                    <span className={style.storageName}>{t("Favourites")}</span>
                    <span className={style.storageSize}>
                      {favourites.files.length + favourites.folders.length} {favourites.files.length + favourites.folders.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>
                </div>

                <div
                  className={style.storageItem}
                  onClick={handleOpenTrash}
                >
                  <div className={style.storageIcon}>
                    <Trash2 size={25} />
                  </div>
                  <div className={style.storageInfo}>
                    <span className={style.storageName}>{t("Bin")}</span>
                    <span className={style.storageSize}>
                      {trashItemCount} {trashItemCount === 1 ? 'item' : 'items'} inside
                    </span>
                  </div>
                </div>
              </div>
            </div>

            { }
            {currentPath !== undefined && (
              <div className={`${style.mobileExplorerContainer} ${style.active}`}>
                <div className={style.mobileExplorerHeader}>
                  <div className={style.headerContent}>
                    {!mobileSelectionActive ? (
                      <div className={style.folderNameBack}>
                        <button className={style.backButton} onClick={mobileInSpecialPage ? handleCloseMobileSpecialPage : handleBackNavigation}>
                          {mobileInSpecialPage ? <X size={20} /> : <ArrowLeft size={20} />}
                        </button>
                        <h3 className={style.explorerTitle}>
                          {t(mobilePageTitle)}
                        </h3>
                      </div>
                    ) : (
                      <div className={style.mobileSelectionHeaderInfo}>
                        <button className={style.backButton} onClick={handleClearMobileSelection}><X size={20} /></button>
                        <div className={style.mobileSelectionMeta}>
                          <h3 className={style.explorerTitle}>{activeSelection.length} selected</h3>
                          <span className={style.mobileSelectionSize}>{formatFileSize(selectedTotalSize)}</span>
                        </div>
                      </div>
                    )}
                    <div className={style.explorerControls}>
                      {latestNotification && (
                        <div className={style.mobileNotification}>
                          <button
                            className={`${style.notificationButton} ${style[`notification${latestNotification.type[0].toUpperCase()}${latestNotification.type.slice(1)}`]}`}
                            onClick={() => setMobileNotificationOpen((open) => !open)}
                            aria-label="Show notification"
                            aria-expanded={mobileNotificationOpen}
                          >
                            {NotificationIcon && <NotificationIcon size={18} aria-hidden="true" />}
                          </button>
                          {mobileNotificationOpen && (
                            <div className={`${style.notificationPanel} ${style[`notification${latestNotification.type[0].toUpperCase()}${latestNotification.type.slice(1)}`]}`} role="status">
                              <div className={style.notificationPanelIcon}>
                                {NotificationIcon && <NotificationIcon size={18} aria-hidden="true" />}
                              </div>
                              <div className={style.notificationMessage}>{latestNotification.message}</div>
                              <button
                                className={style.notificationClose}
                                onClick={() => {
                                  toast.remove(latestNotification.id);
                                  setMobileNotificationOpen(false);
                                }}
                                aria-label="Close notification"
                              >
                                <X size={16} />
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                      {!mobileSelectionActive && (!mobileInSpecialPage || sharedAccessActive) && (
                        <button className={style.viewToggleButton} onClick={toggleViewMode}>
                          {viewMode === 'list' ? <LayoutGrid /> : <List />}
                        </button>
                      )}
                      {mobileSelectionActive && (
                        <>
                          <button className={style.menuButton} onClick={handleDownload} aria-label="Download selected">
                            <Download size={18} />
                          </button>
                          {!sharedAccessActive && (
                            <button className={style.menuButton} onClick={handleFavorite} aria-label={`${mobileFavoriteActionLabel} selected`} title={mobileFavoriteActionLabel}>
                              <Star size={18} fill={mobileFavoriteActionLabel === 'Unfavourite' ? 'currentColor' : 'none'} />
                            </button>
                          )}
                          <button className={style.menuButton} onClick={handleDelete} aria-label={effectiveTrashEnabled ? "Move selected to bin" : "Delete selected"}>
                            <Trash2 size={18} />
                          </button>
                          {!sharedAccessActive && (
                            <button className={style.menuButton} onClick={handleMobileSelectionShare} aria-label="Share selected">
                              <Share2 size={18} />
                            </button>
                          )}
                        </>
                      )}
                      {!mobileInSpecialPage && (
                        <button
                          className={style.menuButton}
                          onClick={handleOpenSortMenu}
                          aria-label="Open menu"
                        >
                          <EllipsisVertical size={18} />
                        </button>
                      )}
                    </div>
                  </div>
                  {!mobileSelectionActive && !mobileHidePath && <div className={style.breadcrumbs}>
                    {getBreadcrumbs().map((breadcrumb, index) => {
                      const isLast = index === getBreadcrumbs().length - 1;
                      return (
                        <span key={breadcrumb.path} className={style.breadcrumbItem}>
                          {index > 0 && <span className={style.breadcrumbSeparator}>›</span>}
                          {isLast ? (
                            <span className={style.breadcrumbCurrent}>{breadcrumb.name}</span>
                          ) : (
                            <button
                              className={style.breadcrumbLink}
                              onClick={() => navigateToBreadcrumb(breadcrumb.path)}
                            >
                              {breadcrumb.name}
                            </button>
                          )}
                        </span>
                      );
                    })}
                  </div>}
                </div>
                <div className={style.mobileFileListContainer}>
                  {showSettings ? (
                    <Settings
                      onClose={() => {
                        lockPrivateDisk();
                        setShowSettings(false);
                      }}
                      onThemeChange={handleThemeChange}
                      onViewModeChange={null}
                      onSortByChange={setSortBy}
                      onMenuLayoutStyleChange={setMenuLayoutStyle}
                      initialSection={settingsInitialSection}
                      isMobile={isMobile}
                    />
                  ) : showSharedWithYou ? (
                    <Shared
                      initialSubtab={sharedSubtab}
                      setInitialSubtab={setSharedSubtab}
                      toast={toast}
                      fileListRef={fileListRef}
                      sharedAccessRef={sharedAccessRef}
                      onSharedAccessSelectionChange={setSharedAccessSelectedItems}
                      onSharedAccessReadyChange={setSharedAccessReady}
                      socket={socket}
                      currentPath={currentPath}
                      onFolderDoubleClick={handleFolderDoubleClick}
                      onRootLoadError={handleStorageRootError}
                      onSelectionChange={handleSelectionChange}
                      onFilesUpload={handleFilesUpload}
                      onNavigateToFile={(path) => setCurrentPath(path)}
                      onProperties={handleProperties}
                      sortBy={sortBy}
                      viewMode={viewMode}
                      user={user}
                      mobile={isMobile}
                      trashEnabled={trashEnabled}
                    />
                  ) : showTrash ? (
                    <TrashView toast={toast} />
                  ) : showPrivate ? (
                    privateUnlocked ? (
                      <FileList
                        key="private-explorer-mobile"
                        ref={fileListRef}
                        socket={socket}
                        currentPath={privatePath}
                        onFolderDoubleClick={setPrivatePath}
                        onRootLoadError={handleStorageRootError}
                        onSelectionChange={handleSelectionChange}
                        onFilesUpload={handleFilesUpload}
                        onNavigateToFile={setPrivatePath}
                        onProperties={handleProperties}
                        sortBy={sortBy}
                        viewMode={viewMode}
                        user={user}
                        mobile={isMobile}
                        privateMode
                      />
                    ) : <PrivateDisk ref={privateDiskRef} toast={toast} mobile onUnlocked={() => setPrivateUnlocked(true)} />
                  ) : showShares ? (
                    <FileList
                      key="mobile-shares"
                      ref={fileListRef}
                      socket={socket}
                      currentPath={currentPath}
                      onFolderDoubleClick={handleFolderDoubleClick}
                      onRootLoadError={handleStorageRootError}
                      onSelectionChange={handleSelectionChange}
                      onFilesUpload={handleFilesUpload}
                      onNavigateToFile={(path) => {
                        setCurrentPath(path);
                        setShowShares(false);
                        setShowSharedWithYou(false);
                        setShowAdminUsers(false);
                      }}
                      onProperties={handleProperties}
                      sortBy={sortBy}
                      viewMode={viewMode}
                      user={user}
                      mobile={isMobile}
                      trashEnabled={trashEnabled}
                      sharesOnly={true}
                    />
                  ) : showAdminUsers ? (
                    <AdminUsersPanel openToken={adminPanelOpenToken} onClose={() => setShowAdminUsers(false)} />
                  ) : (
                    <FileList
                      key="mobile-explorer"
                      ref={fileListRef}
                      socket={socket}
                      onInitialLoadComplete={markFileListInitialLoadComplete}
                      currentPath={showPrivate ? privatePath : currentPath}
                      onFolderDoubleClick={showPrivate ? setPrivatePath : handleFolderDoubleClick}
                      onRootLoadError={handleStorageRootError}
                      onSelectionChange={handleSelectionChange}
                      onFilesUpload={handleFilesUpload}
                      onNavigateToFile={showPrivate ? setPrivatePath : setCurrentPath}
                      onProperties={handleProperties}
                      sortBy={sortBy}
                      viewMode={viewMode}
                      user={user}
                      mobile={isMobile}
                      privateMode={showPrivate}
                      trashEnabled={trashEnabled}
                    />
                  )}
                </div>

                {!mobileSelectionActive && !mobileInSpecialPage && currentPath !== 'favourites' && (
                  <button className={style.floatingAddButton} onClick={() => handleUpload()}>
                    <Plus size={35} />
                  </button>
                )}
              </div>
            )}

            { }
            {showSortMenu && (
              <div className={style.sortMenuOverlay} onClick={() => setShowSortMenu(false)}>
                <div
                  className={style.sortMenu}
                  style={{ top: `${sortMenuPosition.top}px`, left: `${sortMenuPosition.left}px` }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className={style.sortMenuHeader}>
                    <h3>{t("Options")}</h3>
                    <button onClick={() => setShowSortMenu(false)}>×</button>
                  </div>
                  <div className={style.sortMenuOptions}>
                    <button onClick={() => {
                      setShowSortMenu(false);
                      handleSelectAll();
                    }}>
                      <span className={style.sortMenuOptionIcon}><Check size={17} /></span>
                      <span>{sharedAccessActive
                        ? ((Number(sharedAccessRef.current?.getSelectableCount?.() || 0) > 0 && sharedAccessSelectedItems.length >= Number(sharedAccessRef.current?.getSelectableCount?.() || 0)) ? t('Unselect All') : t('Select All'))
                        : ((Number(fileListRef.current?.getSelectableCount?.() || 0) > 0 && selectedItems.length >= Number(fileListRef.current?.getSelectableCount?.() || 0)) ? t('Unselect All') : t('Select All'))}</span>
                    </button>
                    <button onClick={() => {
                      setShowSortMenu(false);
                      setShowSortOptionsMenu(true);
                    }}>
                      <span className={style.sortMenuOptionIcon}><List size={17} /></span>
                      <span>{t("Sort By")}</span>
                    </button>
                    {currentPath !== 'favourites' && !mobileInSpecialPage && (
                      <button onClick={() => {
                        setShowSortMenu(false);
                        handleNewFolder();
                      }}>
                        <span className={style.sortMenuOptionIcon}><Plus size={17} /></span>
                        <span>Add New Folder</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {showSortOptionsMenu && (
              <div className={style.popupModalMenuOverlay} onClick={() => {
                setShowSortOptionsMenu(false);
                setSortMenuSwipePosition(0);
                setSortMenuInitialY(0);
                setSortMenuTransitionMs(200);
              }}>
                <div
                  className={style.popupModalMenu}
                  style={{
                    transform: `translateY(${sortMenuSwipePosition}px)`,
                    transition: isSwipingSort ? 'none' : `transform ${sortMenuTransitionMs}ms cubic-bezier(0.22, 0.61, 0.36, 1)`
                  }}
                  onTouchStart={handleSortMenuTouchStart}
                  onTouchMove={handleSortMenuTouchMove}
                  onTouchEnd={handleSortMenuTouchEnd}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className={style.popupModalMenuHeader}>
                    <div className={style.dragHandle}></div>
                    <div>
                      <h3>{t("Sort By")}</h3>
                      <button onClick={() => {
                        setShowSortOptionsMenu(false);
                        setSortMenuSwipePosition(0);
                        setSortMenuInitialY(0);
                        setSortMenuTransitionMs(200);
                      }}><X /></button>
                    </div>
                  </div>
                  <div className={style.popupModalMenuOptions}>
                    <button
                      className={sortBy === 'name' ? style.active : ''}
                      onClick={() => handleSortByOption('name')}
                    >
                      {t("Name")}
                      {sortBy === 'name' && <span><Check size={20} strokeWidth={2.5} /></span>}
                    </button>
                    <button
                      className={sortBy === 'size' ? style.active : ''}
                      onClick={() => handleSortByOption('size')}
                    >
                      {t("File Size")}
                      {sortBy === 'size' && <span><Check size={20} strokeWidth={2.5} /></span>}
                    </button>
                    <button
                      className={sortBy === 'modified' ? style.active : ''}
                      onClick={() => handleSortByOption('modified')}
                    >
                      {t("Modified Date")}
                      {sortBy === 'modified' && <span><Check size={20} strokeWidth={2.5} /></span>}
                    </button>
                    <button
                      className={sortBy === 'type' ? style.active : ''}
                      onClick={() => handleSortByOption('type')}
                    >
                      {t("File Type")}
                      {sortBy === 'type' && <span><Check size={20} strokeWidth={2.5} /></span>}
                    </button>
                  </div>
                </div>
              </div>
            )}

            { }
            {showNewFolderPopup && (
              <div className={style.popupOverlay} onClick={cancelNewFolder}>
                <div className={style.popup} onClick={(e) => e.stopPropagation()}>
                  <h3>{t("New folder")}</h3>
                  <input
                    type="text"
                    placeholder={t("Enter new folder name")}
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && createNewFolder()}
                    autoFocus
                  />
                  <div className={style.popupButtons}>
                    <button className={style.cancelButton} onClick={cancelNewFolder}>
                      {t("Cancel")}
                    </button>
                    <button className={style.createButton} onClick={createNewFolder}>
                      {t("Create folder")}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </Layout>
    </div>
  );
}
