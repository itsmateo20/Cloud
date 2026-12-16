// app/login/page.js
"use client";

import style from "@/public/styles/login.module.css";

import { useAuth } from "@/context/AuthProvider";
import { useLanguage } from "@/context/LanguageProvider";
import { api } from "@/utils/api";
import { withBasePath } from "@/lib/basePath";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import Layout from "@/components/Layout";

import { GoogleAuth } from "@/components/authentication/GoogleAuth";
import { GithubAuth } from "@/components/authentication/GithubAuth";
import { DiscordAuth } from "@/components/authentication/DiscordAuth";
import { PasskeyAuth } from "@/components/authentication/PasskeyAuth";

import SoftLoading from "@/components/SoftLoading";
import { useIsMobile } from "@/utils/useIsMobile";

import { getError } from "@/public/error/errors";

export default function Page() {
    const { loading, softLoading, user, login, authWithGoogle, authWithGithub, authWithDiscord, loginWithPasskey } = useAuth();
    const { language, t } = useLanguage();
    const isMobile = useIsMobile();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [signupEnabled, setSignupEnabled] = useState(true);
    const [smtpConfigured, setSmtpConfigured] = useState(false);
    const [authProviders, setAuthProviders] = useState({ google: true, github: true, discord: true });

    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        api.get("/api/auth/bootstrap-status").then((response) => {
            if (response?.success) {
                setSignupEnabled(response.signupEnabled);
                setSmtpConfigured(response.smtpConfigured === true);
                setAuthProviders({ google: response.googleAuthEnabled !== false, github: response.githubAuthEnabled !== false, discord: response.discordAuthEnabled !== false });
            }
        });
    }, []);

    useEffect(() => {
        if (error) {
            const errorElement = document.querySelector(".error");
            if (errorElement) {
                errorElement.style.top = "-8%";
            }
            setTimeout(() => {
                setError("");
            }, 1500);
        }
    }, [email, password]);

    const handleLogin = async (event) => {
        event?.preventDefault();
        setError("");

        if (passwordRequirements.uppercase && passwordRequirements.lowercase && passwordRequirements.number && passwordRequirements.special && passwordRequirements.minLength) {
            const response = await login(email, password);
            if (response?.code === "account_deleted") {
                return;
            }
            const errorMsg = await getError(response?.code, { detailed: false, lang: language === "pl_PL" ? "pl" : "en" });
            setError(errorMsg.message);
        } else {
            const errorMsg = await getError("password_requirements_false", { detailed: false, lang: language === "pl_PL" ? "pl" : "en" });
            setError(errorMsg.message);
        }
    };

    const toggleVisibility = () => {
        setIsVisible(prev => !prev);
    }

    const [passwordRequirements, setPasswordRequirements] = useState({
        uppercase: false,
        lowercase: false,
        number: false,
        special: false,
        minLength: false
    });

    useEffect(() => {
        setPasswordRequirements({
            uppercase: /[A-Z]/.test(password),
            lowercase: /[a-z]/.test(password),
            number: /[0-9]/.test(password),
            special: /[!@#$%^&*()_+\-=\[\]{};":"\\|,.<>\/?]/.test(password),
            minLength: password.length >= 8,
        });
    }, [password]);

    return (
        <Layout mainStyle={style.main} loading={loading} user={user} showNavigation={isMobile === false}>
            <h1 className={style.title}>{t("Login")}</h1>
            <h2 className={style.subtitle}>{t("Login into your cloud storage account")}</h2>
            <form onSubmit={handleLogin}>
                <fieldset className={style.inputWithText}>
                    <legend>{t("Email")}</legend>
                    <input
                        type="email"
                        name="email"
                        defaultValue={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </fieldset>

                <fieldset className={style.inputWithText}>
                    <legend>{t("Password")}</legend>
                    <input
                        name="password"
                        type={isVisible ? "text" : "password"}
                        defaultValue={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength="8"
                    />
                    <button
                        type="button"
                        onClick={toggleVisibility}
                    >
                        <Image
                            src={
                                isVisible
                                    ? withBasePath("/assets/authentication/VisibilityOn.svg")
                                    : withBasePath("/assets/authentication/VisibilityOff.svg")
                            }
                            width={30}
                            height={30}
                            id="visibilityIcon"
                            alt="Visibility"
                            loading="eager"
                        />
                    </button>
                </fieldset>

                <h2 className={style.or}>{t("or")}</h2>

                <div className={style.thirdPartyAuth}>
                    <GoogleAuth auth={authWithGoogle} type="login" enabled={authProviders.google} />
                    <GithubAuth auth={authWithGithub} type="login" enabled={authProviders.github} />
                    <DiscordAuth auth={authWithDiscord} type="login" enabled={authProviders.discord} />
                    <PasskeyAuth auth={loginWithPasskey}/>
                </div>

                <button type="submit" className={style.loginButton} disabled={softLoading}>{softLoading ? <SoftLoading /> : t("Log In")}</button>
            </form>
            {smtpConfigured && <Link href="/forgot-password" className={style.signupLink}>{t("Forgot your password?")}</Link>}
            {signupEnabled && <Link href="/signup" className={style.signupLink}>{t("Don't have an account yet? Sign Up")}</Link>}

            {error && <p className="error">{error}</p>}
        </Layout>
    )
}
