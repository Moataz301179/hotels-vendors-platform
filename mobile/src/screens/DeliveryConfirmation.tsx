import { useState } from "react";
import { View, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, space } from "../theme";
import { Button, T, Pan } from "../components/ui";

interface DeliveryLineItem {
  lineId: string;
  name: string;
  expectedQuantity: number;
  receivedQuantity: number;
  unit: string;
}

interface DeliveryConfirmationProps {
  orderId?: string;
  items?: DeliveryLineItem[];
  onConfirm?: (payload: {
    orderId: string;
    received: boolean;
    items: DeliveryLineItem[];
    timestamp: number;
    notes?: string;
  }) => void;
  notes?: string;
}

export function DeliveryConfirmation({
  orderId,
  items = [],
  onConfirm,
  notes = "",
}: DeliveryConfirmationProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [confirmationNotes, setConfirmationNotes] = useState(notes);
  const [receivedItems, setReceivedItems] = useState<DeliveryLineItem[]>(items);

  const toggleItem = (lineId: string) => {
    const updated = receivedItems.map((item) => {
      if (item.lineId === lineId) {
        return { ...item, receivedQuantity: item.receivedQuantity + 1 };
      }
      return item;
    });
    setReceivedItems(updated);
  };

  const handleConfirm = () => {
    if (!orderId) return;
    setIsConfirming(true);
    onConfirm?.({
      orderId,
      received: true,
      items: receivedItems,
      timestamp: Date.now(),
      notes: confirmationNotes || undefined,
    });
    setIsConfirming(false);
  };

  return (
    <View style={styles.container}>
      <Pan style={styles.card}>
        <View style={styles.iconContainer}>
          <Ionicons name="checkmark-done-circle-sharp" size={48} color={colors.green} />
        </View>

        <T kind="headline">Delivery Confirmation</T>
        {orderId ? (
          <T kind="caption" tone="muted">Order: {orderId}</T>
        ) : null}

        <T kind="body">Confirm receipt of delivered items against the authorized order.</T>

        <View style={styles.itemsSection}>
          <T kind="caption">Delivered Items</T>
          {receivedItems.length === 0 ? (
            <View style={styles.emptyItemBox}>
              <T kind="caption" tone="muted">No items recorded yet. Scan or enter items to confirm receipt.</T>
            </View>
          ) : (
            receivedItems.map((item) => (
              <View key={item.lineId} style={styles.itemRow}>
                <View style={styles.itemInfo}>
                  <T kind="body">{item.name}</T>
                  <T kind="caption" tone="muted">
                    Expected: {item.expectedQuantity} {item.unit}
                  </T>
                </View>
                <View style={styles.quantityControl}>
                  <Button
                    label="-"
                    onPress={() => toggleItem(item.lineId)}
                    style="ghost"
                    disabled={item.receivedQuantity <= 0}
                  />
                  <T kind="headline>{item.receivedQuantity}</T>
                  <Button
                    label="+"
                    onPress={() => toggleItem(item.lineId)}
                    style="ghost"
                    disabled={item.receivedQuantity >= item.expectedQuantity}
                  />
                </View>
              </View>
            ))
          )}
        </View>

        <View style={styles.notesSection}>
          <T kind="caption">Delivery Notes</T>
          <Text style={styles.notesInput} placeholder="Add delivery notes" placeholderTextColor={colors.muted} value={confirmationNotes} onChangeText={setConfirmationNotes} />
        </View>

        <Button
          label="Confirm Delivery Receipt"
          onPress={handleConfirm}
          disabled={!orderId || receivedItems.length === 0}
          style="primary"
          icon="checkmark-circle-sharp"
        />
      </Pan>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: space.lg,
    paddingTop: space.xl + 20,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: space.lg,
    gap: space.md,
  },
  iconContainer: {
    alignSelf: "center",
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(34, 197, 160, 0.12)",
    borderWidth: 1,
    borderColor: colors.frame,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: space.md,
  },
  itemsSection: {
    gap: space.sm,
  },
  emptyItemBox: {
    backgroundColor: "rgba(0, 0, 0, 0.02)",
    borderRadius: 8,
    padding: space.md,
    alignItems: "center",
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: space.md,
    backgroundColor: "rgba(0, 0, 0, 0.02)",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.06)",
  },
  itemInfo: {
    flex: 1,
    gap: space.xs,
  },
  quantityControl: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  notesSection: {
    gap: space.sm,
  },
  notesInput: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.frame,
    borderRadius: 8,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    color: colors.ink,
    minHeight: 60,
  },
});