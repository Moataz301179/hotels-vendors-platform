import React, { useRef, useState } from "react";
import { View, Image, Pressable, Text } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import jpeg from "jpeg-js";
import { toByteArray } from "base64-js";
import { locatePacks } from "./recognition.mjs";

export function CameraPanel({ mode, onScan, onSuggest, t, Button, close }) {
  const [permission, request] = useCameraPermissions(),
    camera = useRef(null),
    busy = useRef(false);
  const [frame, setFrame] = useState(null),
    [first, setFirst] = useState(null),
    [boxes, setBoxes] = useState(null),
    [error, setError] = useState(false);
  const size = useRef({ width: 1, height: 1 });
  async function capture() {
    if (busy.current) return;
    busy.current = true;
    try {
      const shot = await camera.current.takePictureAsync({ quality: 0.45, base64: true });
      const pixels = jpeg.decode(toByteArray(shot.base64), {
        useTArray: true,
        maxMemoryUsageInMB: 150,
      });
      setFrame({ pixels, uri: shot.uri });
    } catch {
      setError(true);
    } finally {
      busy.current = false;
    }
  }
  return (
    <View style={{ gap: 10 }}>
      {error && (
        <Text>
          {t("Capture failed. Use manual entry.", "تعذر التصوير. استخدم الإدخال اليدوي.")}
        </Text>
      )}
      {!permission?.granted ? (
        <Button label={t("Allow camera", "السماح بالكاميرا")} action={request} />
      ) : frame ? (
        <>
          <Text>
            {first
              ? t("Tap the opposite corner.", "اضغط على الزاوية المقابلة.")
              : t("Tap one corner of a visible pack.", "اضغط على إحدى زوايا العبوة.")}
          </Text>
          <Pressable
            accessibilityRole="imagebutton"
            accessibilityLabel={t("Select package corners", "تحديد زوايا العبوة")}
            onLayout={(e) => (size.current = e.nativeEvent.layout)}
            style={{ aspectRatio: frame.pixels.width / frame.pixels.height, width: "100%" }}
            onPress={(e) => {
              const p = {
                x: e.nativeEvent.locationX / size.current.width,
                y: e.nativeEvent.locationY / size.current.height,
              };
              if (!first) {
                setFirst(p);
                setBoxes(null);
              } else {
                setBoxes(locatePacks(frame.pixels, first, p));
                setFirst(null);
              }
            }}
          >
            <Image
              pointerEvents="none"
              source={{ uri: frame.uri }}
              style={{ width: "100%", height: "100%" }}
            />
            {boxes?.map((b, i) => (
              <View
                pointerEvents="none"
                key={i}
                style={{
                  position: "absolute",
                  left: b.x * size.current.width,
                  top: b.y * size.current.height,
                  width: b.w * size.current.width,
                  height: b.h * size.current.height,
                  borderWidth: 3,
                  borderColor: "#7a5197",
                }}
              />
            ))}
          </Pressable>
          {boxes?.length > 0 ? (
            <Button
              label={t("Review suggested count", "مراجعة العدد المقترح") + " · " + boxes.length}
              action={() => onSuggest(boxes.length)}
            />
          ) : (
            boxes && (
              <Text>
                {t(
                  "No confident match. Enter quantity manually.",
                  "تعذر تحديد العبوات. أدخل العدد يدوياً.",
                )}
              </Text>
            )
          )}
        </>
      ) : (
        <>
          <CameraView
            ref={camera}
            style={{ height: 275, borderRadius: 16, overflow: "hidden" }}
            barcodeScannerSettings={{
              barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e", "code128", "qr"],
            }}
            onBarcodeScanned={
              mode === "scan"
                ? ({ data }) => {
                    if (!busy.current) {
                      busy.current = true;
                      onScan(data);
                    }
                  }
                : undefined
            }
          />
          {mode === "photo" && <Button label={t("Capture shelf", "تصوير الرف")} action={capture} />}
        </>
      )}
      <Button label={t("Close camera", "إغلاق الكاميرا")} action={close} />
    </View>
  );
}
