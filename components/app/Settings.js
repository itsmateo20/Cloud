// components/app/Settings.js
"use client";

import { useState, useEffect } from "react";
import DropdownSelect from "./DropdownSelect";
import {
  Monitor,
  Sun,
  Moon,
  Contrast,
  LayoutGrid,
  List,
  BarChart3,
  Image as ImageIcon,
  Trash2,
  Laptop,
  Square,
  SquareDot,
  Grid3x3,
  Check,
  X,
  Save as SaveIcon,
  RotateCcw,
  Palette,
  Eye,
  Settings as SettingsIcon,
  AlertTriangle,
  User as UserIcon,
  Shield,
  Download,
  KeyRound,
  Plus
} from "lucide-react";
import { useAuth } from "@/context/AuthProvider";
import ConfirmModal from "./ConfirmModal";
import { useToast } from "./ToastProvider";
import { api } from "@/utils/api";
import { useLanguage } from "@/context/LanguageProvider";
import { getCurrentLocale } from "@/lib/locale";
import { useModalEscape } from "@/components/app/useModalEscape";
import style from "./Settings.module.css";
import SoftLoading from "../SoftLoading";
import gravatar from "gravatar";

function SettingCard({ title, description, children }) {
  const { t } = useLanguage();
  return (
    <div className={style.settingCard}>
      <div className={style.settingCardHeader}>
        <h3 className={style.settingCardTitle}>{t(title)}</h3>
        {description && <p className={style.settingCardDescription}>{t(description)}</p>}
      </div>
      <div className={style.settingCardContent}>
        {children}
      </div>
    </div>
  );
}

export default function Settings({ onClose, onViewModeChange, onSortByChange, onThemeChange, onThumbnailResolutionChange, onMenuLayoutStyleChange, isMobile = false, initialSection = "profile" }) {
  const { user, signout, linkProvider, registerPasskey } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { addSuccess, addError, addInfo } = useToast();

  const [theme, setTheme] = useState("device");
  const [defaultView, setDefaultView] = useState("details");
  const [defaultSort, setDefaultSort] = useState("name");
  const [imageQuality, setImageQuality] = useState("best");
  const [uploadQuality, setUploadQuality] = useState("best");
  const [thumbnailResolution, setThumbnailResolution] = useState("medium");
  const [trashEnabled, setTrashEnabled] = useState(true);
  const [trashRetentionDays, setTrashRetentionDays] = useState(30);
  const [menuLayoutStyle, setMenuLayoutStyle] = useState("compact-rail");
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [activeSection, setActiveSection] = useState(initialSection || "profile");

  useEffect(() => {
    if (initialSection) {
      setActiveSection(initialSection);
    }
  }, [initialSection]);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const [showExportModal, setShowExportModal] = useState(false);
  const [exportType, setExportType] = useState('both');
  const [isExporting, setIsExporting] = useState(false);
  const [exportPhase, setExportPhase] = useState('Preparing export...');
  const [exportBytesDownloaded, setExportBytesDownloaded] = useState(0);
  const [exportTotalBytes, setExportTotalBytes] = useState(0);
  const [exportElapsedSeconds, setExportElapsedSeconds] = useState(0);

  useModalEscape(showExportModal && !isExporting, () => setShowExportModal(false));

  const [initialSettings, setInitialSettings] = useState(null);
  const [sessionTokens, setSessionTokens] = useState([]);
  const [tokensLoading, setTokensLoading] = useState(false);
  const [revokingTokenId, setRevokingTokenId] = useState("");
  const [sessionActionLoading, setSessionActionLoading] = useState("");
  const [linkedProviders, setLinkedProviders] = useState({ google: false, github: false, discord: false });
  const [passkeys, setPasskeys] = useState([]);
  const [passkeyName, setPasskeyName] = useState("");
  const [securityLoading, setSecurityLoading] = useState(false);

  const handleLanguageChange = async (nextLanguage) => {
    try {
      await setLanguage(nextLanguage);
      addSuccess(t('Settings saved successfully'));
    } catch (error) {
      addError(error?.message || t("Failed to save settings"));
    }
  };

  const saveSettings = async (settingsToUpdate, showNotification = true) => {
    setIsSaving(true);
    try {
      const response = await api.post('/api/user/settings', settingsToUpdate);

      if (response.success) {
        if (showNotification) {
          addSuccess(t('Settings saved successfully'));
        }
        setHasUnsavedChanges(false);
        const newSettings = { theme, defaultView, defaultSort, imageQuality, uploadQuality, thumbnailResolution, trashEnabled, trashRetentionDays, menuLayoutStyle, ...settingsToUpdate };
        setInitialSettings(newSettings);
      } else {
        if (showNotification) {
          addError(t('Failed to save settings'));
        }
        Object.entries(settingsToUpdate).forEach(([key, value]) => {
          localStorage.setItem(`cloud-${key.replace(/([A-Z])/g, '-$1').toLowerCase()}`, value);
        });
      }
    } catch (error) {
      if (showNotification) {
        addError(t('Error saving settings'));
      }
      Object.entries(settingsToUpdate).forEach(([key, value]) => {
        localStorage.setItem(`cloud-${key.replace(/([A-Z])/g, '-$1').toLowerCase()}`, value);
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAll = () => {
    if (!hasUnsavedChanges) return;
    saveSettings({ theme, defaultView, defaultSort, imageQuality, uploadQuality, thumbnailResolution, trashEnabled, trashRetentionDays, menuLayoutStyle }, true);
  };

  const handleResetSettings = () => {
    if (!initialSettings) return;
    setTheme(initialSettings.theme);
    setDefaultView(initialSettings.defaultView);
    setDefaultSort(initialSettings.defaultSort);
    setImageQuality(initialSettings.imageQuality);
    setUploadQuality(initialSettings.uploadQuality);
    setThumbnailResolution(initialSettings.thumbnailResolution);
    setTrashEnabled(initialSettings.trashEnabled);
    setTrashRetentionDays(initialSettings.trashRetentionDays);
    setMenuLayoutStyle(initialSettings.menuLayoutStyle || "compact-rail");
    onMenuLayoutStyleChange?.(initialSettings.menuLayoutStyle || "compact-rail");
    setHasUnsavedChanges(false);
    addInfo(t('Settings reset to saved values'));
  };

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const response = await api.get('/api/user/settings');
        if (response.success && response.settings) {
          const settings = response.settings;
          setTheme(settings.theme);
          setDefaultView(settings.defaultView);
          setDefaultSort(settings.defaultSort);
          setImageQuality(settings.imageQuality);
          setUploadQuality(settings.uploadQuality);
          setThumbnailResolution(settings.thumbnailResolution);
          setTrashEnabled(settings.trashEnabled !== false);
          setTrashRetentionDays(settings.trashRetentionDays || 30);
          setMenuLayoutStyle(settings.menuLayoutStyle || "compact-rail");
          setInitialSettings({ ...settings, menuLayoutStyle: settings.menuLayoutStyle || "compact-rail" });
          onMenuLayoutStyleChange?.(settings.menuLayoutStyle || "compact-rail");
        }
      } catch (error) {
        if (typeof window !== 'undefined') {
          const savedTheme = localStorage.getItem('cloud-theme') || 'device';
          const savedView = localStorage.getItem('cloud-default-view') || 'details';
          const savedSort = localStorage.getItem('cloud-default-sort') || 'name';
          const savedImageQuality = localStorage.getItem('cloud-image-quality') || 'best';
          const savedUploadQuality = localStorage.getItem('cloud-upload-quality') || 'best';
          const savedThumbnailResolution = localStorage.getItem('cloud-thumbnail-resolution') || 'medium';
          const savedMenuLayoutStyle = localStorage.getItem('cloud-menu-layout-style') || 'compact-rail';

          setTheme(savedTheme);
          setDefaultView(savedView);
          setDefaultSort(savedSort);
          setImageQuality(savedImageQuality);
          setUploadQuality(savedUploadQuality);
          setThumbnailResolution(savedThumbnailResolution);
          setMenuLayoutStyle(savedMenuLayoutStyle);
          setInitialSettings({ theme: savedTheme, defaultView: savedView, defaultSort: savedSort, imageQuality: savedImageQuality, uploadQuality: savedUploadQuality, thumbnailResolution: savedThumbnailResolution, trashEnabled: true, trashRetentionDays: 30, menuLayoutStyle: savedMenuLayoutStyle });
          onMenuLayoutStyleChange?.(savedMenuLayoutStyle);
        }
      } finally {
        setSettingsLoaded(true);
      }
    };

    if (user) {
      loadSettings();
    }
  }, [user]);

  useEffect(() => {
    if (!settingsLoaded || !initialSettings) return;
    const changed = theme !== initialSettings.theme ||
      defaultView !== initialSettings.defaultView ||
      defaultSort !== initialSettings.defaultSort ||
      imageQuality !== initialSettings.imageQuality ||
      uploadQuality !== initialSettings.uploadQuality ||
      thumbnailResolution !== initialSettings.thumbnailResolution ||
      trashEnabled !== initialSettings.trashEnabled ||
      Number(trashRetentionDays) !== Number(initialSettings.trashRetentionDays) ||
      menuLayoutStyle !== (initialSettings.menuLayoutStyle || "compact-rail")
    setHasUnsavedChanges(changed);
  }, [theme, defaultView, defaultSort, imageQuality, uploadQuality, thumbnailResolution, trashEnabled, trashRetentionDays, menuLayoutStyle, initialSettings, settingsLoaded, user]);

  useEffect(() => {
    if (typeof window !== 'undefined' && settingsLoaded && theme) {
      const html = document.documentElement;

      html.removeAttribute('data-theme');
      html.removeAttribute('data-color-scheme');

      switch (theme) {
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

      if (onThemeChange) {
        onThemeChange(theme);
      }
    }
  }, [theme, settingsLoaded, onThemeChange]);

  useEffect(() => {
    if (settingsLoaded && !isMobile && defaultView) {
      if (onViewModeChange) {
        onViewModeChange(defaultView);
      }
    }
  }, [defaultView, onViewModeChange, settingsLoaded, isMobile]);

  useEffect(() => {
    if (settingsLoaded && defaultSort) {
      if (onSortByChange) {
        onSortByChange(defaultSort);
      }
    }
  }, [defaultSort, onSortByChange, settingsLoaded]);

  useEffect(() => {
    if (settingsLoaded && thumbnailResolution) {
      if (onThumbnailResolutionChange) {
        onThumbnailResolutionChange(thumbnailResolution);
      }
    }
  }, [thumbnailResolution, onThumbnailResolutionChange, settingsLoaded]);

  const loadSessionTokens = async () => {
    setTokensLoading(true);
    try {
      const response = await api.get('/api/user/client-tokens');
      if (response?.success) {
        setSessionTokens(Array.isArray(response.tokens) ? response.tokens : []);
      } else {
        addError('Failed to load session tokens.');
      }
    } catch {
      addError('Failed to load session tokens.');
    } finally {
      setTokensLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    loadSessionTokens();
  }, [user]);

  const loadSecurity = async () => {
    setSecurityLoading(true);
    try {
      const [providerResponse, passkeyResponse] = await Promise.all([
        api.get('/api/user/providers'),
        api.get('/api/user/passkeys')
      ]);
      if (providerResponse?.success) setLinkedProviders(providerResponse.providers);
      if (passkeyResponse?.success) setPasskeys(passkeyResponse.passkeys || []);
    } finally {
      setSecurityLoading(false);
    }
  };

  useEffect(() => {
    if (user && activeSection === 'security') loadSecurity();
  }, [user, activeSection]);

  const handleRegisterPasskey = async () => {
    const response = await registerPasskey(passkeyName);
    if (!response?.success) {
      addError('Passkey registration was not completed.');
      return;
    }
    addSuccess('Passkey added.');
    setPasskeyName("");
    loadSecurity();
  };

  const handleUnlinkProvider = async (provider) => {
    const response = await api.raw('DELETE', '/api/user/providers', { provider });
    if (!response.ok) {
      addError('Could not unlink this provider.');
      return;
    }
    addSuccess(`${provider[0].toUpperCase() + provider.slice(1)} unlinked.`);
    loadSecurity();
  };

  const handleDeletePasskey = async (id) => {
    const response = await api.raw('DELETE', '/api/user/passkeys', { id });
    if (!response.ok) {
      addError('Could not remove this passkey.');
      return;
    }
    addSuccess('Passkey removed.');
    setPasskeys((current) => current.filter((passkey) => passkey.id !== id));
  };

  const handleRevokeToken = async (tokenId) => {
    if (!tokenId) return;
    setRevokingTokenId(tokenId);

    const previous = sessionTokens;
    setSessionTokens((current) => current.filter((token) => token.tokenId !== tokenId));

    try {
      const response = await api.post('/api/user/client-tokens', { action: 'revoke', tokenId });
      if (!response?.success) {
        setSessionTokens(previous);
        addError('Failed to revoke token.');
        return;
      }

      if (Array.isArray(response.tokens)) {
        setSessionTokens(response.tokens);
      }
    } catch {
      setSessionTokens(previous);
      addError('Failed to revoke token.');
    } finally {
      setRevokingTokenId('');
    }
  };

  const handleClearRevokedTokens = async () => {
    setSessionActionLoading('clear_revoked');
    try {
      const response = await api.post('/api/user/client-tokens', { action: 'clear_revoked' });
      if (!response?.success) {
        addError('Failed to clear revoked tokens.');
        return;
      }

      if (Array.isArray(response.tokens)) {
        setSessionTokens(response.tokens);
      } else {
        await loadSessionTokens();
      }
    } catch {
      addError('Failed to clear revoked tokens.');
    } finally {
      setSessionActionLoading('');
    }
  };

  const handleRevokeAllOtherDevices = async () => {
    setSessionActionLoading('revoke_all_other');
    try {
      const response = await api.post('/api/user/client-tokens', { action: 'revoke_all_other' });
      if (!response?.success) {
        addError('Failed to revoke other devices.');
        return;
      }

      if (Array.isArray(response.tokens)) {
        setSessionTokens(response.tokens);
      } else {
        await loadSessionTokens();
      }
    } catch {
      addError('Failed to revoke other devices.');
    } finally {
      setSessionActionLoading('');
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword.trim()) {
      addError("Please enter your password");
      return;
    }

    setIsDeleting(true);
    try {
      const response = await api.post('/api/user/delete', {
        password: deletePassword
      });

      if (response.success) {
        if (response.emailSent === false) {
          addError('Your account was scheduled for deletion, but the notification email could not be sent.');
        } else {
          addSuccess('Your account has been disabled and scheduled for deletion in 30 days.');
        }
        await signout();
      } else {
        addError(response.message || "Failed to delete account. Please check your password.");
      }
    } catch (error) {
      addError("An error occurred while deleting your account. Please try again.");
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
      setDeletePassword("");
    }
  };

  const handleExportData = async () => {
    setIsExporting(true);
    setExportPhase('Preparing export archive...');
    setExportBytesDownloaded(0);
    setExportTotalBytes(0);
    setExportElapsedSeconds(0);

    try {
      const response = await api.raw('POST', '/api/user/export-data', {
        exportType: exportType
      });

      if (!response.ok) {
        let errorMessage = 'Failed to export data. Please try again.';
        try {
          const errorJson = await response.json();
          errorMessage = errorJson?.message || errorMessage;
        } catch {
        }
        addError(errorMessage);
        return;
      }

      const totalBytes = Number(response.headers.get('content-length') || 0);
      if (Number.isFinite(totalBytes) && totalBytes > 0) {
        setExportTotalBytes(totalBytes);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        addError('Export stream is not available in this browser.');
        return;
      }

      setExportPhase('Downloading archive...');
      const chunks = [];
      let downloaded = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        if (value) {
          chunks.push(value);
          downloaded += value.length;
          setExportBytesDownloaded(downloaded);
        }
      }

      const blob = new Blob(chunks, { type: response.headers.get('content-type') || 'application/zip' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cloud-export-${new Date().toISOString().split('T')[0]}.zip`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      addSuccess('Your data has been exported and downloaded successfully!');
      setShowExportModal(false);
    } catch (error) {
      addError(error?.message || "Failed to export data. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  useEffect(() => {
    if (!isExporting) return;

    const timer = setInterval(() => {
      setExportElapsedSeconds((current) => current + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isExporting]);

  const formatBytes = (bytes) => {
    if (!bytes || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const unitIndex = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    const normalized = bytes / Math.pow(1024, unitIndex);
    const precision = unitIndex === 0 ? 0 : normalized >= 100 ? 0 : normalized >= 10 ? 1 : 2;
    return `${normalized.toFixed(precision)} ${units[unitIndex]}`;
  };

  const hasKnownExportTotal = exportTotalBytes > 0;
  const exportProgressPercent = hasKnownExportTotal
    ? Math.min(100, Math.round((exportBytesDownloaded / exportTotalBytes) * 100))
    : 0;

  const themeOptions = [
    { value: "light", label: "Light", icon: <Sun size={18} /> },
    { value: "dark", label: "Dark", icon: <Moon size={18} /> },
    { value: "high-contrast", label: "High Contrast", icon: <Contrast size={18} /> },
    { value: "device", label: "System", icon: <Laptop size={18} /> }
  ];

  const viewOptions = [
    { value: "extraLargeIcons", label: "Extra Large Icons", icon: <ImageIcon size={18} /> },
    { value: "largeIcons", label: "Large Icons", icon: <Square size={18} /> },
    { value: "mediumIcons", label: "Medium Icons", icon: <SquareDot size={18} /> },
    { value: "smallIcons", label: "Small Icons", icon: <Grid3x3 size={18} /> },
    { value: "list", label: "List", icon: <List size={18} /> },
    { value: "details", label: "Details", icon: <BarChart3 size={18} /> },
    { value: "tiles", label: "Tiles", icon: <LayoutGrid size={18} /> }
  ];

  const sortOptions = [
    { value: "name", label: "Name" },
    { value: "date", label: "Date Modified" },
    { value: "size", label: "Size" },
    { value: "type", label: "Type" }
  ];

  const qualityOptions = [
    { value: "best", label: "Best Quality" },
    { value: "medium", label: "Medium Quality" },
    { value: "low", label: "Low Quality" }
  ];

  const thumbnailResolutionOptions = [
    { value: "high", label: "High (1920x1080)" },
    { value: "medium", label: "Medium (1280x720)" },
    { value: "low", label: "Low (854x480)" }
  ];

  const sections = [
    { id: "profile", label: "Profile", icon: <UserIcon size={20} /> },
    { id: "security", label: "Security", icon: <Shield size={20} /> },
    { id: "sessions", label: "Sessions", icon: <Shield size={20} /> },
    { id: "appearance", label: "Appearance", icon: <Palette size={20} /> },
    { id: "view", label: "View & Display", icon: <Eye size={20} /> },
    { id: "performance", label: "Performance", icon: <SettingsIcon size={20} /> },
    { id: "danger", label: "Danger Zone", icon: <AlertTriangle size={20} /> }
  ];

  const OptionButton = ({ option, selected, onChange }) => (
    <button
      className={`${style.optionButton} ${selected === option.value ? style.selected : ''}`}
      onClick={() => onChange(option.value)}
    >
      {option.icon && <span className={style.optionIcon}>{option.icon}</span>}
      <span className={style.optionLabel}>{t(option.label)}</span>
      {selected === option.value && <Check size={16} className={style.checkIcon} />}
    </button>
  );

  if (!settingsLoaded || !user) return <SoftLoading />;

  return (
    <>
      <div className={style.settings}>
        <div className={style.header}>
          <div className={style.headerTop}>
            <h1 className={style.title}>
              <SettingsIcon size={22} aria-hidden="true" />
              {t("Settings")}
            </h1>
            <button type="button" className={style.headerCloseButton} onClick={onClose}>
              {t("Close")}
            </button>
          </div>
          {hasUnsavedChanges && (
            <div className={style.unsavedBanner}>
              <span>{t("You have unsaved changes")}</span>
              <div className={style.bannerActions}>
                <button className={style.resetButton} onClick={handleResetSettings}>
                  <RotateCcw size={16} />
                  {t("Reset")}
                </button>
                <button
                  className={style.saveButton}
                  onClick={handleSaveAll}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <>
                      <SoftLoading />
                      {t("Saving...")}
                    </>
                  ) : (
                    <>
                      <SaveIcon size={16} />
                      {t("Save Changes")}
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
        <div className={style.content}>
          <div className={style.sidebar}>
            {sections.map(section => (
              <button
                key={section.id}
                className={`${style.sidebarItem} ${activeSection === section.id ? style.active : ''}`}
                onClick={() => setActiveSection(section.id)}
              >
                {section.icon}
                <span>{t(section.label)}</span>
              </button>
            ))}
          </div>

          <div className={style.mainContent}>
            {activeSection === "profile" && (
              <>
                <SettingCard
                  title="User Profile"
                  description="Manage your profile picture via Gravatar"
                >
                  <div className={style.profileSection}>
                    <div className={style.profileImageSection}>
                      <img
                        src={gravatar.url(user?.email || '', { s: "120", r: "pg", d: "identicon" })}
                        alt={t("Profile")}
                        className={style.profileImage}
                      />
                      <p className={style.gravatarInfo}>
                        {t("Your profile picture is managed through")} <a href="https://gravatar.com" target="_blank" rel="noopener noreferrer">Gravatar</a>
                      </p>
                    </div>
                    <div className={style.profileDetailsSection}>
                      <div className={style.profileActions}>
                        <a
                          href="https://gravatar.com/emails/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className={style.gravatarButton}
                        >
                          {t("Edit Profile on Gravatar")}
                        </a>
                      </div>
                    </div>
                  </div>
                </SettingCard>
              </>
            )}

            {activeSection === "appearance" && (
              <>
                <SettingCard
                  title={t("Language")}
                  description={t("Choose the language used throughout the app.")}
                >
                  <DropdownSelect
                    className={style.languageSelect}
                    value={language}
                    onChange={handleLanguageChange}
                    ariaLabel={t("Language")}
                    options={[
                      { value: "en_UK", label: t("English") },
                      { value: "pl_PL", label: t("Polish") }
                    ]}
                  />
                </SettingCard>
                <SettingCard
                  title={t("Theme")}
                  description={t("Choose the theme used throughout the app.")}
                >
                  <div className={style.optionGrid}>
                    {themeOptions.map(option => (
                      <OptionButton
                        key={option.value}
                        option={{ ...option, label: t(option.label) }}
                        selected={theme}
                        onChange={setTheme}
                      />
                    ))}
                  </div>
                </SettingCard>
                <SettingCard
                  title="Menu Navigation Style"
                  description="Choose whether menus use the slide animation or keep a static icon sidebar"
                >
                  <div className={style.optionList}>
                    <OptionButton
                      option={{ value: "slide-away", label: "Slide-away navigation" }}
                      selected={menuLayoutStyle}
                      onChange={(value) => {
                        setMenuLayoutStyle(value);
                        onMenuLayoutStyleChange?.(value);
                      }}
                    />
                    <OptionButton
                      option={{ value: "compact-rail", label: "Static icon sidebar" }}
                      selected={menuLayoutStyle}
                      onChange={(value) => {
                        setMenuLayoutStyle(value);
                        onMenuLayoutStyleChange?.(value);
                      }}
                    />
                  </div>
                </SettingCard>
              </>
            )}

            {activeSection === "security" && (
              <>
                <SettingCard
                  title="Passkeys"
                  description="Use a device passkey to sign in without a password."
                >
                  <div className={style.passkeySetup}>
                    <div className={style.passkeySetupIcon} aria-hidden="true">
                      <KeyRound size={20} />
                    </div>
                    <div className={style.passkeySetupBody}>
                      <div className={style.passkeySetupHeading}>
                        <strong>{t("Name this passkey")}</strong>
                        <span>{t("Choose a name you will recognize later.")}</span>
                      </div>
                      <div className={style.passkeySetupControls}>
                        <input
                          className={style.passkeyNameInput}
                          value={passkeyName}
                          onChange={(event) => setPasskeyName(event.target.value)}
                          maxLength={100}
                          placeholder={t("Laptop, phone, or security key")}
                          aria-label={t("Passkey name")}
                        />
                        <button className={style.passkeyAddButton} onClick={handleRegisterPasskey} disabled={securityLoading}>
                          <Plus size={16} />
                          {securityLoading ? t("Adding...") : t("Add passkey")}
                        </button>
                      </div>
                    </div>
                  </div>
                  {passkeys.length > 0 && (
                    <div className={style.sessionTokenList}>
                      {passkeys.map((passkey) => (
                        <div key={passkey.id} className={style.sessionTokenItem}>
                          <div className={style.sessionTokenMeta}>
                            <div className={style.sessionTokenTitle}>{passkey.name || t('Passkey')}</div>
                            <div className={style.sessionTokenDetails}>Added {new Date(passkey.createdAt).toLocaleString(getCurrentLocale())}</div>
                          </div>
                          <button className={style.dangerButton} onClick={() => handleDeletePasskey(passkey.id)}>{t("Remove")}</button>
                        </div>
                      ))}
                    </div>
                  )}
                </SettingCard>

                <SettingCard
                  title="Connected Providers"
                  description="Link another provider so you have another way to sign in."
                >
                  {['google', 'github', 'discord'].map((provider) => (
                    <div key={provider} className={style.sessionTokenItem}>
                      <div className={style.sessionTokenMeta}>
                        <div className={style.sessionTokenTitle}>{provider[0].toUpperCase() + provider.slice(1)}</div>
                        <div className={style.sessionTokenDetails}>{t(linkedProviders[provider] ? 'Connected' : 'Not connected')}</div>
                      </div>
                      {linkedProviders[provider] ? (
                        <button className={style.dangerButton} onClick={() => handleUnlinkProvider(provider)}>{t("Unlink")}</button>
                      ) : (
                        <button className={style.secondaryButton} onClick={() => linkProvider(provider)}>{t("Link")}</button>
                      )}
                    </div>
                  ))}
                </SettingCard>
              </>
            )}

            {activeSection === "sessions" && (
              <SettingCard
                title="Session Tokens"
                description="View and revoke active browser sessions for your account"
              >
                <div className={style.sessionActions}>
                  <button className={style.resetButton} onClick={loadSessionTokens} disabled={tokensLoading}>
                    {tokensLoading ? t('Loading...') : t('Refresh')}
                  </button>
                  <button
                    className={style.resetButton}
                    onClick={handleClearRevokedTokens}
                    disabled={sessionActionLoading === 'clear_revoked' || tokensLoading || !!revokingTokenId}
                  >
                    {sessionActionLoading === 'clear_revoked' ? t('Clearing...') : t('Clear Revoked Tokens')}
                  </button>
                  <button
                    className={style.dangerButton}
                    onClick={handleRevokeAllOtherDevices}
                    disabled={sessionActionLoading === 'revoke_all_other' || tokensLoading || !!revokingTokenId}
                  >
                    {sessionActionLoading === 'revoke_all_other' ? t('Revoking...') : t('Revoke Every Device')}
                  </button>
                </div>

                {sessionTokens.length === 0 && !tokensLoading ? (
                  <p className={style.sessionEmpty}>{t("No active session tokens found.")}</p>
                ) : (
                  <div className={style.sessionTokenList}>
                    {sessionTokens.map((token) => (
                      <div key={token.tokenId} className={style.sessionTokenItem}>
                        <div className={style.sessionTokenMeta}>
                          <div className={style.sessionTokenTitle}>{token.label || t('Web Session')}</div>
                          <div className={style.sessionTokenDetails}>
                            <span>{token.platform || 'unknown'}</span>
                            <span>•</span>
                            <span>{token.ipAddress || 'unknown ip'}</span>
                            <span>•</span>
                            <span>{t("Last used:")} {token.lastUsedAt ? new Date(token.lastUsedAt).toLocaleString(getCurrentLocale()) : 'n/a'}</span>
                            {token.tokenId === user?.tid ? (
                              <>
                                <span>•</span>
                                <span>{t("This Device")}</span>
                              </>
                            ) : null}
                          </div>
                        </div>
                        <button
                          className={style.dangerButton}
                          onClick={() => handleRevokeToken(token.tokenId)}
                          disabled={revokingTokenId === token.tokenId}
                        >
                          {revokingTokenId === token.tokenId ? t('Revoking...') : t('Revoke')}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </SettingCard>
            )}

            {activeSection === "view" && (
              <>
                {!isMobile && (
                  <SettingCard
                    title="Default View"
                    description="Choose your preferred view for file lists"
                  >
                    <div className={style.optionGrid}>
                      {viewOptions.map(option => (
                        <OptionButton
                          key={option.value}
                          option={option}
                          selected={defaultView}
                          onChange={setDefaultView}
                        />
                      ))}
                    </div>
                  </SettingCard>
                )}

                <SettingCard
                  title="Default Sort"
                  description="Choose how files are sorted by default"
                >
                  <div className={style.optionList}>
                    {sortOptions.map(option => (
                      <OptionButton
                        key={option.value}
                        option={option}
                        selected={defaultSort}
                        onChange={setDefaultSort}
                      />
                    ))}
                  </div>
                </SettingCard>

              </>
            )}

            {activeSection === "performance" && (
              <>
                <SettingCard
                  title="Image Quality"
                  description="Quality for viewing images in the file viewer"
                >
                  <div className={style.optionList}>
                    {qualityOptions.map(option => (
                      <OptionButton
                        key={option.value}
                        option={option}
                        selected={imageQuality}
                        onChange={setImageQuality}
                      />
                    ))}
                  </div>
                </SettingCard>

                <SettingCard
                  title="Upload Quality"
                  description="Quality for uploaded files (affects file size)"
                >
                  <div className={style.optionList}>
                    {qualityOptions.map(option => (
                      <OptionButton
                        key={option.value}
                        option={option}
                        selected={uploadQuality}
                        onChange={setUploadQuality}
                      />
                    ))}
                  </div>
                </SettingCard>

                <SettingCard
                  title="Thumbnail Resolution"
                  description="Resolution for thumbnail previews (affects loading speed)"
                >
                  <div className={style.optionList}>
                    {thumbnailResolutionOptions.map(option => (
                      <OptionButton
                        key={option.value}
                        option={option}
                        selected={thumbnailResolution}
                        onChange={setThumbnailResolution}
                      />
                    ))}
                  </div>
                </SettingCard>

                <SettingCard
                  title="Bin"
                  description="Move deleted files to the hidden bin before permanent deletion"
                >
                  <label className={style.shareCheckboxRow}>
                    <input type="checkbox" checked={trashEnabled} onChange={(event) => setTrashEnabled(event.target.checked)} />
                    <span>{t("Move deleted files to bin")}</span>
                  </label>
                  <label className={style.fieldLabel}>
                    {t("Keep deleted files for")}
                    <input
                      type="number"
                      min="1"
                      max="3650"
                      value={trashRetentionDays}
                      disabled={!trashEnabled}
                      onChange={(event) => setTrashRetentionDays(event.target.value)}
                    />
                    {t("days")}
                  </label>
                </SettingCard>
              </>
            )}

            {activeSection === "danger" && (
              <div className={style.dangerCard}>
                <SettingCard
                  title="Export Data"
                  description="Download a copy of all your files and database entries"
                >
                  <button
                    className={style.secondaryButton}
                    onClick={() => setShowExportModal(true)}
                  >
                    <Download size={18} />
                    {t("Download My Data")}
                  </button>
                </SettingCard>

                <SettingCard
                  title={t("Delete Account")}
                  description="Disable your account for 30 days, then permanently delete all data"
                >
                  <button
                    className={style.dangerButton}
                    onClick={() => setShowDeleteConfirm(true)}
                  >
                    <Trash2 size={18} />
                    {t("Delete My Account")}
                  </button>
                </SettingCard>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={showDeleteConfirm}
        title="Delete Account"
        onCancel={() => {
          setShowDeleteConfirm(false);
          setDeletePassword("");
        }}
        onConfirm={handleDeleteAccount}
        confirmLabel={isDeleting ? t("Deleting...") : t("Disable Account")}
        destructive={true}
        isLoading={isDeleting}
        message={
          <div className={style.deleteForm}>
            <p className={style.warningText}>
              <AlertTriangle size={18} />
              <span>{t("Your account will be disabled for 30 days. After that, all your data will be permanently deleted. You can cancel the deletion anytime within those 30 days.")}</span>
            </p>

            <p className={style.infoText}>
              {t("You can cancel deletion from the account-disabled page while the 30-day window is still active.")}
            </p>

            <div className={style.formGroup}>
              <label htmlFor="delete-password">{t("Enter your password to confirm:")}</label>
              <input
                id="delete-password"
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder={t("Your password")}
                className={style.formInput}
                disabled={isDeleting}
              />
            </div>
          </div>
        }
      />

      {showExportModal && (
        <div className={style.modalOverlay} role="dialog" aria-modal="true" onMouseDown={() => !isExporting && setShowExportModal(false)}>
          <div className={style.modal} onMouseDown={(event) => event.stopPropagation()}>
            <div className={style.modalHeader}>
              <h2>{t("Export Your Data")}</h2>
              <button
                className={style.closeButton}
                onClick={() => setShowExportModal(false)}
                disabled={isExporting}
              >
                <X size={24} />
              </button>
            </div>

            <div className={style.modalBody}>
              <p>{t("Select what data you would like to export:")}</p>

              {isExporting && (
                <div className={style.exportProgressContainer}>
                  <div className={style.exportProgressHeader}>
                    <strong>{exportPhase}</strong>
                    <span>{exportElapsedSeconds}s elapsed</span>
                  </div>
                  <div className={style.exportProgressTrack}>
                    <div
                      className={`${style.exportProgressFill} ${!hasKnownExportTotal ? style.indeterminateProgress : ''}`}
                      style={hasKnownExportTotal ? { width: `${exportProgressPercent}%` } : undefined}
                    />
                  </div>
                  <div className={style.exportProgressMeta}>
                    <span>
                      Downloaded {formatBytes(exportBytesDownloaded)}
                      {hasKnownExportTotal ? ` of ${formatBytes(exportTotalBytes)}` : ''}
                    </span>
                    {hasKnownExportTotal && <span>{exportProgressPercent}%</span>}
                  </div>
                </div>
              )}

              <div className={style.exportOptions}>
                <label className={style.exportOption}>
                  <input
                    type="radio"
                    value="files"
                    checked={exportType === 'files'}
                    onChange={(e) => setExportType(e.target.value)}
                    disabled={isExporting}
                  />
                  <span>
                    <strong>{t("All Cloud Stored Files")}</strong>
                    <small>{t("All your files and folders from cloud storage")}</small>
                  </span>
                </label>

                <label className={style.exportOption}>
                  <input
                    type="radio"
                    value="database"
                    checked={exportType === 'database'}
                    onChange={(e) => setExportType(e.target.value)}
                    disabled={isExporting}
                  />
                  <span>
                    <strong>{t("Database Entries")}</strong>
                    <small>{t("User info, settings, and metadata (password removed for security)")}</small>
                  </span>
                </label>

                <label className={style.exportOption}>
                  <input
                    type="radio"
                    value="both"
                    checked={exportType === 'both'}
                    onChange={(e) => setExportType(e.target.value)}
                    disabled={isExporting}
                  />
                  <span>
                    <strong>{t("Everything")}</strong>
                    <small>{t("All files and database entries combined")}</small>
                  </span>
                </label>
              </div>
            </div>

            <div className={style.modalFooter}>
              <button
                className={style.secondaryButton}
                onClick={() => setShowExportModal(false)}
                disabled={isExporting}
              >
                {t("Cancel")}
              </button>
              <button
                className={style.primaryButton}
                onClick={handleExportData}
                disabled={isExporting}
              >
                {isExporting ? t("Exporting...") : t("Download Export")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
