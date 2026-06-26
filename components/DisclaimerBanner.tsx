import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { DISCLAIMER_TEXT } from "@/constants/whatsapp";
import { useColors } from "@/hooks/useColors";

export function DisclaimerBanner() {
  const colors = useColors();
  return (
    <View style={[styles.wrap, { backgroundColor: colors.muted, borderColor: colors.border }]}>
      <Feather name="info" size={14} color={colors.mutedForeground} />
      <Text style={[styles.text, { color: colors.mutedForeground }]}>{DISCLAIMER_TEXT}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "flex-start",
  },
  text: { flex: 1, fontSize: 10, fontFamily: "Inter_400Regular", lineHeight: 15 },
});
