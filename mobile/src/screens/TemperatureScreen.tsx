import { useState, useEffect } from "react";
import { View, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, space } from "../theme";
import { Button, T, Pan } from "../components/ui";

interface TemperatureReading {
  value: number;
  unit: "C" | "F";
  timestamp: number;
  zone: string;
  isWithinRange: boolean;
}

interface TemperatureScreenProps {
  onRecord?: (reading: TemperatureReading) => void;
  expectedRange?: { min: number; max: number };
  zone?: string;
}

export function TemperatureScreen({
  onRecord,
  expectedRange = { min: 2, max: 4 },
  zone = "Cold Chain",
}: TemperatureScreenProps) {
  const [reading, setReading] = useState<TemperatureReading | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [unit, setUnit] = useState<"C" | "F">("C");
  const [isLoading, setIsLoading] = useState(false);

  const validateTemperature = (value: number): boolean => {
    if (unit === "C") {
      return value >= expectedRange.min && value <= expectedRange.max;
    }
    const fMin = expectedRange.min * 9/5 + 32;
    const fMax = expectedRange.max * 9/5 + 32;
    return value >= fMin && value <= fMax;
  };

  const handleRecord = () => {
    const value = parseFloat(inputValue);
    if (isNaN(value)) return;

    const newReading: TemperatureReading = {
      value,
      unit,
      timestamp: Date.now(),
      zone,
      isWithinRange: validateTemperature(value),
    };

    setReading(newReading);
    onRecord?.(newReading);
  };

  const formatRange = () => {
    if (unit === "C") {
      return `${expectedRange.min}–${expectedRange.max}°C`;
    }
    const fMin = Math.round(expectedRange.min * 9/5 + 32);
    const fMax = Math.round(expectedRange.max * 9/5 + 32);
    return `${fMin}–${fMax}°F`;
  };

  return (
    <View style={styles.container}>
      <Pan style={styles.card}>
        <View style={styles.iconContainer}>
          <Ionicons name="thermometer-sharp" size={48} color={colors.blue} />
        </View>

        <T kind="headline">Temperature Check</T>
        <T kind="body">{zone} · Expected range: {formatRange()}</T>

        <View style={styles.inputSection}>
          <View style={styles.inputWrapper}>
            <Ionicons name="thermometer-outline" size={24} color={colors.ink} style={styles.inputIcon} />
            <Text
              style={[
                styles.input,
                {
                  color: reading && !reading.isWithinRange
                    ? colors.danger
                    : reading && reading.isWithinRange
                    ? colors.green
                    : colors.ink,
                },
              ]}
            >
              {inputValue || "—"}
              <Text style={{ fontSize: 20, fontWeight: "400", color: colors.muted }}>{unit}</Text>
            </Text>
          </View>

          <View style={styles.unitToggle}>
            <Button
              label="°C"
              onPress={() => setUnit("C")}
              disabled={unit === "C"}
              style={unit === "C" ? "primary" : "ghost"}
            />
            <Button
              label="°F"
              onPress={() => setUnit("F")}
              disabled={unit === "F"}
              style={unit === "F" ? "primary" : "ghost"}
            />
          </View>
        </View>

        <View style={styles.keypad}>
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫"].map((key) => (
            <TouchableOpacity
              key={key}
              style={styles.key}
              onPress={() => {
                if (key === "⌫") {
                  setInputValue((prev) => prev.slice(0, -1));
                } else if (inputValue.length < 6 || key === ".") {
                  setInputValue((prev) => (key === "." && prev.includes(".") ? prev : prev + key));
                }
              }}
            >
              <T kind="headline">{key}</T>
            </TouchableOpacity>
          ))}
        </View>

        {reading ? (
          <View
            style={[
              styles.readingCard,
              {
                backgroundColor: reading.isWithinRange
                  ? "rgba(34, 197, 160, 0.08)"
                  : "rgba(239, 68, 68, 0.08)",
                borderColor: reading.isWithinRange
                  ? "rgba(34, 197, 160, 0.2)"
                  : "rgba(239, 68, 68, 0.2)",
              },
            ]}
          >
            <T kind="caption" tone={reading.isWithinRange ? "success" : "destructive"}>
              {reading.isWithinRange ? "✓ Within range" : "✗ Out of range"}
            </T>
            <T kind="body">
              {reading.value}°{reading.unit} · {zone}
            </T>
            <T kind="caption" tone="muted">
              Recorded: {new Date(reading.timestamp).toLocaleTimeString()}
            </T>
          </View>
        ) : null}

        <Button
          label="Record Temperature"
          onPress={handleRecord}
          disabled={isLoading || !inputValue}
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
    gap: space.lg,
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
  inputSection: {
    gap: space.md,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.frame,
    paddingHorizontal: space.md,
  },
  inputIcon: {
    marginRight: space.md,
  },
  input: {
    flex: 1,
    fontSize: 48,
    fontWeight: "600",
    textAlign: "center",
    paddingVertical: space.md,
  },
  unitToggle: {
    flexDirection: "row",
    gap: space.md,
    justifyContent: "center",
  },
  keypad: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.sm,
    justifyContent: "center",
    marginTop: space.md,
  },
  key: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.frame,
    alignItems: "center",
    justifyContent: "center",
  },
  readingCard: {
    padding: space.md,
    borderRadius: 8,
    gap: space.xs,
    borderWidth: 1,
  },
});