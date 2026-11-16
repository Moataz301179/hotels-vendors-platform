import { useEffect, useRef, useState } from "react";
import { Animated, Easing, ScrollView, Text, View } from "react-native";
import { hotelCommodityBoard, type CommodityQuote } from "../market/commodities";
import { useLocale } from "../i18n";
import { useReduceMotion } from "../motion";
import { colors, space, type as typeScale } from "../theme";
import { T } from "./ui";

function Quote({ item }: { item: CommodityQuote }) {
  const up = item.changePct >= 0;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", flexShrink: 0, marginEnd: space.lg, gap: 6 }}>
      <Text allowFontScaling style={[typeScale.label, { color: colors.ink, writingDirection: "rtl" }]}>
        {item.nameAr}
      </Text>
      <Text allowFontScaling style={[typeScale.headline, { color: colors.ink }]}>
        {`${item.price} ${item.currency}`}
      </Text>
      <Text allowFontScaling style={[typeScale.caption, { color: colors.muted }]}>
        {`/ ${item.unitAr}`}
      </Text>
      <Text allowFontScaling style={[typeScale.caption, { color: up ? colors.green : colors.danger }]}>
        {`${up ? "+" : ""}${item.changePct.toFixed(1)}%`}
      </Text>
      <Text allowFontScaling style={[typeScale.caption, { color: colors.muted, marginStart: space.sm }]}>
        ·
      </Text>
    </View>
  );
}

/**
 * Flat market-reference ticker. The second run is visual only.
 */
export function CommodityStrap({
  items = hotelCommodityBoard,
}: {
  items?: CommodityQuote[];
}) {
  const { t, isRtl } = useLocale();
  const reduceMotion = useReduceMotion();
  const offset = useRef(new Animated.Value(0)).current;
  const [cycleWidth, setCycleWidth] = useState(0);

  useEffect(() => {
    if (reduceMotion || cycleWidth <= 0 || items.length === 0) {
      offset.setValue(0);
      return;
    }
    offset.setValue(0);
    const animation = Animated.loop(
      Animated.timing(offset, {
        toValue: -cycleWidth,
        duration: Math.max(12000, cycleWidth * 12),
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [cycleWidth, items.length, offset, reduceMotion]);

  if (items.length === 0) return null;

  const quotes = (duplicate: boolean) => (
    <View
      onLayout={duplicate ? undefined : (event) => setCycleWidth(Math.ceil(event.nativeEvent.layout.width))}
      accessibilityElementsHidden={duplicate}
      importantForAccessibility={duplicate ? "no-hide-descendants" : "auto"}
      style={{ flexDirection: "row", alignItems: "center", alignSelf: "flex-start", flexShrink: 0 }}
    >
      {items.map((item) => <Quote key={item.id} item={item} />)}
    </View>
  );

  return (
    <View style={{ gap: space.xs }} testID="commodity-strap">
      <View style={{ flexDirection: isRtl ? "row-reverse" : "row", justifyContent: "space-between", alignItems: "center" }}>
        <T kind="caption">{t("market.strap")}</T>
        <T kind="caption" tone="muted">{t("market.reference")}</T>
      </View>
      <View style={{ overflow: "hidden", width: "100%", borderBottomWidth: 1, borderBottomColor: colors.lineSoft, paddingBottom: space.sm }}>
        {reduceMotion ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: "center" }}>
            {quotes(false)}
          </ScrollView>
        ) : (
          <Animated.View style={{ flexDirection: "row", alignItems: "center", alignSelf: "flex-start", transform: [{ translateX: offset }] }}>
            {quotes(false)}
            {quotes(true)}
          </Animated.View>
        )}
      </View>
    </View>
  );
}
