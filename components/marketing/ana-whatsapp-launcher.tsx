"use client";

import styles from "./ana-whatsapp-launcher.module.css";

/**
 * Floating WhatsApp onboarding launcher ("Ana").
 *
 * A plain anchor, not a Next <Link>: /whatsapp is a route handler that
 * redirects to wa.me, and a client-side fetch of that redirect is blocked by
 * the page's connect-src policy. A top-level navigation is not.
 *
 * No phone number appears in this component, the rendered page, or the link
 * target. Sharp corners, flat ivory surface, 1px ink hairline — per the
 * precision guardrails.
 */
export function AnaWhatsAppLauncher() {
  return (
    <a
      href="/whatsapp"
      className={styles.launcher}
      aria-label="Chat with Ana — AI onboarding"
      data-ana-launcher
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="currentColor">
        <path d="M12.04 2a9.9 9.9 0 0 0-8.4 15.2L2.4 22l4.9-1.28A9.94 9.94 0 1 0 12.04 2Zm0 18.13a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.18 8.18 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.24-8.23a8.2 8.2 0 0 1 8.23 8.24c0 4.53-3.7 8.23-8.23 8.23Zm4.52-6.16c-.25-.13-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.97-.14.16-.29.18-.54.06-.25-.13-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.51.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.13-.56-1.35-.77-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.13.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.6.19 1.13.16 1.56.1.47-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.16-.48-.29Z" />
      </svg>
      <span>Chat with Ana — AI Onboarding</span>
    </a>
  );
}
