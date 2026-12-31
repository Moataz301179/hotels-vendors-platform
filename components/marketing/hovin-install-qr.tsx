"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import styles from "./hovin-page.module.css";

/**
 * Real scannable QR code that opens the HOVIN install guide.
 *
 * HOVIN is not distributed through the App Store: install links are issued
 * for the phone (owner direction 2026-12-29). The QR therefore points at the
 * install guide on this site, which explains exactly how to get the app onto
 * the phone.
 */
export const HOVIN_INSTALL_URL = "https://www.hotelsvendors.com/hovin/install";

export function HovinInstallQR({
  value = HOVIN_INSTALL_URL,
  size = 148,
}: {
  value?: string;
  size?: number;
}) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let cancelled = false;
    // Ivory plate + black modules matches the HOVIN app palette while keeping
    // the code's contrast well above the scanner threshold. Canvas fill values
    // must be real colour values, not CSS custom properties — qrcode rejects
    // "var(--…)" and a swallowed rejection used to leave the plate empty.
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#111111", light: "#F2EEE8" },
    })
      .then((url) => {
        if (!cancelled) setSrc(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  return (
    <div className={styles.qrPlate} style={{ width: size, height: size }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} width={size} height={size} alt="QR code that opens the HOVIN install guide" />
      ) : (
        <span className={styles.qrSkeleton} aria-hidden="true" />
      )}
    </div>
  );
}
