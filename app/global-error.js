// app/global-error.js

"use client";

import Image from "next/image";
import { RefreshCw } from "lucide-react";
import fonts from "@/app/fonts";
import { withBasePath } from "@/lib/basePath";
import errorStyles from "@/public/styles/error.module.css";
import "@/public/styles/globals.css";

export default function GlobalError({ reset }) {
    return (
        <html lang="en-GB" className={fonts.join(" ")}>
            <body>
                <main className={errorStyles.screen}>
                    <section className={errorStyles.card}>
                        <div className={errorStyles.brand}>
                            <Image
                                src={withBasePath("/assets/logo/rounded-192x192.png")}
                                width={40}
                                height={40}
                                alt=""
                                aria-hidden="true"
                            />
                            <span>Cloud Storage</span>
                        </div>
                        <h1>We couldn&apos;t load this page</h1>
                        <p>Something went wrong while opening Cloud Storage. Try again, or return to your files.</p>
                        <div className={errorStyles.actions}>
                            <button className={errorStyles.button} onClick={() => reset()}>
                                <RefreshCw size={16} aria-hidden="true" />
                                Try again
                            </button>
                            <a className={errorStyles.secondaryButton} href={withBasePath("/")}>
                                Back to my files
                            </a>
                        </div>
                    </section>
                </main>
            </body>
        </html>
    );
}
