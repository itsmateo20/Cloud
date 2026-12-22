// context/AuthProvider.js

"use client";

import { api } from "@/utils/api";
import { withBasePath } from "@/lib/basePath";
import { startAuthentication, startRegistration } from "@simplewebauthn/browser";

import { createContext, useContext, useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";

const AuthContext = createContext();

export const AuthProvider = ({ children, locked = true }) => {
    const router = useRouter();
    const pathname = usePathname();

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [softLoading, setSoftLoading] = useState(false);

    const staticPublicRoutes = [
        "/setup",
        "/login",
        "/login/google",
        "/login/github",
        "/login/discord",
        "/signup",
        "/signup/google",
        "/signup/github",
        "/signup/discord",
        "/logged-out",
        "/account-disabled",
        "/forgot-password",
        "/reset-password",
    ];

    const isPublicRoute = (currentPath) => {
        if (staticPublicRoutes.includes(currentPath)) {
            return true;
        }

        if (currentPath.startsWith('/qr/') && currentPath.split('/').length === 3) {
            return true;
        }

        if (currentPath.startsWith('/shared/') && currentPath.split('/').length === 3) {
            return true;
        }

        return false;
    };

    const shouldRedirectAuthenticated = (currentPath) => {
        if (currentPath === "/forgot-password" || currentPath === "/reset-password") {
            return false;
        }

        if (currentPath.startsWith('/qr/') && currentPath.split('/').length === 3) {
            return false;
        }

        if (currentPath.startsWith('/shared/') && currentPath.split('/').length === 3) {
            return false;
        }

        return staticPublicRoutes.includes(currentPath);
    };

    useEffect(() => {
        const checkAuthAndRoute = async () => {
            try {
                setLoading(true);

                const bootstrap = await api.get("/api/auth/bootstrap-status");
                if (bootstrap?.success && !bootstrap.hasUsers && pathname !== "/setup") {
                    router.replace("/setup");
                    return;
                }

                const routeRes = await api.raw('GET', pathname);
                if (routeRes.status === 404) {
                    setLoading(false);
                    return;
                }

                const sessionRes = await api.post("/api/auth/session");
                const isAuthenticated = sessionRes.success;
                if (bootstrap?.success && bootstrap.hasUsers && pathname === "/setup") {
                    router.replace(isAuthenticated ? "/" : "/login");
                    return;
                }

                if (!isAuthenticated && sessionRes?.code === "token_revoked") {
                    if (pathname !== "/logged-out") {
                        router.push("/logged-out?reason=remote");
                    }
                    return;
                }

                if (isAuthenticated) {
                    setUser(sessionRes.user);

                    if (shouldRedirectAuthenticated(pathname)) {
                        router.push("/");
                        return;
                    }
                } else {
                    setUser(null);
                }

                if (isPublicRoute(pathname)) {
                    return;
                } else {

                    if (!isAuthenticated && locked) {
                        router.push("/login");
                        return;
                    }
                }

            } catch (error) {
            } finally {
                setLoading(false);
            }
        };

        checkAuthAndRoute();
    }, [pathname, locked, router]);

    const login = async (email, password) => {
        setSoftLoading(true);
        try {
            const data = await api.post("/api/auth/login", { email, password });
            if (!data.success) {
                if (data.code === "account_deleted" && data.email && data.signature) {
                    router.push(`/account-disabled?email=${encodeURIComponent(data.email)}&signature=${encodeURIComponent(data.signature)}`);
                }
                if (data.code === "account_disabled") router.push("/account-disabled?reason=disabled");

                return { success: false, code: data.code, email: data.email, signature: data.signature };
            }
            setUser(data.user);

            const urlParams = new URLSearchParams(window.location.search);
            const redirectTo = urlParams.get('redirect');

            if (redirectTo) {
                router.push(redirectTo);
            } else {
                router.push("/");
            }

            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        } finally {
            setSoftLoading(false);
        }
    };

    const signup = async (email, password) => {
        setSoftLoading(true);
        try {
            const data = await api.post("/api/auth/signup", { email, password });
            if (!data.success) return { success: false, code: data.code };
            setUser(data.user);
            router.push("/");
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        } finally {
            setSoftLoading(false);
        }
    };

    const signupwiththirdparty = async (email, password, type, signature) => {
        setSoftLoading(true);
        try {
            const data = await api.post("/api/auth/thirdparty/signup", {
                email,
                password,
                type,
                signature
            });
            if (!data.success) return { success: false, code: data.code };
            setUser(data.user);
            router.push("/");
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        } finally {
            setSoftLoading(false);
        }
    };

    const signout = async () => {
        setSoftLoading(true);
        try {
            const data = await api.post("/api/auth/signout");
            if (!data.success) return { success: false, code: data.code };
            setUser(null);
            router.push("/login");
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        } finally {
            setSoftLoading(false);
        }
    };

    const linkAccount = async (providerEmail, email, password, type) => {
        setSoftLoading(true);
        try {
            const data = await api.post("/api/auth/link", {
                providerEmail,
                googleEmail: type === "google" ? providerEmail : undefined,
                email,
                password,
                type,
            });
            if (!data.success) return { success: false, code: data.code };
            setUser(data.user);
            router.push("/");
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        } finally {
            setSoftLoading(false);
        }
    };

    const authWithGoogle = (type) => {
        window.location.href = withBasePath(`/api/auth/google/auth?type=${type}`);
    };

    const authWithGithub = (type) => {
        window.location.href = withBasePath(`/api/auth/github/auth?type=${type}`);
    };

    const authWithDiscord = (type) => {
        window.location.href = withBasePath(`/api/auth/discord/auth?type=${type}`);
    };

    const linkProvider = (provider) => {
        window.location.href = withBasePath(`/api/auth/${provider}/auth?type=link`);
    };

    const registerPasskey = async (name) => {
        try {
            const optionsResponse = await api.get("/api/auth/passkey/register/options");
            if (!optionsResponse?.success) return optionsResponse;
            const credential = await startRegistration({ optionsJSON: optionsResponse.options });
            return await api.post("/api/auth/passkey/register/verify", { ...credential, name });
        } catch (error) {
            return { success: false, code: error?.name === "NotAllowedError" ? "passkey_cancelled" : "passkey_registration_failed" };
        }
    };

    const loginWithPasskey = async () => {
        setSoftLoading(true);
        try {
            const optionsResponse = await api.get("/api/auth/passkey/authenticate/options");
            if (!optionsResponse?.success) return optionsResponse;
            const credential = await startAuthentication({ optionsJSON: optionsResponse.options });
            const response = await api.post("/api/auth/passkey/authenticate/verify", credential);
            if (response?.success) {
                setUser(response.user);
                router.push("/");
            } else if (response?.code === "account_disabled") {
                router.push("/account-disabled?reason=disabled");
            }
            return response;
        } catch (error) {
            return { success: false, code: error?.name === "NotAllowedError" ? "passkey_cancelled" : "passkey_authentication_failed" };
        } finally {
            setSoftLoading(false);
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                softLoading,
                login,
                signup,
                signupwiththirdparty,
                signout,
                linkAccount,
                authWithGoogle,
                authWithGithub,
                authWithDiscord,
                linkProvider,
                registerPasskey,
                loginWithPasskey
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
