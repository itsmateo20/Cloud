// components/app/DropdownSelect.js
"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import styles from "./DropdownSelect.module.css";

const DropdownSelect = ({ value, options = [], onChange, ariaLabel, className = "", disabled = false }) => {
    const rootRef = useRef(null);
    const triggerRef = useRef(null);
    const menuRef = useRef(null);
    const closeTimerRef = useRef(null);
    const menuId = useId();
    const [open, setOpen] = useState(false);
    const [closing, setClosing] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const [menuPosition, setMenuPosition] = useState(null);
    const selectedIndex = options.findIndex((option) => String(option.value) === String(value));
    const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;

    const close = useCallback((restoreFocus = false) => {
        setOpen(false);
        setClosing(true);
        if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        closeTimerRef.current = setTimeout(() => {
            setClosing(false);
            setMenuPosition(null);
            closeTimerRef.current = null;
        }, 150);
        if (restoreFocus) requestAnimationFrame(() => triggerRef.current?.focus());
    }, []);

    const openAt = useCallback((index) => {
        if (disabled || options.length === 0) return;
        if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
        setClosing(false);
        const rect = triggerRef.current?.getBoundingClientRect();
        if (rect) {
            setMenuPosition({
                left: rect.left,
                top: rect.bottom,
                minWidth: Math.min(Math.max(180, rect.width), window.innerWidth - 16),
                visibility: "hidden"
            });
        }
        setActiveIndex(Math.max(0, Math.min(index, options.length - 1)));
        setOpen(true);
    }, [disabled, options.length]);

    useEffect(() => () => {
        if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    }, []);

    useEffect(() => {
        if (!open) return;

        const updatePosition = () => {
            const trigger = triggerRef.current;
            const menu = menuRef.current;
            if (!trigger || !menu) return;

            const triggerRect = trigger.getBoundingClientRect();
            const menuRect = menu.getBoundingClientRect();
            const spaceBelow = window.innerHeight - triggerRect.bottom - 8;
            const spaceAbove = triggerRect.top - 8;
            const opensAbove = menuRect.height > spaceBelow && spaceAbove > spaceBelow;
            const availableHeight = Math.max(80, Math.min(280, opensAbove ? spaceAbove : spaceBelow));
            const visibleHeight = Math.min(menuRect.height, availableHeight);
            const left = Math.max(8, Math.min(triggerRect.left, window.innerWidth - menuRect.width - 8));
            const top = Math.max(
                8,
                opensAbove
                    ? triggerRect.top - visibleHeight - 2
                    : Math.min(triggerRect.bottom + 2, window.innerHeight - visibleHeight - 8)
            );
            const nextPosition = {
                left,
                top,
                minWidth: Math.min(Math.max(180, triggerRect.width), window.innerWidth - 16),
                maxHeight: availableHeight,
                visibility: "visible"
            };

            setMenuPosition((current) => (
                current &&
                current.left === nextPosition.left &&
                current.top === nextPosition.top &&
                current.minWidth === nextPosition.minWidth &&
                current.maxHeight === nextPosition.maxHeight &&
                current.visibility === nextPosition.visibility
                    ? current
                    : nextPosition
            ));
        };

        updatePosition();
        window.addEventListener("resize", updatePosition);
        window.addEventListener("scroll", updatePosition, true);
        return () => {
            window.removeEventListener("resize", updatePosition);
            window.removeEventListener("scroll", updatePosition, true);
        };
    }, [open, options.length]);

    useEffect(() => {
        if (!open) return;

        const handlePointerDown = (event) => {
            if (rootRef.current?.contains(event.target) || menuRef.current?.contains(event.target)) return;
            close();
        };
        const handleKeyDown = (event) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            close(true);
        };

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [open, close]);

    const handleTriggerKeyDown = (event) => {
        if (event.key === "ArrowDown") {
            event.preventDefault();
            if (!open) openAt(selectedIndex >= 0 ? selectedIndex : 0);
            else setActiveIndex((index) => (index + 1) % options.length);
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            if (!open) openAt(selectedIndex >= 0 ? selectedIndex : options.length - 1);
            else setActiveIndex((index) => (index - 1 + options.length) % options.length);
        } else if (event.key === "Home" && open) {
            event.preventDefault();
            setActiveIndex(0);
        } else if (event.key === "End" && open) {
            event.preventDefault();
            setActiveIndex(options.length - 1);
        } else if ((event.key === "Enter" || event.key === " ") && open) {
            event.preventDefault();
            const option = options[activeIndex];
            if (option) {
                onChange?.(option.value);
                close(true);
            }
        } else if (event.key === "Escape" && open) {
            event.preventDefault();
            close();
        }
    };

    const menu = (open || closing) && typeof document !== "undefined" ? createPortal(
        <div
            ref={menuRef}
            id={menuId}
            className={`${styles.menu} ${closing ? styles.closing : ""}`}
            role="listbox"
            aria-label={ariaLabel}
            aria-hidden={!open}
            style={menuPosition || { visibility: "hidden" }}
        >
            {options.map((option, index) => {
                const isSelected = String(option.value) === String(value);
                return (
                    <button
                        id={`${menuId}-option-${index}`}
                        key={String(option.value)}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        tabIndex={-1}
                        className={`${styles.option} ${isSelected ? styles.selected : ""} ${activeIndex === index ? styles.active : ""}`}
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => {
                            onChange?.(option.value);
                            close(true);
                        }}
                    >
                        <span className={styles.optionLabel}>{option.label}</span>
                        {isSelected && <Check className={styles.checkmark} size={16} aria-hidden="true" />}
                    </button>
                );
            })}
        </div>,
        document.body
    ) : null;

    return (
        <div ref={rootRef} className={`${styles.root} ${className}`} data-dropdown-select>
            <button
                ref={triggerRef}
                type="button"
                role="combobox"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={menuId}
                aria-activedescendant={open ? `${menuId}-option-${activeIndex}` : undefined}
                aria-label={ariaLabel}
                disabled={disabled || options.length === 0}
                className={styles.trigger}
                onClick={() => open ? close() : openAt(selectedIndex >= 0 ? selectedIndex : 0)}
                onKeyDown={handleTriggerKeyDown}
            >
                <span className={styles.value}>{selectedOption?.label ?? value}</span>
                <ChevronDown className={styles.chevron} size={14} aria-hidden="true" />
            </button>
            {menu}
        </div>
    );
};

export default DropdownSelect;
