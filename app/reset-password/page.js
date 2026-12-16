"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import Layout from "@/components/Layout";
import { useAuth } from "@/context/AuthProvider";
import { api } from "@/utils/api";
import { withBasePath } from "@/lib/basePath";
import { useIsMobile } from "@/utils/useIsMobile";
import { Check, X } from "lucide-react";
import style from "@/public/styles/signup.module.css";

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
    const [isVisible, setIsVisible] = useState(false);
    const passwordRequirements = {
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /[0-9]/.test(password),
        special: /[^A-Za-z0-9]/.test(password),
        minLength: password.length >= 8,
        matching: password === repeatPassword && password.length > 0
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setMessage("");
        if (!Object.values(passwordRequirements).every(Boolean)) {
            setError(passwordRequirements.matching ? "Password does not meet all requirements." : "Passwords do not match.");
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
            <h2 className={style.subtitle}>Choose a new password for your cloud storage account</h2>
            <form onSubmit={handleSubmit}>
                <fieldset className={style.inputWithText}>
                    <legend>Password</legend>
                    <input type={isVisible ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} />
                    <button type="button" onClick={() => setIsVisible((value) => !value)} aria-label="Toggle Password Visibility">
                        <Image src={withBasePath(isVisible ? "/assets/authentication/VisibilityOn.svg" : "/assets/authentication/VisibilityOff.svg")} width={30} height={30} alt="Visibility" />
                    </button>
                </fieldset>
                <fieldset className={style.inputWithText}>
                    <legend>Repeat Password</legend>
                    <input type={isVisible ? "text" : "password"} value={repeatPassword} onChange={(event) => setRepeatPassword(event.target.value)} required minLength={8} />
                    <button type="button" onClick={() => setIsVisible((value) => !value)} aria-label="Toggle Repeat Password Visibility">
                        <Image src={withBasePath(isVisible ? "/assets/authentication/VisibilityOn.svg" : "/assets/authentication/VisibilityOff.svg")} width={30} height={30} alt="Visibility" />
                    </button>
                </fieldset>
                <div className={style.passwordRequirements}>
                    <h1>{passwordRequirements.uppercase ? <Check size={20} /> : <X size={20} />} Uppercase letter</h1>
                    <h1>{passwordRequirements.lowercase ? <Check size={20} /> : <X size={20} />} Lowercase letter</h1>
                    <h1>{passwordRequirements.number ? <Check size={20} /> : <X size={20} />} Number</h1>
                    <h1>{passwordRequirements.special ? <Check size={20} /> : <X size={20} />} Special character</h1>
                    <h1>{passwordRequirements.minLength ? <Check size={20} /> : <X size={20} />} 8 characters</h1>
                    <h1>{passwordRequirements.matching ? <Check size={20} /> : <X size={20} />} Match passwords</h1>
                </div>
                <button type="submit" className={style.signupButton} disabled={submitting || !token}>
                    {submitting ? "Saving..." : "Reset Password"}
                </button>
            </form>
            {message && <p role="status">{message}</p>}
            {error && <p role="alert">{error}</p>}
            <Link href="/login" className={style.loginLink}>Back to login</Link>
        </Layout>
    );
}

export default function ResetPasswordPage() {
    return <Suspense fallback={<p>Loading...</p>}><ResetPasswordForm /></Suspense>;
}
