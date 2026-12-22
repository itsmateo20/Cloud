"use client";

import { useEffect, useRef } from "react";

const activeModalClosers = [];
let listenerAttached = false;

const handleDocumentKeyDown = (event) => {
    if (event.key !== "Escape" || activeModalClosers.length === 0) return;
    if (document.querySelector('[data-escape-menu], [role="listbox"]:not([aria-hidden="true"])')) return;

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    activeModalClosers[activeModalClosers.length - 1].close();
};

export function useModalEscape(isOpen, onEscape) {
    const onEscapeRef = useRef(onEscape);

    useEffect(() => {
        onEscapeRef.current = onEscape;
    }, [onEscape]);

    useEffect(() => {
        if (!isOpen) return undefined;

        const registration = { close: () => onEscapeRef.current?.() };
        activeModalClosers.push(registration);

        if (!listenerAttached) {
            document.addEventListener("keydown", handleDocumentKeyDown, true);
            listenerAttached = true;
        }

        return () => {
            const registrationIndex = activeModalClosers.lastIndexOf(registration);
            if (registrationIndex !== -1) activeModalClosers.splice(registrationIndex, 1);

            if (activeModalClosers.length === 0 && listenerAttached) {
                document.removeEventListener("keydown", handleDocumentKeyDown, true);
                listenerAttached = false;
            }
        };
    }, [isOpen]);
}
