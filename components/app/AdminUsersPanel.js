// components/app/AdminUsersPanel.js

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/utils/api";
import { withBasePath } from "@/lib/basePath";
import { useAuth } from "@/context/AuthProvider";
import styles from "./AdminUsersPanel.module.css";
import shareStyles from "./ShareManager.module.css";
import { getCurrentLocale } from "@/lib/locale";
import ConfirmModal from "./ConfirmModal";
import { useToast } from "./ToastProvider";
import { useLanguage } from "@/context/LanguageProvider";
import { getPasswordRequirements } from "@/lib/passwordValidation";
import { Shield, Users, KeyRound, FolderOpen, Save, RefreshCw, ArrowLeftRight, UserPlus, Trash2, Ban, Share2, Link2, Pencil, MoreVertical, Plus, Minus, Mail, Check, X } from "lucide-react";
import DropdownSelect from "./DropdownSelect";

const defaultSettings = {
    theme: "device",
    language: "en_UK",
    defaultView: "details",
    defaultSort: "name",
    imageQuality: "best",
    uploadQuality: "best",
    thumbnailResolution: "medium",
    menuLayoutStyle: "compact-rail",
    trashEnabled: true,
    trashRetentionDays: 30,
};

function getAllowedEmails(allowedEmails) {
    try {
        const parsedEmails = JSON.parse(allowedEmails || "[]");
        return Array.isArray(parsedEmails) ? parsedEmails : [];
    } catch {
        return [];
    }
}

export default function AdminUsersPanel({ onClose, openToken }) {
    const { user } = useAuth();
    const { addSuccess, addError } = useToast();
    const { t } = useLanguage();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedUserId, setSelectedUserId] = useState(null);
    const [settings, setSettings] = useState(defaultSettings);
    const [newPassword, setNewPassword] = useState("");
    const [repeatNewPassword, setRepeatNewPassword] = useState("");
    const [savingSettings, setSavingSettings] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);
    const [impersonating, setImpersonating] = useState(false);
    const [signupEnabled, setSignupEnabled] = useState(true);
    const [defaultLanguage, setDefaultLanguage] = useState("en_UK");
    const [autoUpdateEnabled, setAutoUpdateEnabled] = useState(true);
    const [autoUpdateIntervalDays, setAutoUpdateIntervalDays] = useState("1");
    const [savingAutoUpdate, setSavingAutoUpdate] = useState(false);
    const [checkingForUpdates, setCheckingForUpdates] = useState(false);
    const [authProviders, setAuthProviders] = useState({ google: true, github: true, discord: true });
    const [oauthSettings, setOauthSettings] = useState({
        googleClientId: "",
        googleClientSecret: "",
        githubClientId: "",
        githubClientSecret: "",
        discordClientId: "",
        discordClientSecret: "",
        googleClientSecretConfigured: false,
        githubClientSecretConfigured: false,
        discordClientSecretConfigured: false
    });
    const [savingOAuth, setSavingOAuth] = useState(false);
    const [emailSettings, setEmailSettings] = useState({
        smtpHost: "",
        smtpPort: "",
        smtpSecure: false,
        smtpUser: "",
        smtpPassword: "",
        smtpFrom: "",
        smtpPasswordConfigured: false
    });
    const [savingEmail, setSavingEmail] = useState(false);
    const [newUserEmail, setNewUserEmail] = useState("");
    const [newUserPassword, setNewUserPassword] = useState("");
    const [repeatNewUserPassword, setRepeatNewUserPassword] = useState("");
    const [showCreateUser, setShowCreateUser] = useState(false);
    const [activeView, setActiveView] = useState("overview");
    const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
    const [providerToUnlink, setProviderToUnlink] = useState(null);
    const [unlinkingProvider, setUnlinkingProvider] = useState("");
    const [passkeyToRemove, setPasskeyToRemove] = useState(null);
    const [removingPasskey, setRemovingPasskey] = useState(false);
    const [shares, setShares] = useState([]);
    const [sharedAccessFolders, setSharedAccessFolders] = useState([]);
    const [sharedAccessFolderToRemove, setSharedAccessFolderToRemove] = useState(null);
    const [editingSharedAccessId, setEditingSharedAccessId] = useState(null);
    const [sharedAccessEdit, setSharedAccessEdit] = useState({ name: "", folderPath: "", allowedEmails: [] });
    const [savingSharedAccess, setSavingSharedAccess] = useState(false);
    const [selectedShareId, setSelectedShareId] = useState(null);
    const [shareSettings, setShareSettings] = useState({
        name: "",
        requireLogin: false,
        allowedEmails: "",
        passcode: "",
        clearPasscode: false,
        durationValue: "",
        durationUnit: "never"
    });
    const [showRemoveShareConfirm, setShowRemoveShareConfirm] = useState(false);
    const [shareDetails, setShareDetails] = useState(null);
    const [shareRowMenuId, setShareRowMenuId] = useState(null);
    const [editingShare, setEditingShare] = useState(false);
    const editorRef = useRef(null);

    const selectedUser = useMemo(() => users.find((item) => item.id === selectedUserId) || null, [users, selectedUserId]);
    const selectedShare = useMemo(() => shares.find((item) => item.id === selectedShareId) || null, [shares, selectedShareId]);
    const newUserPasswordRequirements = useMemo(
        () => getPasswordRequirements(newUserPassword, repeatNewUserPassword),
        [newUserPassword, repeatNewUserPassword]
    );
    const updatePasswordRequirements = useMemo(
        () => getPasswordRequirements(newPassword, repeatNewPassword),
        [newPassword, repeatNewPassword]
    );

    useEffect(() => {
        setActiveView("overview");
        setShowCreateUser(false);
        setShowRemoveConfirm(false);
        setShowRemoveShareConfirm(false);
        setAuthProviders({ google: true, github: true, discord: true });
        setOauthSettings((current) => ({ ...current, googleClientSecret: "", githubClientSecret: "", discordClientSecret: "" }));
    }, [openToken]);

    const loadUsers = async () => {
        setLoading(true);
        setError("");
        const response = await api.get("/api/admin/users");
        if (!response?.success) {
            setError(response?.message || t("Failed to load users"));
            setLoading(false);
            return;
        }

        setUsers(Array.isArray(response.users) ? response.users : []);
        if (!selectedUserId && response.users?.length > 0) {
            setSelectedUserId(response.users[0].id);
        }
        setLoading(false);
    };

    const loadShares = async () => {
        setLoading(true);
        setError("");
        const response = await api.get("/api/admin/shares");
        if (!response?.success) {
            setError(response?.message || t("Failed to load share links"));
            setLoading(false);
            return;
        }
        setShares(Array.isArray(response.shares) ? response.shares : []);
        if (!selectedShareId && response.shares?.length > 0) setSelectedShareId(response.shares[0].id);
        setLoading(false);
    };

    const loadSharedAccessFolders = async () => {
        setLoading(true);
        setError("");
        const response = await api.get("/api/admin/shared-access");
        if (!response?.success) {
            setError(response?.message || t("Failed to load shared access folders"));
            setLoading(false);
            return;
        }
        setSharedAccessFolders(Array.isArray(response.shares) ? response.shares : []);
        setLoading(false);
    };

    useEffect(() => {
        loadUsers();
        api.get("/api/admin/settings").then((response) => {
            if (response?.success) {
                setSignupEnabled(response.settings.signupEnabled);
                setDefaultLanguage(response.settings.defaultLanguage || "en_UK");
                setAutoUpdateEnabled(response.settings.autoUpdateEnabled !== false);
                setAutoUpdateIntervalDays(String(response.settings.autoUpdateIntervalDays || 1));
                setAuthProviders({
                    google: response.settings.googleAuthEnabled !== false,
                    github: response.settings.githubAuthEnabled !== false,
                    discord: response.settings.discordAuthEnabled !== false
                });
                setOauthSettings({
                    googleClientId: response.settings.googleClientId || "",
                    googleClientSecret: "",
                    githubClientId: response.settings.githubClientId || "",
                    githubClientSecret: "",
                    discordClientId: response.settings.discordClientId || "",
                    discordClientSecret: "",
                    googleClientSecretConfigured: response.settings.googleClientSecretConfigured,
                    githubClientSecretConfigured: response.settings.githubClientSecretConfigured,
                    discordClientSecretConfigured: response.settings.discordClientSecretConfigured
                });
                setEmailSettings({
                    smtpHost: response.settings.smtpHost || "",
                    smtpPort: response.settings.smtpPort || "",
                    smtpSecure: response.settings.smtpSecure === true,
                    smtpUser: response.settings.smtpUser || "",
                    smtpPassword: "",
                    smtpFrom: response.settings.smtpFrom || "",
                    smtpPasswordConfigured: response.settings.smtpPasswordConfigured
                });
            }
        });
    }, []);

    useEffect(() => {
        if (editorRef.current) editorRef.current.scrollTop = 0;
    }, [selectedUserId]);

    useEffect(() => {
        if (activeView === "shares") loadShares();
        if (activeView === "sharedAccess") loadSharedAccessFolders();
    }, [activeView]);

    const createUser = async () => {
        if (!newUserPasswordRequirements.matching) return addError(t("Passwords do not match."));
        if (!Object.values(newUserPasswordRequirements).every(Boolean)) return addError(t("Password does not meet all requirements."));
        const response = await api.post("/api/admin/users", { email: newUserEmail, password: newUserPassword });
        if (!response?.success) return addError(response?.message || t("Failed to create user"));
        addSuccess(t("User created"));
        setNewUserEmail("");
        setNewUserPassword("");
        setRepeatNewUserPassword("");
        setShowCreateUser(false);
        loadUsers();
    };

    const updateUser = async (changes) => {
        if (!selectedUser) return;
        const response = await api.patch(`/api/admin/users/${selectedUser.id}`, changes);
        if (!response?.success) {
            return addError(response?.code === "first_admin_protected"
                ? t("The first administrator account cannot be disabled, demoted, or removed.")
                : response?.message || t("Failed to update user"));
        }
        if (changes.isDisabled !== undefined && response.emailSent === false) {
            addError(`${changes.isDisabled ? t("Account disabled") : t("Account enabled")}, ${t("but the notification email could not be sent.")}`);
        } else {
            addSuccess(t("User updated"));
        }
        loadUsers();
    };

    const removeUser = async () => {
        if (!selectedUser) return;
        const response = await api.delete(`/api/admin/users/${selectedUser.id}`);
        if (!response?.success) {
            return addError(response?.code === "first_admin_protected"
                ? t("The first administrator account cannot be disabled, demoted, or removed.")
                : response?.message || t("Failed to remove user"));
        }
        setSelectedUserId(null);
        setShowRemoveConfirm(false);
        if (response.emailSent === false) {
            addError(`${t("User removed")}, ${t("but the notification email could not be sent.")}`);
        } else {
            addSuccess(t("User removed"));
        }
        loadUsers();
    };

    const unlinkUserProvider = async () => {
        if (!selectedUser || !providerToUnlink) return;
        setUnlinkingProvider(providerToUnlink);
        try {
            const response = await api.raw("DELETE", `/api/admin/users/${selectedUser.id}/providers`, { provider: providerToUnlink });
            const result = await response.json();
            if (!response.ok) {
                setProviderToUnlink(null);
                return addError(result?.message || t("Failed to remove OAuth login"));
            }

            setUsers((current) => current.map((entry) => entry.id === selectedUser.id
                ? { ...entry, ...result.user }
                : entry));
            setProviderToUnlink(null);
            addSuccess(t("OAuth login removed"));
        } catch (error) {
            addError(error?.message || t("Failed to remove OAuth login"));
        } finally {
            setUnlinkingProvider("");
        }
    };

    const removeUserPasskey = async () => {
        if (!selectedUser || !passkeyToRemove) return;
        setRemovingPasskey(true);
        try {
            const response = await api.raw("DELETE", `/api/admin/users/${selectedUser.id}/passkeys`, { id: passkeyToRemove.id });
            const result = await response.json();
            if (!response.ok) {
                return addError(result?.message || t("Failed to remove passkey"));
            }

            setUsers((current) => current.map((entry) => entry.id === selectedUser.id
                ? { ...entry, passkeys: entry.passkeys.filter((passkey) => passkey.id !== passkeyToRemove.id) }
                : entry));
            setPasskeyToRemove(null);
            addSuccess(t("Passkey removed"));
        } catch (error) {
            addError(error?.message || t("Failed to remove passkey"));
        } finally {
            setRemovingPasskey(false);
        }
    };

    const updateSignupPolicy = async (enabled) => {
        const response = await api.post("/api/admin/settings", { signupEnabled: enabled });
        if (response?.success) setSignupEnabled(enabled);
        else addError(response?.message || t("Failed to update signup policy"));
    };

    const updateAutoUpdateEnabled = async (enabled) => {
        const response = await api.post("/api/admin/settings", { autoUpdateEnabled: enabled });
        if (response?.success) {
            setAutoUpdateEnabled(response.settings.autoUpdateEnabled);
            addSuccess(t("Automatic update setting saved"));
        } else {
            addError(response?.message || t("Failed to save automatic update settings"));
        }
    };

    const saveAutoUpdateInterval = async () => {
        const intervalDays = Number(autoUpdateIntervalDays);
        if (!Number.isInteger(intervalDays) || intervalDays < 1 || intervalDays > 365) {
            addError(t("Update interval must be between 1 and 365 days"));
            return;
        }

        setSavingAutoUpdate(true);
        const response = await api.post("/api/admin/settings", { autoUpdateIntervalDays: intervalDays });
        setSavingAutoUpdate(false);
        if (!response?.success) return addError(response?.message || t("Failed to save automatic update settings"));
        setAutoUpdateIntervalDays(String(response.settings.autoUpdateIntervalDays));
        addSuccess(t("Automatic update setting saved"));
    };

    const checkForUpdates = async () => {
        setCheckingForUpdates(true);
        try {
            const response = await api.post("/api/admin/updates/check");
            if (!response?.success) {
                addError(response?.message || t("Failed to check for updates"));
                return;
            }

            if (response.status === "up-to-date") {
                addSuccess(t("Cloud is up to date"));
            } else if (response.status === "update-available") {
                addSuccess(`${t("Update found. It will install after active transfers and the cooldown.")} (${response.version})`);
            } else if (response.status === "updates-disabled") {
                addSuccess(`${t("An update is available, but automatic updates are disabled.")} (${response.version})`);
            } else if (response.status === "in-progress") {
                addSuccess(t("An automatic update is already in progress"));
            } else {
                addError(t("Failed to check for updates"));
            }
        } finally {
            setCheckingForUpdates(false);
        }
    };

    const updateDefaultLanguage = async (language) => {
        const response = await api.post("/api/admin/settings", { defaultLanguage: language });
        if (!response?.success) return addError(response?.message || t("Failed to update default language"));
        setDefaultLanguage(response.settings.defaultLanguage);
        addSuccess(t("Default language updated"));
    };

    const updateAuthProvider = async (provider, enabled) => {
        const key = `${provider}AuthEnabled`;
        const response = await api.post("/api/admin/settings", { [key]: enabled });
        if (response?.success) setAuthProviders((current) => ({ ...current, [provider]: enabled }));
        else addError(response?.message || t("Failed to update authentication provider"));
    };

    const saveOAuthSettings = async () => {
        setSavingOAuth(true);
        const response = await api.post("/api/admin/settings", oauthSettings);
        setSavingOAuth(false);
        if (!response?.success) return addError(response?.message || t("Failed to save OAuth settings"));
        setOauthSettings((current) => ({
            ...current,
            googleClientSecret: "",
            githubClientSecret: "",
            discordClientSecret: "",
            googleClientSecretConfigured: response.settings.googleClientSecretConfigured,
            githubClientSecretConfigured: response.settings.githubClientSecretConfigured,
            discordClientSecretConfigured: response.settings.discordClientSecretConfigured
        }));
        addSuccess(t("OAuth settings saved"));
    };

    const saveEmailSettings = async () => {
        setSavingEmail(true);
        const response = await api.post("/api/admin/settings", emailSettings);
        setSavingEmail(false);
        if (!response?.success) return addError(response?.message || t("Failed to save email settings"));
        setEmailSettings((current) => ({
            ...current,
            smtpPassword: "",
            smtpPasswordConfigured: response.settings.smtpPasswordConfigured
        }));
        addSuccess(t("Email settings saved"));
    };

    useEffect(() => {
        if (!selectedUser) return;
        setSettings({
            theme: selectedUser.settings?.theme || defaultSettings.theme,
            language: String(selectedUser.settings?.language || defaultLanguage).toLowerCase().startsWith("pl") ? "pl_PL" : "en_UK",
            defaultView: selectedUser.settings?.defaultView || defaultSettings.defaultView,
            defaultSort: selectedUser.settings?.defaultSort || defaultSettings.defaultSort,
            imageQuality: selectedUser.settings?.imageQuality || defaultSettings.imageQuality,
            uploadQuality: selectedUser.settings?.uploadQuality || defaultSettings.uploadQuality,
            thumbnailResolution: selectedUser.settings?.thumbnailResolution || defaultSettings.thumbnailResolution,
            menuLayoutStyle: selectedUser.settings?.menuLayoutStyle || defaultSettings.menuLayoutStyle,
            trashEnabled: selectedUser.settings?.trashEnabled ?? defaultSettings.trashEnabled,
            trashRetentionDays: selectedUser.settings?.trashRetentionDays ?? defaultSettings.trashRetentionDays,
        });
        setNewPassword("");
        setRepeatNewPassword("");
    }, [selectedUser?.id, defaultLanguage]);

    useEffect(() => {
        if (!selectedShare) return;
        const remainingHours = selectedShare.expiresAt
            ? Math.max(1, Math.ceil((new Date(selectedShare.expiresAt).getTime() - Date.now()) / 3600000))
            : "";
        const durationUnit = remainingHours === "" ? "never" : remainingHours % (24 * 7) === 0 ? "weeks" : remainingHours % 24 === 0 ? "days" : "hours";
        const durationValue = remainingHours === "" ? "" : durationUnit === "weeks" ? remainingHours / (24 * 7) : durationUnit === "days" ? remainingHours / 24 : remainingHours;
        setShareSettings({
            name: selectedShare.name || "",
            requireLogin: Boolean(selectedShare.requireLogin),
            allowedEmails: (selectedShare.allowedEmails || []).join(", "),
            passcode: "",
            clearPasscode: false,
            durationValue,
            durationUnit
        });
        setShareDetails(null);
        setEditingShare(false);
        api.get(`/api/admin/shares/${selectedShare.id}`).then((response) => {
            if (response?.success) setShareDetails(response.share);
        });
    }, [selectedShare?.id]);

    const saveShareSettings = async () => {
        if (!selectedShare) return;
        const response = await api.patch(`/api/admin/shares/${selectedShare.id}`, {
            name: shareSettings.name,
            requireLogin: shareSettings.requireLogin,
            allowedEmails: shareSettings.allowedEmails.split(",").map((email) => email.trim()).filter(Boolean),
            passcode: shareSettings.passcode,
            clearPasscode: shareSettings.clearPasscode,
            durationValue: shareSettings.durationValue,
            durationUnit: shareSettings.durationUnit
        });
        if (!response?.success) return addError(response?.message || t("Failed to update share link"));
        addSuccess(t("Share link updated"));
        await loadShares();
    };

    const removeShare = async () => {
        if (!selectedShare) return;
        const response = await api.delete(`/api/admin/shares/${selectedShare.id}`);
        if (!response?.success) return addError(response?.message || t("Failed to remove share link"));
        setSelectedShareId(null);
        setShowRemoveShareConfirm(false);
        addSuccess(t("Share link removed"));
        await loadShares();
    };

    const removeSharedAccessFolder = async () => {
        if (!sharedAccessFolderToRemove) return;
        const response = await api.delete(`/api/admin/shared-access/${sharedAccessFolderToRemove.id}`);
        if (!response?.success) return addError(response?.message || t("Failed to remove shared access folder"));
        setSharedAccessFolderToRemove(null);
        addSuccess(t("Shared access folder removed"));
        await loadSharedAccessFolders();
    };

    const editSharedAccessFolder = (share) => {
        setEditingSharedAccessId(share.id);
        setSharedAccessEdit({
            name: share.name || "",
            folderPath: share.folderPath || "",
            allowedEmails: getAllowedEmails(share.allowedEmails)
        });
    };

    const saveSharedAccessFolder = async (shareId) => {
        setSavingSharedAccess(true);
        const response = await api.patch(`/api/admin/shared-access/${shareId}`, {
            ...sharedAccessEdit,
            allowedEmails: sharedAccessEdit.allowedEmails.map((email) => email.trim()).filter(Boolean)
        });
        setSavingSharedAccess(false);
        if (!response?.success) return addError(response?.message || t("Failed to update shared access folder"));
        setEditingSharedAccessId(null);
        addSuccess(t("Shared access folder updated"));
        await loadSharedAccessFolders();
    };

    const copyShareLink = async (token) => {
        const link = `${window.location.origin}${withBasePath(`/shared/${token}`)}`;
        try {
            await navigator.clipboard.writeText(link);
            addSuccess(t("Share link copied"));
        } catch {
            addError(t("Failed to copy share link"));
        }
    };

    const handleSaveSettings = async () => {
        if (!selectedUser) return;
        setSavingSettings(true);
        const response = await api.post(`/api/admin/users/${selectedUser.id}/settings`, settings);
        setSavingSettings(false);
        if (!response?.success) {
            addError(response?.message || t("Failed to save settings"));
            return;
        }
        addSuccess(t("Settings saved"));
        await loadUsers();
    };

    const handleUpdatePassword = async () => {
        if (!selectedUser || !newPassword.trim()) return;
        if (!updatePasswordRequirements.matching) return addError(t("Passwords do not match."));
        if (!Object.values(updatePasswordRequirements).every(Boolean)) return addError(t("Password does not meet all requirements."));
        setSavingPassword(true);
        const response = await api.post(`/api/admin/users/${selectedUser.id}/password`, { password: newPassword });
        setSavingPassword(false);
        if (!response?.success) {
            addError(response?.message || t("Failed to update password"));
            return;
        }
        addSuccess(t("Password updated"));
        setNewPassword("");
        setRepeatNewPassword("");
    };

    const handleViewAsUser = async () => {
        if (!selectedUser) return;
        setImpersonating(true);
        const response = await api.post("/api/admin/impersonate", { userId: selectedUser.id });
        setImpersonating(false);
        if (!response?.success) {
            addError(response?.message || t("Failed to open user files"));
            return;
        }
        window.location.href = withBasePath("/");
    };

    const handleStopImpersonation = async () => {
        setImpersonating(true);
        const response = await api.post("/api/admin/impersonate/stop", {});
        setImpersonating(false);
        if (!response?.success) {
            addError(response?.message || t("Failed to restore admin session"));
            return;
        }
        window.location.href = withBasePath("/");
    };

    return (
        <div className={styles.panel}>
            <div className={styles.header}>
                <h2>{activeView === "shares" || activeView === "sharedAccess" ? <Share2 size={22} /> : activeView === "auth" ? <KeyRound size={22} /> : activeView === "email" ? <Mail size={22} /> : <Users size={22} />} {activeView === "users" ? t("Manage Users") : activeView === "shares" ? t("Manage Share Links") : activeView === "sharedAccess" ? t("Shared Access Folders") : activeView === "auth" ? t("Authentication Providers") : activeView === "email" ? t("Email Configuration") : t("Admin Panel")}</h2>
                <div className={styles.headerActions}>
                    {user?.impersonatorId && (
                        <button type="button" onClick={handleStopImpersonation} disabled={impersonating} className={styles.secondaryButton}>
                            <ArrowLeftRight size={16} /> {t("Return To Admin")}
                        </button>
                    )}
                    {activeView === "users" ? (
                        <>
                            <button type="button" onClick={() => setActiveView("overview")} className={styles.secondaryButton}>{t("Back")}</button>
                            <button type="button" onClick={loadUsers} disabled={loading} className={styles.secondaryButton}>
                                <RefreshCw size={16} /> Refresh
                            </button>
                            <button type="button" onClick={() => setShowCreateUser(true)} className={styles.secondaryButton}><UserPlus size={16} /> {t("Create User")}</button>
                        </>
                    ) : activeView === "shares" || activeView === "sharedAccess" ? (
                        <>
                            <button type="button" onClick={() => setActiveView("overview")} className={styles.secondaryButton}>{t("Back")}</button>
                            <button type="button" onClick={activeView === "sharedAccess" ? loadSharedAccessFolders : loadShares} disabled={loading} className={styles.secondaryButton}><RefreshCw size={16} /> {t("Refresh")}</button>
                        </>
                    ) : activeView === "auth" || activeView === "email" ? (
                        <button type="button" onClick={() => setActiveView("overview")} className={styles.secondaryButton}>{t("Back")}</button>
                    ) : (
                        null
                    )}
                    <button type="button" onClick={onClose} className={styles.secondaryButton}>{t("Close")}</button>
                </div>
            </div>

            {activeView === "overview" && (
                <div className={styles.overview}>
                    <div className={styles.card}>
                        <h4>{t("Registration")}</h4>
                        <p className={styles.cardDescription}>{t("Control whether anyone can create accounts on their own.")}</p>
                        <label><input type="checkbox" checked={signupEnabled} onChange={(event) => updateSignupPolicy(event.target.checked)} /> {t("Allow public sign up")}</label>
                    </div>
                    <div className={styles.card}>
                        <h4>{t("Default Language")}</h4>
                        <p className={styles.cardDescription}>{t("Choose the default language for visitors and new user profiles. Existing user language choices remain unchanged.")}</p>
                        <label>
                            {t("Language")}
                            <DropdownSelect
                                className={styles.dropdownSelect}
                                value={defaultLanguage}
                                onChange={updateDefaultLanguage}
                                ariaLabel={t("Default Language")}
                                options={[
                                    { value: "en_UK", label: t("English (UK)") },
                                    { value: "pl_PL", label: t("Polish") }
                                ]}
                            />
                        </label>
                    </div>
                    <div className={styles.card}>
                        <h4>{t("Automatic Updates")}</h4>
                        <p className={styles.cardDescription}>{t("Check official Cloud GitHub releases automatically. Updates wait for active file transfers, then allow a 20-minute cooldown before restarting.")}</p>
                        <label>
                            <input type="checkbox" checked={autoUpdateEnabled} onChange={(event) => updateAutoUpdateEnabled(event.target.checked)} />
                            {t("Enable automatic updates")}
                        </label>
                        <div className={styles.fields}>
                            <label>
                                {t("Check for updates every (days)")}
                                <input
                                    type="number"
                                    min="1"
                                    max="365"
                                    step="1"
                                    value={autoUpdateIntervalDays}
                                    onChange={(event) => setAutoUpdateIntervalDays(event.target.value)}
                                />
                            </label>
                        </div>
                        <div className={styles.autoUpdateActions}>
                            <button type="button" onClick={saveAutoUpdateInterval} disabled={savingAutoUpdate} className={styles.primaryButton}>
                                <Save size={16} /> {savingAutoUpdate ? t("Saving...") : t("Save Update Interval")}
                            </button>
                            <button type="button" onClick={checkForUpdates} disabled={checkingForUpdates} className={styles.secondaryButton}>
                                <RefreshCw size={16} /> {checkingForUpdates ? t("Checking for updates...") : t("Check for updates")}
                            </button>
                        </div>
                    </div>
                    <button type="button" className={`${styles.manageUsersCard} ${styles.mobileSettingTile}`} onClick={() => setActiveView("auth")}>
                        <KeyRound size={24} />
                        <span><strong>{t("Authentication Providers")}</strong><small>{t("Configure Google, GitHub, and Discord sign-in.")}</small></span>
                    </button>
                    <button type="button" className={`${styles.manageUsersCard} ${styles.mobileSettingTile}`} onClick={() => setActiveView("email")}>
                        <Mail size={24} />
                        <span><strong>{t("Email")}</strong><small>{t("Configure SMTP delivery for password reset messages.")}</small></span>
                    </button>
                    <div className={`${styles.card} ${styles.desktopSettingCard}`}>
                        <h4>{t("Authentication Providers")}</h4>
                        <p className={styles.cardDescription}>{t("Disabled providers are removed from login and sign-up and blocked from starting OAuth.")}</p>
                        <section className={styles.providerSection}>
                            <div className={styles.providerHeader}>
                                <h5>Google</h5>
                                <label><input type="checkbox" checked={authProviders.google} onChange={(event) => updateAuthProvider("google", event.target.checked)} /> {t("Enable auth")}</label>
                            </div>
                            <div className={styles.providerFields}>
                                <label>{t("Client ID")}<input disabled={!authProviders.google} className={!authProviders.google ? styles.disabledInput : ""} value={oauthSettings.googleClientId} onChange={(event) => setOauthSettings((current) => ({ ...current, googleClientId: event.target.value }))} /></label>
                                <label>{t("Client Secret")}<input disabled={!authProviders.google} className={!authProviders.google ? styles.disabledInput : ""} type="password" value={oauthSettings.googleClientSecret} onChange={(event) => setOauthSettings((current) => ({ ...current, googleClientSecret: event.target.value }))} placeholder={oauthSettings.googleClientSecretConfigured ? t("Configured") : t("Not configured")} /></label>
                            </div>
                        </section>
                        <section className={styles.providerSection}>
                            <div className={styles.providerHeader}>
                                <h5>GitHub</h5>
                                <label><input type="checkbox" checked={authProviders.github} onChange={(event) => updateAuthProvider("github", event.target.checked)} /> {t("Enable auth")}</label>
                            </div>
                            <div className={styles.providerFields}>
                                <label>{t("Client ID")}<input disabled={!authProviders.github} className={!authProviders.github ? styles.disabledInput : ""} value={oauthSettings.githubClientId} onChange={(event) => setOauthSettings((current) => ({ ...current, githubClientId: event.target.value }))} /></label>
                                <label>{t("Client Secret")}<input disabled={!authProviders.github} className={!authProviders.github ? styles.disabledInput : ""} type="password" value={oauthSettings.githubClientSecret} onChange={(event) => setOauthSettings((current) => ({ ...current, githubClientSecret: event.target.value }))} placeholder={oauthSettings.githubClientSecretConfigured ? t("Configured") : t("Not configured")} /></label>
                            </div>
                        </section>
                        <section className={styles.providerSection}>
                            <div className={styles.providerHeader}>
                                <h5>Discord</h5>
                                <label><input type="checkbox" checked={authProviders.discord} onChange={(event) => updateAuthProvider("discord", event.target.checked)} /> {t("Enable auth")}</label>
                            </div>
                            <div className={styles.providerFields}>
                                <label>{t("Client ID")}<input disabled={!authProviders.discord} className={!authProviders.discord ? styles.disabledInput : ""} value={oauthSettings.discordClientId} onChange={(event) => setOauthSettings((current) => ({ ...current, discordClientId: event.target.value }))} /></label>
                                <label>{t("Client Secret")}<input disabled={!authProviders.discord} className={!authProviders.discord ? styles.disabledInput : ""} type="password" value={oauthSettings.discordClientSecret} onChange={(event) => setOauthSettings((current) => ({ ...current, discordClientSecret: event.target.value }))} placeholder={oauthSettings.discordClientSecretConfigured ? t("Configured") : t("Not configured")} /></label>
                            </div>
                        </section>
                        <p className={styles.cardDescription}>{t("Client secrets are write-only. Leave a secret blank to keep the current value.")}</p>
                        <button type="button" onClick={saveOAuthSettings} disabled={savingOAuth} className={styles.primaryButton}><Save size={16} /> {savingOAuth ? t("Saving...") : t("Save OAuth Credentials")}</button>
                    </div>
                    <div className={`${styles.card} ${styles.desktopSettingCard}`}>
                        <h4>{t("SMTP Email Delivery")}</h4>
                        <p className={styles.cardDescription}>{t("Configure the mail server used to send emails related to Cloud Storage.")}</p>
                        <div className={styles.fields}>
                            <label>{t("SMTP Host")}<input value={emailSettings.smtpHost} onChange={(event) => setEmailSettings((current) => ({ ...current, smtpHost: event.target.value }))} autoComplete="off" /></label>
                            <label>{t("SMTP Port")}<input type="number" min="1" max="65535" value={emailSettings.smtpPort} onChange={(event) => setEmailSettings((current) => ({ ...current, smtpPort: event.target.value }))} /></label>
                            <label>{t("SMTP Username")}<input value={emailSettings.smtpUser} onChange={(event) => setEmailSettings((current) => ({ ...current, smtpUser: event.target.value }))} autoComplete="off" /></label>
                            <label>{t("SMTP Password")}<input type="password" value={emailSettings.smtpPassword} onChange={(event) => setEmailSettings((current) => ({ ...current, smtpPassword: event.target.value }))} placeholder={emailSettings.smtpPasswordConfigured ? t("Configured") : t("Not configured")} autoComplete="new-password" /></label>
                            <label>{t("From Address")}<input type="email" value={emailSettings.smtpFrom} onChange={(event) => setEmailSettings((current) => ({ ...current, smtpFrom: event.target.value }))} /></label>
                            <label><input type="checkbox" checked={emailSettings.smtpSecure} onChange={(event) => setEmailSettings((current) => ({ ...current, smtpSecure: event.target.checked }))} /> {t("Use secure SMTP (TLS)")}</label>
                        </div>
                        <p className={styles.cardDescription}>{t("The SMTP password is write-only. Leave it blank to keep the current value.")}</p>
                        <button type="button" onClick={saveEmailSettings} disabled={savingEmail} className={styles.primaryButton}><Save size={16} /> {savingEmail ? t("Saving...") : t("Save Email Settings")}</button>
                    </div>
                    <button type="button" className={styles.manageUsersCard} onClick={() => setActiveView("users")}>
                        <Users size={24} />
                        <span><strong>{t("Manage Users")}</strong><small>{t("View accounts, update access, manage settings, or remove users.")}</small></span>
                    </button>
                    <button type="button" className={styles.manageUsersCard} onClick={() => setActiveView("shares")}>
                        <Share2 size={24} />
                        <span><strong>{t("Manage Share Links")}</strong><small>{t("View active links, copy them, edit access settings, or remove them.")}</small></span>
                    </button>
                    <button type="button" className={styles.manageUsersCard} onClick={() => setActiveView("sharedAccess")}>
                        <FolderOpen size={24} />
                        <span><strong>{t("Shared Access Folders")}</strong><small>{t("Review shared folders and revoke access when needed.")}</small></span>
                    </button>
                </div>
            )}

            {activeView === "auth" && (
                <div className={styles.overview}>
                    <div className={styles.card}>
                        <h4>{t("Authentication Providers")}</h4>
                        <p className={styles.cardDescription}>{t("Disabled providers are removed from login and sign-up and blocked from starting OAuth.")}</p>
                        {[
                            ["google", "Google"],
                            ["github", "GitHub"],
                            ["discord", "Discord"]
                        ].map(([provider, label]) => (
                            <section className={styles.providerSection} key={provider}>
                                <div className={styles.providerHeader}>
                                    <h5>{label}</h5>
                                    <label><input type="checkbox" checked={authProviders[provider]} onChange={(event) => updateAuthProvider(provider, event.target.checked)} /> {t("Enable auth")}</label>
                                </div>
                                <div className={styles.providerFields}>
                                    <label>{t("Client ID")}<input disabled={!authProviders[provider]} className={!authProviders[provider] ? styles.disabledInput : ""} value={oauthSettings[`${provider}ClientId`]} onChange={(event) => setOauthSettings((current) => ({ ...current, [`${provider}ClientId`]: event.target.value }))} /></label>
                                    <label>{t("Client Secret")}<input disabled={!authProviders[provider]} className={!authProviders[provider] ? styles.disabledInput : ""} type="password" value={oauthSettings[`${provider}ClientSecret`]} onChange={(event) => setOauthSettings((current) => ({ ...current, [`${provider}ClientSecret`]: event.target.value }))} placeholder={oauthSettings[`${provider}ClientSecretConfigured`] ? t("Configured") : t("Not configured")} /></label>
                                </div>
                            </section>
                        ))}
                        <p className={styles.cardDescription}>{t("Client secrets are write-only. Leave a secret blank to keep the current value.")}</p>
                        <button type="button" onClick={saveOAuthSettings} disabled={savingOAuth} className={styles.primaryButton}><Save size={16} /> {savingOAuth ? t("Saving...") : t("Save OAuth Credentials")}</button>
                    </div>
                </div>
            )}

            {activeView === "email" && (
                <div className={styles.overview}>
                    <div className={styles.card}>
                        <h4>{t("SMTP Email Delivery")}</h4>
                        <p className={styles.cardDescription}>{t("Configure the mail server used to send emails related to Cloud Storage.")}</p>
                        <div className={styles.fields}>
                            <label>{t("SMTP Host")}<input value={emailSettings.smtpHost} onChange={(event) => setEmailSettings((current) => ({ ...current, smtpHost: event.target.value }))} autoComplete="off" /></label>
                            <label>{t("SMTP Port")}<input type="number" min="1" max="65535" value={emailSettings.smtpPort} onChange={(event) => setEmailSettings((current) => ({ ...current, smtpPort: event.target.value }))} /></label>
                            <label>{t("SMTP Username")}<input value={emailSettings.smtpUser} onChange={(event) => setEmailSettings((current) => ({ ...current, smtpUser: event.target.value }))} autoComplete="off" /></label>
                            <label>{t("SMTP Password")}<input type="password" value={emailSettings.smtpPassword} onChange={(event) => setEmailSettings((current) => ({ ...current, smtpPassword: event.target.value }))} placeholder={emailSettings.smtpPasswordConfigured ? t("Configured") : t("Not configured")} autoComplete="new-password" /></label>
                            <label>{t("From Address")}<input type="email" value={emailSettings.smtpFrom} onChange={(event) => setEmailSettings((current) => ({ ...current, smtpFrom: event.target.value }))} /></label>
                            <label><input type="checkbox" checked={emailSettings.smtpSecure} onChange={(event) => setEmailSettings((current) => ({ ...current, smtpSecure: event.target.checked }))} /> {t("Use secure SMTP (TLS)")}</label>
                        </div>
                        <p className={styles.cardDescription}>{t("The SMTP password is write-only. Leave it blank to keep the current value.")}</p>
                        <button type="button" onClick={saveEmailSettings} disabled={savingEmail} className={styles.primaryButton}><Save size={16} /> {savingEmail ? t("Saving...") : t("Save Email Settings")}</button>
                    </div>
                </div>
            )}

            {error && <p className={styles.error}>{error}</p>}

            {activeView === "users" && <div className={styles.grid}>
                <aside className={styles.userList}>
                    <div className={styles.userListHeader}>
                        <h3>{t("Users")}</h3>
                        <span>{users.length}</span>
                    </div>
                    {loading ? (
                        <p>{t("Loading users...")}</p>
                    ) : users.length === 0 ? (
                        <p>{t("No users found.")}</p>
                    ) : (
                        users.map((entry) => (
                            <button
                                key={entry.id}
                                type="button"
                                className={`${styles.userRow} ${selectedUserId === entry.id ? styles.activeUser : ""}`}
                                onClick={() => setSelectedUserId(entry.id)}
                            >
                                <span className={styles.userRowDetails}>
                                    <strong>{entry.email || entry.googleEmail || `User ${entry.id}`}</strong>
                                    <small>{entry.admin ? t("Administrator") : t("User")} · {entry.isDisabled ? t("Disabled") : t("Active")}</small>
                                </span>
                                {entry.isFirstAdmin ? <Shield size={16} aria-label={t("First Admin")} /> : entry.admin ? <Shield size={14} /> : null}
                            </button>
                        ))
                    )}
                </aside>

                <section className={styles.editor} ref={editorRef}>
                    {!selectedUser ? (
                        <p>{t("Select a user to manage.")}</p>
                    ) : (
                        <>
                            <div className={styles.userProfileHeader}>
                                <div>
                                    <h3>{selectedUser.email || selectedUser.googleEmail || `User ${selectedUser.id}`}</h3>
                                    <p className={styles.meta}>{t("Provider")}: {selectedUser.provider} · ID: {selectedUser.id}</p>
                                </div>
                                {selectedUser.isFirstAdmin && <span className={styles.firstAdminBadge}><Shield size={14} /> {t("First Admin")}</span>}
                            </div>

                            <div className={styles.card}>
                                <h4>{t("Account Access")}</h4>
                                {selectedUser.isFirstAdmin && <p className={styles.protectedAdminNotice}>{t("The first administrator account cannot be disabled, demoted, or removed.")}</p>}
                                <div className={styles.accountActions}>
                                    <button type="button" onClick={() => updateUser({ admin: !selectedUser.admin })} disabled={selectedUser.isFirstAdmin} className={styles.secondaryButton}><Shield size={16} /> {selectedUser.admin ? t("Remove Admin") : t("Make Admin")}</button>
                                    <button type="button" onClick={() => updateUser({ isDisabled: !selectedUser.isDisabled })} disabled={selectedUser.isFirstAdmin} className={styles.secondaryButton}><Ban size={16} /> {selectedUser.isDisabled ? t("Enable Account") : t("Disable Account")}</button>
                                    <button type="button" onClick={() => setShowRemoveConfirm(true)} disabled={selectedUser.isFirstAdmin} className={styles.dangerButton}><Trash2 size={16} /> {t("Remove Account")}</button>
                                </div>
                            </div>

                            <div className={styles.card}>
                                <h4>{t("Connected Providers")}</h4>
                                {["google", "github", "discord"].map((provider) => {
                                    const providerEmail = selectedUser[`${provider}Email`];
                                    return (
                                        <div key={provider} className={styles.accountActions}>
                                            <span>{provider[0].toUpperCase() + provider.slice(1)}{providerEmail ? ` · ${providerEmail}` : ` · ${t("Not connected")}`}</span>
                                            {providerEmail && (
                                                <button
                                                    type="button"
                                                    onClick={() => setProviderToUnlink(provider)}
                                                    disabled={Boolean(unlinkingProvider)}
                                                    className={styles.dangerButton}
                                                >
                                                    <Trash2 size={16} /> {t("Unlink")}
                                                </button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            <div className={styles.card}>
                                <h4>{t("Passkeys")}</h4>
                                {selectedUser.passkeys?.length ? selectedUser.passkeys.map((passkey) => (
                                    <div key={passkey.id} className={styles.accountActions}>
                                        <span>
                                            {passkey.name || t("Passkey")}
                                            {passkey.deviceType ? ` · ${passkey.deviceType}` : ""}
                                            {` · ${new Date(passkey.createdAt).toLocaleString(getCurrentLocale())}`}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setPasskeyToRemove(passkey)}
                                            disabled={removingPasskey}
                                            className={styles.dangerButton}
                                        >
                                            <Trash2 size={16} /> {t("Remove")}
                                        </button>
                                    </div>
                                )) : <p className={styles.cardDescription}>{t("No passkeys registered.")}</p>}
                            </div>

                            <div className={styles.card}>
                                <h4>{t("User Settings")}</h4>
                                <div className={styles.fields}>
                                    <label>
                                        {t("Language")}
                                        <DropdownSelect
                                            className={styles.dropdownSelect}
                                            value={settings.language}
                                            onChange={(value) => setSettings((prev) => ({ ...prev, language: value }))}
                                            ariaLabel={t("Language")}
                                            options={[
                                                { value: "en_UK", label: t("English (UK)") },
                                                { value: "pl_PL", label: t("Polish") }
                                            ]}
                                        />
                                    </label>
                                    <label>
                                        {t("Theme")}
                                        <DropdownSelect
                                            className={styles.dropdownSelect}
                                            value={settings.theme}
                                            onChange={(value) => setSettings((prev) => ({ ...prev, theme: value }))}
                                            ariaLabel={t("Theme")}
                                            options={[
                                                { value: "device", label: t("Device") },
                                                { value: "light", label: t("Light") },
                                                { value: "dark", label: t("Dark") },
                                                { value: "high-contrast", label: t("High Contrast") }
                                            ]}
                                        />
                                    </label>
                                    <label>
                                        {t("Default View")}
                                        <DropdownSelect
                                            className={styles.dropdownSelect}
                                            value={settings.defaultView}
                                            onChange={(value) => setSettings((prev) => ({ ...prev, defaultView: value }))}
                                            ariaLabel={t("Default view")}
                                            options={[
                                                { value: "details", label: t("Details") },
                                                { value: "list", label: t("List") },
                                                { value: "tiles", label: t("Tiles") },
                                                { value: "extraLargeIcons", label: t("Extra Large Icons") },
                                                { value: "largeIcons", label: t("Large Icons") },
                                                { value: "mediumIcons", label: t("Medium Icons") },
                                                { value: "smallIcons", label: t("Small Icons") }
                                            ]}
                                        />
                                    </label>
                                    <label>
                                        {t("Default Sort")}
                                        <DropdownSelect
                                            className={styles.dropdownSelect}
                                            value={settings.defaultSort}
                                            onChange={(value) => setSettings((prev) => ({ ...prev, defaultSort: value }))}
                                            ariaLabel={t("Default sort")}
                                            options={[
                                                { value: "name", label: t("Name") },
                                                { value: "date", label: t("Date") },
                                                { value: "size", label: t("Size") },
                                                { value: "type", label: t("Type") }
                                            ]}
                                        />
                                    </label>
                                    <label>
                                        {t("Thumbnail Resolution")}
                                        <DropdownSelect
                                            className={styles.dropdownSelect}
                                            value={settings.thumbnailResolution}
                                            onChange={(value) => setSettings((prev) => ({ ...prev, thumbnailResolution: value }))}
                                            ariaLabel={t("Thumbnail resolution")}
                                            options={[
                                                { value: "high", label: t("High") },
                                                { value: "medium", label: t("Medium") },
                                                { value: "low", label: t("Low") }
                                            ]}
                                        />
                                    </label>
                                    <label>
                                        {t("Image Quality")}
                                        <DropdownSelect
                                            className={styles.dropdownSelect}
                                            value={settings.imageQuality}
                                            onChange={(value) => setSettings((prev) => ({ ...prev, imageQuality: value }))}
                                            ariaLabel={t("Image Quality")}
                                            options={[
                                                { value: "best", label: t("Best Quality") },
                                                { value: "medium", label: t("Medium Quality") },
                                                { value: "low", label: t("Low Quality") }
                                            ]}
                                        />
                                    </label>
                                    <label>
                                        {t("Upload Quality")}
                                        <DropdownSelect
                                            className={styles.dropdownSelect}
                                            value={settings.uploadQuality}
                                            onChange={(value) => setSettings((prev) => ({ ...prev, uploadQuality: value }))}
                                            ariaLabel={t("Upload Quality")}
                                            options={[
                                                { value: "best", label: t("Best Quality") },
                                                { value: "medium", label: t("Medium Quality") },
                                                { value: "low", label: t("Low Quality") }
                                            ]}
                                        />
                                    </label>
                                    <label>
                                        {t("Menu Navigation Style")}
                                        <DropdownSelect
                                            className={styles.dropdownSelect}
                                            value={settings.menuLayoutStyle}
                                            onChange={(value) => setSettings((prev) => ({ ...prev, menuLayoutStyle: value }))}
                                            ariaLabel={t("Menu Navigation Style")}
                                            options={[
                                                { value: "slide-away", label: t("Slide-away navigation") },
                                                { value: "compact-rail", label: t("Static icon sidebar") }
                                            ]}
                                        />
                                    </label>
                                    <label className={styles.settingCheckbox}>
                                        <input
                                            type="checkbox"
                                            checked={settings.trashEnabled}
                                            onChange={(event) => setSettings((prev) => ({ ...prev, trashEnabled: event.target.checked }))}
                                        />
                                        {t("Move deleted files to bin")}
                                    </label>
                                    <label>
                                        {t("Keep deleted files for")}
                                        <span className={styles.retentionField}>
                                            <input
                                                type="number"
                                                min="1"
                                                max="3650"
                                                value={settings.trashRetentionDays}
                                                disabled={!settings.trashEnabled}
                                                onChange={(event) => setSettings((prev) => ({ ...prev, trashRetentionDays: event.target.value }))}
                                            />
                                            {t("days")}
                                        </span>
                                    </label>
                                </div>
                                <button type="button" onClick={handleSaveSettings} disabled={savingSettings} className={styles.primaryButton}>
                                    <Save size={16} /> {savingSettings ? t("Saving...") : t("Save Settings")}
                                </button>
                            </div>

                            <div className={styles.card}>
                                <h4>{t("Reset Password")}</h4>
                                <label>
                                    {t("New Password")}
                                    <input
                                        type="password"
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                    />
                                </label>
                                <label>
                                    {t("Repeat Password")}
                                    <input
                                        type="password"
                                        value={repeatNewPassword}
                                        onChange={(event) => setRepeatNewPassword(event.target.value)}
                                        minLength={8}
                                    />
                                </label>
                                <div className={styles.updatePasswordRequirements}>
                                    {[
                                        ["uppercase", "Uppercase letter"],
                                        ["lowercase", "Lowercase letter"],
                                        ["number", "Number"],
                                        ["special", "Special character"],
                                        ["minLength", "8 characters"],
                                        ["matching", "Match passwords"]
                                    ].map(([key, label]) => (
                                        <p key={key} className={updatePasswordRequirements[key] ? styles.passwordRequirementMet : styles.passwordRequirementUnmet}>
                                            {updatePasswordRequirements[key] ? <Check size={16} /> : <X size={16} />}
                                            {t(label)}
                                        </p>
                                    ))}
                                </div>
                                <button type="button" onClick={handleUpdatePassword} disabled={savingPassword || !Object.values(updatePasswordRequirements).every(Boolean)} className={styles.primaryButton}>
                                    <KeyRound size={16} /> {savingPassword ? t("Updating...") : t("Update Password")}
                                </button>
                            </div>

                            <div className={styles.card}>
                                <h4>{t("User Files")}</h4>
                                <button type="button" onClick={handleViewAsUser} disabled={impersonating} className={styles.primaryButton}>
                                    <FolderOpen size={16} /> {impersonating ? t("Opening...") : t("View Files As This User")}
                                </button>
                            </div>
                        </>
                    )}
                </section>
            </div>}

            {activeView === "shares" && (
                <div className={styles.shareLinksContent}>
                    <div className={`${shareStyles.sharesContent} ${styles.shareManagerContent}`}>
                        {loading ? (
                            <div className={shareStyles.shareLoadingCenter}><p>{t("Loading share links...")}</p></div>
                        ) : shares.length === 0 ? (
                            <div className={shareStyles.emptyState}><p className={shareStyles.emptyStateMessage}>{t("There aren't any active shares.")}</p></div>
                        ) : (
                            <>
                                <div className={shareStyles.sharesSidebar}>
                                    {shares.map((share) => (
                                        <div key={share.id} className={`${shareStyles.shareRow} ${selectedShareId === share.id ? shareStyles.shareRowActive : ""}`}>
                                            <button className={shareStyles.shareRowMain} onClick={() => setSelectedShareId(share.id)}>
                                                <span className={shareStyles.shareRowTitle}>{share.name}</span>
                                                <span className={shareStyles.shareRowMeta}>{share.ownerEmail} · {share.itemCount} {t("item(s)")}</span>
                                            </button>
                                            <div className={shareStyles.shareRowActionsWrap}>
                                                <button type="button" className={shareStyles.shareIconButton} onClick={() => setShareRowMenuId((value) => value === share.id ? null : share.id)}>
                                                    <MoreVertical size={16} />
                                                </button>
                                                {shareRowMenuId === share.id && (
                                                    <div className={shareStyles.shareDropdownMenu}>
                                                        <button onClick={() => { setSelectedShareId(share.id); setEditingShare(true); setShareRowMenuId(null); }}><Pencil size={14} /> {t("Edit")}</button>
                                                        <button onClick={() => { copyShareLink(share.token); setShareRowMenuId(null); }}><Link2 size={14} /> {t("Copy Link")}</button>
                                                        <button className={shareStyles.shareDangerButton} onClick={() => { setSelectedShareId(share.id); setShowRemoveShareConfirm(true); setShareRowMenuId(null); }}><Trash2 size={14} /> {t("Cancel Share")}</button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className={shareStyles.sharesMainContent}>
                                    {!selectedShare ? (
                                        <p>{t("Select a share to see files and settings.")}</p>
                                    ) : (
                                        <>
                                            <h4>{selectedShare.name}</h4>
                                            {editingShare ? (
                                                <div className={shareStyles.shareEditForm}>
                                                    <label className={shareStyles.shareFieldLabel}>{t("Share Name")}</label>
                                                    <input className={shareStyles.shareInput} value={shareSettings.name} onChange={(event) => setShareSettings((prev) => ({ ...prev, name: event.target.value }))} />
                                                    <label className={shareStyles.shareCheckboxRow}>
                                                        <input type="checkbox" checked={shareSettings.requireLogin} onChange={(event) => setShareSettings((prev) => ({ ...prev, requireLogin: event.target.checked }))} />
                                                        <span>{t("Require login")}</span>
                                                    </label>
                                                    <label className={shareStyles.shareFieldLabel}>{t("Allowed Emails")}</label>
                                                    <div className={shareStyles.shareEmailEditor}>
                                                        {(shareSettings.allowedEmails ? shareSettings.allowedEmails.split(",") : []).map((email, index) => (
                                                            <div key={`admin-share-email-${index}`} className={shareStyles.shareEmailRow}>
                                                                <input
                                                                    type="email"
                                                                    className={shareStyles.shareInput}
                                                                    value={email.trim()}
                                                                    placeholder="name@example.com"
                                                                    onChange={(event) => setShareSettings((prev) => {
                                                                        const emails = prev.allowedEmails.split(",");
                                                                        emails[index] = event.target.value;
                                                                        return { ...prev, allowedEmails: emails.join(",") };
                                                                    })}
                                                                />
                                                                <button type="button" className={shareStyles.shareEmailRemoveButton} onClick={() => setShareSettings((prev) => ({ ...prev, allowedEmails: prev.allowedEmails.split(",").filter((_, entryIndex) => entryIndex !== index).join(",") }))}><Minus size={14} /></button>
                                                            </div>
                                                        ))}
                                                        <button type="button" className={shareStyles.shareEmailAddButton} onClick={() => setShareSettings((prev) => ({ ...prev, allowedEmails: prev.allowedEmails ? `${prev.allowedEmails}, ` : " " }))}><Plus size={14} /> {t("Add email")}</button>
                                                    </div>
                                                    <label className={shareStyles.shareFieldLabel}>{t("Set New Passcode")}</label>
                                                    <input
                                                        type="password"
                                                        className={shareStyles.shareInput}
                                                        value={shareSettings.passcode}
                                                        onChange={(event) => setShareSettings((prev) => ({ ...prev, passcode: event.target.value }))}
                                                        placeholder={t("Leave blank to keep current")}
                                                    />
                                                    <label className={shareStyles.shareCheckboxRow}>
                                                        <input
                                                            type="checkbox"
                                                            checked={shareSettings.clearPasscode}
                                                            onChange={(event) => setShareSettings((prev) => ({ ...prev, clearPasscode: event.target.checked }))}
                                                        />
                                                        <span>{t("Remove passcode protection")}</span>
                                                    </label>
                                                    <label className={shareStyles.shareFieldLabel}>{t("Share Duration")}</label>
                                                    <div className={shareStyles.shareDurationControls}>
                                                        <input
                                                            type="number"
                                                            min="1"
                                                            className={shareStyles.shareInputSmall}
                                                            value={shareSettings.durationValue}
                                                            disabled={shareSettings.durationUnit === "never"}
                                                            onChange={(event) => setShareSettings((prev) => ({ ...prev, durationValue: event.target.value }))}
                                                        />
                                                        <DropdownSelect
                                                            className={shareStyles.shareSelect}
                                                            value={shareSettings.durationUnit}
                                                            onChange={(value) => setShareSettings((prev) => ({ ...prev, durationUnit: value }))}
                                                            ariaLabel={t("Share duration unit")}
                                                            options={[
                                                                { value: "never", label: t("Never (until canceled)") },
                                                                { value: "hours", label: t("Hours") },
                                                                { value: "days", label: t("Days") },
                                                                { value: "weeks", label: t("Weeks") }
                                                            ]}
                                                        />
                                                    </div>
                                                    <div className={shareStyles.shareModalFooterInline}>
                                                        <button className={shareStyles.shareSecondaryButton} onClick={() => setEditingShare(false)}>{t("Cancel")}</button>
                                                        <button className={shareStyles.sharePrimaryButton} onClick={async () => { await saveShareSettings(); setEditingShare(false); }}><Save size={15} /> {t("Save Changes")}</button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <>
                                                    <p className={shareStyles.shareInfoLine}>{t("Owner")}: {selectedShare.ownerEmail}</p>
                                                    <p className={shareStyles.shareInfoLine}>{t("Login required")}: {selectedShare.requireLogin ? t("Yes") : t("No")}</p>
                                                    <p className={shareStyles.shareInfoLine}>{t("Passcode protected")}: {selectedShare.hasPasscode ? t("Yes") : t("No")}</p>
                                                    <p className={shareStyles.shareInfoLine}>{t("Expires")}: {selectedShare.expiresAt ? new Date(selectedShare.expiresAt).toLocaleString(getCurrentLocale()) : t("Never")}</p>
                                                    <p className={shareStyles.shareInfoLine}>{t("Allowed users")}: {(selectedShare.allowedEmails || []).length ? selectedShare.allowedEmails.join(", ") : t("Anyone with link")}</p>
                                                    <button className={shareStyles.shareLinkButton} onClick={() => copyShareLink(selectedShare.token)}><Link2 size={15} /> {t("Copy Share Link")}</button>
                                                </>
                                            )}
                                            <div className={shareStyles.shareItemsSection}>
                                                <h5>{t("Shared Items")}</h5>
                                                {(shareDetails?.items || []).map((item) => <div key={item.id} className={shareStyles.shareItemRow}><div><span>{item.name}</span><small>{item.type} · {item.path}</small></div></div>)}
                                            </div>
                                        </>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {activeView === "sharedAccess" && (
                <div className={styles.sharedAccessContent}>
                    {loading ? (
                        <p>{t("Loading shared access folders...")}</p>
                    ) : sharedAccessFolders.length === 0 ? (
                        <p className={styles.meta}>{t("There are no shared access folders.")}</p>
                    ) : (
                        sharedAccessFolders.map((share) => {
                            const allowedEmails = getAllowedEmails(share.allowedEmails);
                            const isEditing = editingSharedAccessId === share.id;
                            return (
                                <article key={share.id} className={styles.sharedAccessCard}>
                                    <div className={styles.sharedAccessCardHeader}>
                                        <div>
                                            <h3>{share.name}</h3>
                                            <p className={styles.meta}>{t("Owner")}: {share.ownerEmail || `User ${share.ownerId}`}</p>
                                        </div>
                                        <div className={styles.sharedAccessCardActions}>
                                            <button
                                                type="button"
                                                className={styles.secondaryButton}
                                                onClick={() => isEditing ? setEditingSharedAccessId(null) : editSharedAccessFolder(share)}
                                            >
                                                <Pencil size={16} /> {isEditing ? t("Cancel Edit") : t("Edit")}
                                            </button>
                                            <button
                                                type="button"
                                                className={styles.dangerButton}
                                                onClick={() => setSharedAccessFolderToRemove(share)}
                                            >
                                                <Trash2 size={16} /> {t("Revoke")}
                                            </button>
                                        </div>
                                    </div>
                                    {isEditing ? (
                                        <div className={styles.sharedAccessEditForm}>
                                            <label>
                                                {t("Display name")}
                                                <input
                                                    value={sharedAccessEdit.name}
                                                    onChange={(event) => setSharedAccessEdit((current) => ({ ...current, name: event.target.value }))}
                                                />
                                            </label>
                                            <label>
                                                {t("Folder path (inside the owner's storage)")}
                                                <input
                                                    value={sharedAccessEdit.folderPath}
                                                    onChange={(event) => setSharedAccessEdit((current) => ({ ...current, folderPath: event.target.value }))}
                                                />
                                            </label>
                                            <label>
                                                {t("Allowed emails")}
                                                <div className={shareStyles.shareEmailEditor}>
                                                    {sharedAccessEdit.allowedEmails.length === 0 ? (
                                                        <p className={shareStyles.shareEmailHint}>{t("Add account emails to grant access to this folder.")}</p>
                                                    ) : (
                                                        sharedAccessEdit.allowedEmails.map((email, index) => (
                                                            <div key={`shared-access-email-${index}`} className={shareStyles.shareEmailRow}>
                                                                <input
                                                                    type="email"
                                                                    className={shareStyles.shareInput}
                                                                    value={email}
                                                                    placeholder="name@example.com"
                                                                    onChange={(event) => setSharedAccessEdit((current) => {
                                                                        const nextEmails = [...current.allowedEmails];
                                                                        nextEmails[index] = event.target.value;
                                                                        return { ...current, allowedEmails: nextEmails };
                                                                    })}
                                                                />
                                                                <button
                                                                    type="button"
                                                                    className={shareStyles.shareEmailRemoveButton}
                                                                    onClick={() => setSharedAccessEdit((current) => ({
                                                                        ...current,
                                                                        allowedEmails: current.allowedEmails.filter((_, emailIndex) => emailIndex !== index)
                                                                    }))}
                                                                    aria-label={`Remove email ${email || index + 1}`}
                                                                >
                                                                    <Minus size={14} />
                                                                </button>
                                                            </div>
                                                        ))
                                                    )}
                                                    <button
                                                        type="button"
                                                        className={shareStyles.shareEmailAddButton}
                                                        onClick={() => setSharedAccessEdit((current) => ({
                                                            ...current,
                                                            allowedEmails: [...current.allowedEmails, ""]
                                                        }))}
                                                    >
                                                        <Plus size={14} /> {t("Add email")}
                                                    </button>
                                                </div>
                                            </label>
                                            <div>
                                                <button
                                                    type="button"
                                                    className={styles.primaryButton}
                                                    disabled={savingSharedAccess}
                                                    onClick={() => saveSharedAccessFolder(share.id)}
                                                >
                                                    <Save size={16} /> {savingSharedAccess ? t("Saving...") : t("Save Changes")}
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <dl className={styles.sharedAccessDetails}>
                                            <div><dt>{t("Folder")}</dt><dd>{share.folderPath}</dd></div>
                                            <div><dt>{t("Members")}</dt><dd>{Number(share.memberCount) || 0}</dd></div>
                                            <div><dt>{t("Allowed emails")}</dt><dd>{allowedEmails.length ? allowedEmails.join(", ") : t("None")}</dd></div>
                                        </dl>
                                    )}
                                </article>
                            );
                        })
                    )}
                </div>
            )}

            <ConfirmModal
                open={activeView === "users" && showCreateUser}
                title="Create User"
                confirmLabel="Create User"
                cancelLabel="Cancel"
                confirmDisabled={!newUserEmail.trim() || !Object.values(newUserPasswordRequirements).every(Boolean)}
                onCancel={() => setShowCreateUser(false)}
                onConfirm={createUser}
            >
                <form className={styles.createUserForm} onSubmit={(event) => { event.preventDefault(); createUser(); }}>
                    <label>
                        {t("Email")}
                        <input type="email" value={newUserEmail} onChange={(event) => setNewUserEmail(event.target.value)} required />
                    </label>
                    <label>
                        {t("Temporary password")}
                        <input type="password" value={newUserPassword} onChange={(event) => setNewUserPassword(event.target.value)} minLength={8} required />
                    </label>
                    <label>
                        {t("Repeat Password")}
                        <input type="password" value={repeatNewUserPassword} onChange={(event) => setRepeatNewUserPassword(event.target.value)} minLength={8} required />
                    </label>
                    <div className={styles.createPasswordRequirements}>
                        {[
                            ["uppercase", "Uppercase letter"],
                            ["lowercase", "Lowercase letter"],
                            ["number", "Number"],
                            ["special", "Special character"],
                            ["minLength", "8 characters"],
                            ["matching", "Match passwords"]
                        ].map(([key, label]) => (
                            <p key={key} className={newUserPasswordRequirements[key] ? styles.passwordRequirementMet : styles.passwordRequirementUnmet}>
                                {newUserPasswordRequirements[key] ? <Check size={16} /> : <X size={16} />}
                                {t(label)}
                            </p>
                        ))}
                    </div>
                </form>
            </ConfirmModal>
            <ConfirmModal
                open={showRemoveConfirm}
                title={t("Remove Account")}
                message={`${t("Remove")} ${selectedUser?.email || t("this user")} ${t("and all of their files")}? ${t("This cannot be undone.")}`}
                confirmLabel={t("Remove Account")}
                cancelLabel={t("Cancel")}
                destructive
                onCancel={() => setShowRemoveConfirm(false)}
                onConfirm={removeUser}
            />
            <ConfirmModal
                open={Boolean(providerToUnlink)}
                title={t("Remove OAuth Login")}
                message={t("Removing this login will prevent the user from signing in with this provider.")}
                confirmLabel={t("Unlink")}
                cancelLabel={t("Cancel")}
                destructive
                isLoading={Boolean(unlinkingProvider)}
                onCancel={() => setProviderToUnlink(null)}
                onConfirm={unlinkUserProvider}
            />
            <ConfirmModal
                open={Boolean(passkeyToRemove)}
                title={t("Remove Passkey")}
                message={t("Remove this user's passkey? They will no longer be able to use it to sign in.")}
                confirmLabel={t("Remove")}
                cancelLabel={t("Cancel")}
                destructive
                isLoading={removingPasskey}
                onCancel={() => setPasskeyToRemove(null)}
                onConfirm={removeUserPasskey}
            />
            <ConfirmModal
                open={showRemoveShareConfirm}
                title={t("Remove Share Link")}
                message={`${t("Remove")} "${selectedShare?.name || t("this share link")}"? ${t("Anyone using the link will lose access.")}`}
                confirmLabel={t("Remove Share Link")}
                cancelLabel={t("Cancel")}
                destructive
                onCancel={() => setShowRemoveShareConfirm(false)}
                onConfirm={removeShare}
            />
            <ConfirmModal
                open={Boolean(sharedAccessFolderToRemove)}
                title={t("Revoke Shared Access")}
                message={`${t("Remove")} "${sharedAccessFolderToRemove?.name || t("this shared folder")}"? ${t("All members will lose access.")}`}
                confirmLabel={t("Revoke Access")}
                cancelLabel={t("Cancel")}
                destructive
                onCancel={() => setSharedAccessFolderToRemove(null)}
                onConfirm={removeSharedAccessFolder}
            />
        </div>
    );
}