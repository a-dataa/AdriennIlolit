import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { useColors } from "@/hooks/useColors";

export function SkeletonCard() {
  const colors = useColors();
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [opacity]);

  const s = StyleSheet.create({
    card: {
      flex: 1,
      borderRadius: 12,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    imageArea: {
      aspectRatio: 1,
      width: "100%",
      backgroundColor: colors.muted,
    },
    info: { padding: 8, gap: 6 },
    line1: { height: 14, borderRadius: 4, backgroundColor: colors.muted, width: "60%" },
    line2: { height: 10, borderRadius: 4, backgroundColor: colors.muted, width: "90%" },
  });

  return (
    <Animated.View style={[s.card, { opacity }]}>
      <View style={s.imageArea} />
      <View style={s.info}>
        <View style={s.line1} />
        <View style={s.line2} />
      </View>
    </Animated.View>
  );
}
