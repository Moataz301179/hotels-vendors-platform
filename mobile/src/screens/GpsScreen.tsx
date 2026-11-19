import { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, space } from "../theme";
import { Button, T, Pan } from "../components/ui";

interface GpsScreenProps {
  onComplete?: (location: { latitude: number; longitude: number; accuracy: number; timestamp: number }) => void;
}

export function GpsScreen({ onComplete }: GpsScreenProps) {
  const [location, setLocation] = useState<{ latitude: number; longitude: number; accuracy: number; timestamp: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [watchId, setWatchId] = useState<string | null>(null);

  useEffect(() => {
    if (!Platform.OS === "web") {
      const watch = navigator.geolocation.watchPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy || 0,
            timestamp: Date.now(),
          });
          setError(null);
        },
        (err) => {
          setError(`Location error: ${err.message}`);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
      );
      setWatchId(watch);
    }

    return () => {
      if (watchId && navigator.geolocation.clearWatch) {
        navigator.geolocation.clearWatch(parseInt(watchId));
      }
    };
  }, [watchId]);

  const getCurrentLocation = () => {
    setLoading(true);
    setError(null);

    if (Platform.OS === "web") {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy || 0,
            timestamp: Date.now(),
          });
          setLoading(false);
        },
        (err) => {
          setError(`Location error: ${err.message}`);
          setLoading(false);
        },
        { enableHighAccuracy: true, timeout: 15000 }
      );
    }
  };

  return (
    <View style={styles.container}>
      <Pan style={styles.card}>
        <View style={styles.iconContainer}>
          <Ionicons name="location-sharp" size={48} color={colors.blue} />
        </View>

        <T kind="headline">GPS Location</T>
        <T kind="body">Record your exact position at the delivery site.</T>

        {error ? (
          <View style={styles.errorCard}>
            <T kind="caption" tone="destructive">{error}</T>
          </View>
        ) : null}

        {location ? (
          <View style={styles.locationCard}>
            <T kind="caption">Coordinates:</T>
            <Text style={styles.coordinateText}>
              {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
            </Text>
            <T kind="caption">Accuracy: ±{Math.round(location.accuracy)}m</T>
            <T kind="caption">Timestamp: {new Date(location.timestamp).toLocaleTimeString()}</T>
          </View>
        ) : (
          <View style={styles.placeholderCard}>
            <Ionicons name="map-outline" size={48} color={colors.ink} />
            <T kind="caption" tone="muted">Location not recorded</T>
          </View>
        )}

        <Button
          label={loading ? "Loading..." : "Get Current Location"}
          onPress={getCurrentLocation}
          disabled={loading}
          style="primary"
          icon="location-sharp"
        />

        {onComplete && location ? (
          <TouchableOpacity
            style={styles.completeButton}
            onPress={() => onComplete(location)}
          >
            <T kind="caption" tone="success">Confirm Location</T>
          </TouchableOpacity>
        ) : null}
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
  errorCard: {
    backgroundColor: "rgba(239, 68, 68, 0.08)",
    borderRadius: 8,
    padding: space.md,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.2)",
  },
  locationCard: {
    backgroundColor: "rgba(91, 146, 254, 0.06)",
    borderRadius: 8,
    padding: space.md,
    gap: space.xs,
    borderWidth: 1,
    borderColor: "rgba(91, 146, 254, 0.15)",
  },
  placeholderCard: {
    backgroundColor: "rgba(0, 0, 0, 0.02)",
    borderRadius: 8,
    padding: space.xl,
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.06)",
  },
  coordinateText: {
    fontSize: 14,
    fontFamily: "monospace",
    color: colors.blue,
    textAlign: "center",
  },
  completeButton: {
    alignItems: "center",
    padding: space.md,
  },
});