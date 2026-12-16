"use client";

import { useState } from "react";
import Link from "next/link";
import Layout from "@/components/Layout";
import { useAuth } from "@/context/AuthProvider";
import { useLanguage } from "@/context/LanguageProvider";
import { api } from "@/utils/api";
import { useIsMobile } from "@/utils/useIsMobile";
import { useToast } from "@/components/app/ToastProvider";
import style from "@/public/styles/login.module.css";

export default function ForgotPasswordPage() {
    const { loading, user } = useAuth();
    const { t } = useLanguage();
    const { addSuccess } = useToast();
    const isMobile = useIsMobile();
    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSubmitting(true);
        setError("");
        const response = await api.post("/api/auth/forgot-password", { email });
        setSubmitting(false);
        if (!response?.success) {
            setError(response?.message || t("Unable to send a password reset email."));
            return;
        }
        addSuccess(response.message, { showOnMobile: true });
    };

    return (
        <Layout mainStyle={style.main} loading={loading} user={user} showNavigation={isMobile === false}>
            <h1 className={style.title}>{t("Forgot Password")}</h1>
            <h2 className={style.subtitle}>{t("Enter your account email and we'll send you a reset link.")}</h2>
            <form onSubmit={handleSubmit}>
                <fieldset className={style.inputWithText}>
                    <legend>{t("Email")}</legend>
                    <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
                </fieldset>
                <button type="submit" className={style.loginButton} disabled={submitting}>
                    {submitting ? t("Sending...") : t("Send Reset Link")}
                </button>
            </form>
            {error && <p role="alert">{error}</p>}
            <Link href="/login" className={style.signupLink}>{t("Back to login")}</Link>
        </Layout>
    );
}
