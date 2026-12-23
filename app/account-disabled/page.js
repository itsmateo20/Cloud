// app/account-disabled/page.js
"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/utils/api";
import Link from "next/link";
import Image from "next/image";
import style from "./page.module.css";
import { withBasePath } from "@/lib/basePath";
import { Download, RotateCcw } from "lucide-react";

function AccountDisabledContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const queryEmail = searchParams.get("email") || "";
    const querySignature = searchParams.get("signature") || "";
    const isDisabled = searchParams.get("reason") === "disabled";

    const [email, setEmail] = useState(queryEmail);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [redirectCountdown, setRedirectCountdown] = useState(null);
    const [accountInfo, setAccountInfo] = useState(queryEmail ? { email: queryEmail, signature: querySignature } : null);

    useEffect(() => {
        if (redirectCountdown === null) return;
        if (redirectCountdown === 0) {
            router.replace("/login");
            return;
        }

        const timer = window.setTimeout(() => {
            setRedirectCountdown((countdown) => countdown === null ? null : countdown - 1);
        }, 1000);

        return () => window.clearTimeout(timer);
    }, [redirectCountdown, router]);

    useEffect(() => {
        if (queryEmail) {
            setEmail(queryEmail);
            setAccountInfo({ email: queryEmail, signature: querySignature });
        }
    }, [queryEmail, querySignature]);

    const checkAccountStatus = async () => {
        if (!email.trim()) {
            setError("Please enter your email");
            return;
        }

        setLoading(true);
        setError("");
        try {
            setSuccess("If your account is in the deletion window, you can cancel deletion from this page.");
            setAccountInfo({ email });
        } catch (err) {
            setError("Failed to check account status");
        } finally {
            setLoading(false);
        }
    };

    const handleCancelDeletion = async () => {
        setLoading(true);
        setError("");
        try {
            const response = await api.post('/api/user/cancel-deletion', {
                email: accountInfo?.email || email,
                signature: accountInfo?.signature || querySignature,
            });
            if (response.success) {
                setSuccess("Deletion cancelled successfully.");
                if (response.emailSent === false) {
                    setError("The confirmation email could not be sent.");
                }
                setRedirectCountdown(5);
            } else {
                setError(response.message || "Failed to cancel deletion");
            }
        } catch (err) {
            setError("Failed to cancel deletion");
        } finally {
            setLoading(false);
        }
    };

    const handleDownloadData = async () => {
        setLoading(true);
        setError("");
        try {
            const response = await api.downloadBlob('/api/user/export-data', {
                exportType: 'both',
                email: accountInfo?.email || email,
                signature: accountInfo?.signature || querySignature,
            });

            if (response?.success && response.blob) {
                const url = window.URL.createObjectURL(response.blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `cloud-export-${new Date().toISOString().split('T')[0]}.zip`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                setSuccess("Your data has been downloaded!");
            } else {
                setError(response?.message || "Failed to download data");
            }
        } catch (err) {
            setError("Failed to download data");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className={style.page}>
            <section className={style.card} aria-labelledby="account-status-title">
                <div className={style.brand}>
                    <Image
                        src={withBasePath("/assets/logo/rounded-192x192.png")}
                        width={40}
                        height={40}
                        alt=""
                        aria-hidden="true"
                    />
                    <span>Cloud Storage</span>
                </div>
                <h1 className={style.title} id="account-status-title">
                    {isDisabled ? "Account Disabled" : "Deletion Scheduled"}
                </h1>

                <div className={style.description}>
                    {isDisabled ? (
                        <p>This account has been disabled. Contact the administrator if you believe this is a mistake.</p>
                    ) : (
                        <>
                            <p>This account has been disabled and scheduled for deletion.</p>
                            <p>You have 30 days to cancel the deletion or download your data.</p>
                        </>
                    )}
                </div>

                {!isDisabled && (!accountInfo || !accountInfo.signature) ? (
                    <div className={style.form}>
                        <div className={style.formGroup}>
                            <label htmlFor="email">Enter your email address:</label>
                            <input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="your@email.com"
                                className={style.emailInput}
                                disabled={loading}
                                onKeyDown={(e) => e.key === 'Enter' && checkAccountStatus()}
                            />
                        </div>

                        <button onClick={checkAccountStatus} disabled={loading} className={style.primaryButton}>
                            {loading ? "Checking..." : "Check Account"}
                        </button>
                    </div>
                ) : !isDisabled ? (
                    <div className={style.actionButtons}>
                        <button
                            onClick={handleCancelDeletion}
                            disabled={loading || redirectCountdown !== null}
                            className={style.secondaryButton}
                        >
                            <RotateCcw size={18} aria-hidden="true" />
                            Cancel Deletion
                        </button>

                        <button
                            onClick={handleDownloadData}
                            disabled={loading || redirectCountdown !== null}
                            className={style.downloadButton}
                        >
                            <Download size={18} aria-hidden="true" />
                            Download My Data
                        </button>
                    </div>
                ) : <Link href="/login" className={style.backLink}>Back to login</Link>}

                {error && <p className={`${style.feedback} ${style.error}`} role="alert">{error}</p>}
                {success && (
                    <p className={`${style.feedback} ${style.success}`} role="status">
                        {redirectCountdown === null ? success : `${success} Redirecting to login in ${redirectCountdown} seconds...`}
                    </p>
                )}
            </section>
        </main>
    );
}

export default function AccountDisabledPage() {
    return (
        <Suspense fallback={
            <main className={style.page}>
                <section className={style.card} aria-live="polite">
                    <div className={style.brand}>
                        <Image
                            src={withBasePath("/assets/logo/rounded-192x192.png")}
                            width={40}
                            height={40}
                            alt=""
                            aria-hidden="true"
                        />
                        <span>Cloud Storage</span>
                    </div>
                    <h1 className={style.title}>Loading...</h1>
                </section>
            </main>
        }>
            <AccountDisabledContent />
        </Suspense>
    );
}