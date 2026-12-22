// components/navigation/UserProfileDropdown.js

"use client";

import { useAuth } from "@/context/AuthProvider";
import { useLanguage } from "@/context/LanguageProvider";

import { useEffect, useState, useRef } from "react";
import gravatar from "gravatar";

import SoftLoading from "@/components/SoftLoading";

import Image from "next/image";

import nav from "./UserProfileDropdown.module.css";

import { Cog, LogOut, Settings, User, Share2, Users } from "lucide-react";

export default function UserProfileDropdown({ user, mobile, onOpenSettings, onOpenShares, onOpenAdminUsers, onCloseNavigation }) {
    const { signout } = useAuth();
    const { t } = useLanguage();
    const userProfileRef = useRef(null);
    const userDropdownRef = useRef(null);
    const hideTimeoutRef = useRef(null);

    const [openedManually, setOpenedManually] = useState(false);
    const [profileImage, setProfileImage] = useState(null);
    const [dropdownVisible, setDropdownVisible] = useState(false);

    const handleMobileAction = (action) => {
        action?.();
        onCloseNavigation?.();
    };

    const handleDesktopAction = (action) => {
        action?.();
        setDropdownVisible(false);
        setOpenedManually(false);
        if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
    };

    useEffect(() => {
        const gravatarUrl = gravatar.url(user.email, { s: "120", r: "pg", d: "identicon" });
        setProfileImage(gravatarUrl);

        return () => {
            if (hideTimeoutRef.current) {
                clearTimeout(hideTimeoutRef.current);
            }
        };
    }, []);

    useEffect(() => {
        function handleClickOutside(e) {
            if (
                dropdownVisible &&
                userProfileRef.current &&
                !userProfileRef.current.contains(e.target)
            ) {
                setOpenedManually(false);
                setDropdownVisible(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [dropdownVisible]);

    function dropdownToggle(e) {
        if (
            e &&
            userDropdownRef.current &&
            (userDropdownRef.current.contains(e.target) || userDropdownRef.current === e.target)
        ) return;

        if (dropdownVisible && openedManually) {
            setDropdownVisible(false);
            setOpenedManually(false);
        } else {
            setDropdownVisible(true);
            setOpenedManually(true);
            if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
        }
    }

    if (mobile) {
        return (
            <div className={nav.userProfileMobileList}>
                <div className={nav.userProfileMobileListItem} ref={userProfileRef}>
                    {profileImage ? <Image className={nav.userProfileMobileImg} src={"https:" + profileImage} alt="User profile picture" width={30} height={30} loading="eager" /> : <SoftLoading className={nav.userProfileImg} />}
                    <h1>{user.email}</h1>
                </div>
                <div className={`${nav.userProfileMobileListItem} ${nav.userProfileMobileSettings}`} onClick={() => handleMobileAction(onOpenSettings)}>
                    <Settings size={25} strokeWidth={2} />
                    <h1>{t("Settings")}</h1>
                </div>
                <div className={`${nav.userProfileMobileListItem} ${nav.userProfileMobileSettings}`} onClick={() => handleMobileAction(() => window.open(`https://gravatar.com/emails/`, '_blank'))}>
                    <User size={25} strokeWidth={2} />
                    <h1>{t("Edit Gravatar")}</h1>
                </div>
                {user?.admin && (
                    <div className={`${nav.userProfileMobileListItem} ${nav.userProfileMobileSettings}`} onClick={() => handleMobileAction(onOpenAdminUsers)}>
                        <Users size={25} strokeWidth={2} />
                        <h1>{t("Admin Panel")}</h1>
                    </div>
                )}
                <div className={`${nav.userProfileMobileListItem} ${nav.userProfileMobileLogout}`} onClick={() => handleMobileAction(signout)}>
                    <LogOut size={23} strokeWidth={2} />
                    <h1>{t("Logout")}</h1>
                </div>
            </div>
        );
    } else return (
        <div
            className={nav.userProfile}
            ref={userProfileRef}
            onClick={(e) => {
                dropdownToggle(e);
            }}
            onMouseEnter={() => {
                if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
                setDropdownVisible(true);
            }}
            onMouseLeave={() => {
                if (openedManually) return;
                hideTimeoutRef.current = setTimeout(() => {
                    setDropdownVisible(false);
                }, 1000);
            }}
        >
            <span>{user.email}</span>
            {profileImage
                ? <Image className={nav.userProfileImg} src={"https:" + profileImage} alt="User profile picture" width={30} height={30} loading="eager" />
                : <SoftLoading className={nav.userProfileImg} />
            }

            <div
                className={`${nav.userDropdown} ${dropdownVisible ? nav.show : nav.hide}`}
                ref={userDropdownRef}
                onMouseEnter={() => {
                    if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
                }}
                onMouseLeave={() => {
                    if (openedManually) return;
                    hideTimeoutRef.current = setTimeout(() => {
                        setDropdownVisible(false);
                    }, 1000);
                }}
            >
                <ul>
                    <li onClick={() => handleDesktopAction(onOpenSettings)}><span>{t("Settings")}</span><Cog size={22} strokeWidth={3} /></li>
                    <li onClick={() => handleDesktopAction(() => window.open(`https://en.gravatar.com/emails/`, '_blank'))}><span>{t("Edit Gravatar")}</span><User size={22} strokeWidth={3} /></li>
                    {user?.admin && <li onClick={() => handleDesktopAction(onOpenAdminUsers)}><span>{t("Admin Panel")}</span><Users size={22} strokeWidth={3} /></li>}
                </ul>
                <ul>
                    <li onClick={() => signout()}><span>{t("Logout")}</span><LogOut size={22} strokeWidth={3} /></li>
                </ul>
            </div>
        </div>

    );
}