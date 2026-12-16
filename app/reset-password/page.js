"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Layout from "@/components/Layout";
import { useAuth } from "@/context/AuthProvider";
import { api } from "@/utils/api";
import { useIsMobile } from "@/utils/useIsMobile";
import style from "@/public/styles/login.module.css";

function ResetPasswordForm() {
    const searchParams = useSearchParams();
    const token = searchParams.get("token") || "";
    const { loading, user } = useAuth();
    const isMobile = useIsMobile();
    const [password, setPassword] = useState("");
    const [repeatPassword, setRepeatPassword] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setMessage("");
        if (password !== repeatPassword) {
            setError("Passwords do not match.");
            return;
        }

        setSubmitting(true);
        const response = await api.post("/api/auth/reset-password", { token, password });
        setSubmitting(false);
        if (!response?.success) {
            setError(response?.message || "Unable to reset your password.");
            return;
        }
        setMessage("Your password has been updated. You can now log in.");
    };

    return (
        <Layout mainStyle={style.main} loading={loading} user={user} showNavigation={isMobile === false}>
            <h1 className={style.title}>Reset Password</h1>
            <h2 className={style.subtitle}>Choose a new password with uppercase, lowercase, number, and special characters.</h2>
            <form onSubmit={handleSubmit}>
                <fieldset className={style.inputWithText}>
                    <legend>New password</legend>
                    <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} />
                </fieldset>
                <fieldset className={style.inputWithText}>
                    <legend>Confirm password</legend>
                    <input type="password" value={repeatPassword} onChange={(event) => setRepeatPassword(event.target.value)} required minLength={8} />
                </fieldset>
                <button type="submit" className={style.loginButton} disabled={submitting || !token}>
                    {submitting ? "Saving..." : "Reset Password"}
                </button>
            </form>
            {message && <p role="status">{message}</p>}
            {error && <p role="alert">{error}</p>}
            <Link href="/login" className={style.signupLink}>Back to login</Link>
        </Layout>
    );
}

export default function ResetPasswordPage() {
    return <Suspense fallback={<p>Loading...</p>}><ResetPasswordForm /></Suspense>;
}
