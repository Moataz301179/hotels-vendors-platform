import type { ComponentProps } from "react";
import { Ionicons } from "@expo/vector-icons";
import type { PhonePlan } from "../api/hovin";
import type { MessageKey } from "../i18n/messages";

/**
 * Single source of truth for the receiving classification.
 *
 * Both the authenticated `(phone)` layout and the no-auth visual-review
 * gallery consume this model, so the preview cannot drift from production.
 * Tabs are classified by receiving/procurement state, never by consumer
 * commerce functions (the rejected Home/Catalog/Orders/Alerts/Account strip).
 *
 * `cart` is the hotel-side device draft cart (offline-safe staging on the
 * phone only, no server route). It is classified as a procurement staging
 * surface the hotel clerk touches during receiving, not a consumer basket.
 */
export type IconName = ComponentProps<typeof Ionicons>["name"];

export type ReceivingTabName = "index" | "work" | "orders" | "cart" | "alerts" | "handoff" | "admin";

export interface ReceivingTab {
  name: ReceivingTabName;
  titleKey: MessageKey;
  on: IconName;
  off: IconName;
  visible: boolean;
  badge?: string;
}

export interface TabModelInput {
  workspace: PhonePlan["workspace"];
  canAlert: boolean;
  unread: number;
}

export function receivingTabs({ workspace, canAlert, unread }: TabModelInput): ReceivingTab[] {
  const isHotel = workspace === "hotel";
  const isSupplier = workspace === "supplier";
  // An administrator works from the network state and the exception queue, so
  // the receiving/cart/handoff tabs are hotel-only and the order list is
  // replaced by the network desk.
  const isAdmin = workspace === "admin";

  return [
    {
      name: "admin",
      titleKey: "nav.network",
      on: "shield-checkmark", off: "shield-checkmark-outline",
      visible: isAdmin,
    },
    {
      name: "index",
      titleKey: isHotel ? "nav.inbound" : "nav.today",
      on: "cube", off: "cube-outline",
      visible: isHotel,
    },
    {
      name: "cart",
      titleKey: "nav.cart",
      on: "clipboard", off: "clipboard-outline",
      visible: isHotel,
    },
    {
      name: "work",
      titleKey: "nav.requests",
      on: "chatbubbles", off: "chatbubbles-outline",
      visible: isSupplier,
    },
    {
      name: "orders",
      titleKey: isHotel ? "nav.inspect" : isSupplier ? "nav.track" : "nav.shipments",
      on: isHotel ? "scan" : isSupplier ? "cube" : "car-sport",
      off: isHotel ? "scan-outline" : isSupplier ? "cube-outline" : "car-sport-outline",
      visible: !isAdmin,
    },
    {
      name: "alerts",
      titleKey: isHotel ? "nav.exceptions" : "nav.updates",
      on: isHotel ? "alert-circle" : "notifications",
      off: isHotel ? "alert-circle-outline" : "notifications-outline",
      visible: canAlert,
      badge: canAlert && unread > 0 ? String(unread) : undefined,
    },
    {
      name: "handoff",
      titleKey: "nav.handoff",
      on: "swap-horizontal", off: "swap-horizontal-outline",
      visible: isHotel,
    },
  ];
}
