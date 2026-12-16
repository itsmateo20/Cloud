// components/app/AppLayout.js

"use client";

import { useState, useEffect } from "react";
import { Navigation } from "./navigation/Navigation";
import Loading from "./Loading";

export default function Layout({ children, mainStyle, loading = true, user = null, sideNav = false, currentPath, onOpenSettings, onOpenShares, onOpenAdminUsers, showNavigation = true }) {
    const [showLoading, setShowLoading] = useState(loading);
    const [fadeOut, setFadeOut] = useState(false);

    useEffect(() => {
        if (loading) {
            setShowLoading(true);
            setFadeOut(false);
        } else {

            setFadeOut(true);

            const timer = setTimeout(() => {
                setShowLoading(false);
            }, 1000);

            return () => clearTimeout(timer);
        }
    }, [loading]);

    if (showLoading) {
        return (
            <Loading
                fadeOut={fadeOut}
                debugMessage={loading ? "authentication session" : "app layout transition"}
            />
        );
    }

    return (
        <main className={mainStyle}>
            {showNavigation ? <Navigation user={user} sideNav={sideNav} currentPath={currentPath} onOpenSettings={onOpenSettings} onOpenShares={onOpenShares} onOpenAdminUsers={onOpenAdminUsers} /> : null}
            {children}
        </main>
    );
}