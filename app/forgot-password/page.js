"use client";

import { useState } from "react";
import Link from "next/link";
import Layout from "@/components/Layout";
import { useAuth } from "@/context/AuthProvider";
import { api } from "@/utils/api";
import { useIsMobile } from "@/utils/useIsMobile";
import style from "@/public/styles/login.module.css";

export default function ForgotPasswordPage() {
    const { loading, user } = useAuth();
    const isMobile = useIsMobile();
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSubmitting(true);
        setError("");
        setMessage("");
        const response = await api.post("/api/auth/forgot-password", { email });
        setSubmitting(false);
        if (!response?.success) {
            setError(response?.message || "Unable to send a password reset email.");
            return;
        }
        setMessage(response.message);
    };

    return (
        <Layout mainStyle={style.main} loading={loading} user={user} showNavigation={isMobile === false}>
            <h1 className={style.title}>Forgot Password</h1>
            <h2 className={style.subtitle}>Enter your account email and we'll send you a reset link.</h2>
            <form onSubmit={handleSubmit}>
                <fieldset className={style.inputWithText}>
                    <legend>Email</legend>
                    <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
                </fieldset>
                <button type="submit" className={style.loginButton} disabled={submitting}>
                    {submitting ? "Sending..." : "Send Reset Link"}
                </button>
            </form>
            {message && <p role="status">{message}</p>}
            {error && <p role="alert">{error}</p>}
            <Link href="/login" className={style.signupLink}>Back to login</Link>
        </Layout>
    );
}
