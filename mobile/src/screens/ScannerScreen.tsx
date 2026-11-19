import { useState } from "react";
import { View, StyleSheet, TouchableOpacity, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, space } from "../theme";
import { Button, T, Pan } from "../components/ui";

interface ScannerScreenProps {
  onScan?: (result: { code: string; type: "barcode" | "qr" | "manual"; timestamp: number }) => void;
  scanType?: "barcode" | "qr" | "both";
}

export function ScannerScreen({
  onScan,
  scanType = "both",
}: ScannerScreenProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [scannedCode, setScannedCode] = useState<string | null>(null);
  const [scanHistory, setScanHistory] = useState<{ code: string; type: string; timestamp: number }[]>([]);
  const [manualInput, setManualInput] = useState("");
  const [mode, setMode] = useState<"camera" | "manual">("camera");

  const handleScan = (code: string, type: "barcode" | "qr" | "manual") => {
    setScannedCode(code);
    const result = { code, type, timestamp: Date.now() };
    setScanHistory((prev) => [result, ...prev].slice(0, 10));
    onScan?.(result);
  };

  const handleManualSubmit = () => {
    if (!manualInput.trim()) return;
    handleScan(manualInput.trim(), "manual");
    setManualInput("");
  };

  return (
    <View style={styles.container}>
      <Pan style={styles.card}>
        <View style={styles.iconContainer}>
          <Ionicons name="scan-sharp" size={48} color={colors.blue} />
        </View>

        <T kind="headline">Item Scanner</T>
        <T kind="body">Scan barcodes or QR codes to identify delivered items.</T>

        <View style={styles.modeToggle}>
          <Button
            label="Camera"
            onPress={() => setMode("camera")}
            disabled={mode === "camera"}
            style={mode === "camera" ? "primary" : "ghost"}
            icon="camera-sharp"
          />
          <Button
            label="Manual"
            onPress={() => setMode("manual")}
            disabled={mode === "manual"}
            style={mode === "manual" ? "primary" : "ghost"}
            icon="keypad-sharp"
          />
        </View>

        {mode === "camera" ? (
          <View style={styles.cameraArea}>
            <View style={styles.cameraFrame}>
              <Ionicons name="camera-outline" size={64} color={colors.ink} opacity={0.3} />
              <T kind="caption" tone="muted">Point camera at barcode</T>
            </View>
            <Button
              label={isScanning ? "Scanning..." : "Start Scan"}
              onPress={() => setIsScanning(true)}
              disabled={isScanning}
              style="primary"
              icon="scan-sharp"
            />
          </View>
        ) : (
          <View style={styles.manualArea}>
            <Text
              style={styles.manualInput}
              placeholder="Enter item code"
              placeholderTextColor={colors.muted}
              value={manualInput}
              onChangeText={setManualInput}
              autoFocus
            />
            <Button
              label="Add Code"
              onPress={handleManualSubmit}
              disabled={!manualInput.trim()}
              style="primary"
            />
          </View>
        )}

        {scannedCode ? (
          <View style={styles.scannedCard}>
            <T kind="caption" tone="success">✓ Scanned</T>
            <T kind="headline" tone="success">{scannedCode}</T>
            <T kind="caption" tone="muted">Last scan just now</T>
          </View>
        ) : null}

        {scanHistory.length > 0 ? (
          <View style={styles.historySection}>
            <T kind="caption">Recent scans ({scanHistory.length})</T>
            {scanHistory.map((item, index) => (
              <View key={index} style={styles.historyItem}>
                <T kind="caption" tone="muted">{new Date(item.timestamp).toLocaleTimeString()}</T>
                <T kind="body">{item.code}</T>
              </View>
            ))}
          </View>
        ) : null}

        <Button
          label="Clear History"
          onPress={() => {
            setScanHistory([]);
            setScannedCode(null);
            setIsScanning(false);
          }}
          disabled={scanHistory.length === 0}
          style="ghost"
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
    backgroundColor: "rgba(91, 146, 254, 0.12)",
    borderWidth: 1,
    borderColor: colors.frame,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: space.md,
  },
  modeToggle: {
    flexDirection: "row",
    gap: space.md,
    justifyContent: "center",
  },
  cameraArea: {
    gap: space.md,
  },
  cameraFrame: {
    backgroundColor: colors.background,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.blue,
    paddingVertical: space.xl + 20,
    alignItems: "center",
    justifyContent: "center",
    gap: space.md,
  },
  manualArea: {
    gap: space.md,
  },
  manualInput: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.frame,
    borderRadius: 12,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    fontSize: 16,
    color: colors.ink,
  },
  scannedCard: {
    backgroundColor: "rgba(34, 197, 160, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(34, 197, 160, 0.2)",
    borderRadius: 8,
    padding: space.md,
    gap: space.xs,
  },
  historySection: {
    gap: space.xs,
    marginTop: space.sm,
  },
  historyItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: space.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.frame,
  },
});