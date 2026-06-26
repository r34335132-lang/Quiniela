import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { QUINIELA_STATUS_LABELS } from "@/constants/scoring";
import type { Quiniela } from "@/constants/types";

interface Props {
  quiniela: Quiniela;
  compact?: boolean;
}

export function QuinielaStatusBadge({ quiniela, compact }: Props) {
  const config = QUINIELA_STATUS_LABELS[quiniela.status] ?? { label: quiniela.status, color: "#8899BB" };

  return (
    <View style={styles.row}>
      <View style={[styles.badge, { backgroundColor: config.color + "22" }]}>
        <Text style={[styles.badgeText, { color: config.color }]}>{config.label}</Text>
      </View>
      {!compact && quiniela.isValidated && (
        <View style={[styles.check, { backgroundColor: "#00E67622" }]}>
          <Feather name="check" size={12} color="#00E676" />
          <Text style={[styles.checkText, { color: "#00E676" }]}>Validado</Text>
        </View>
      )}
      {!compact && quiniela.isDepositConfirmed && (
        <View style={[styles.check, { backgroundColor: "#7B61FF22" }]}>
          <Feather name="check-circle" size={12} color="#7B61FF" />
          <Text style={[styles.checkText, { color: "#7B61FF" }]}>Depósito confirmado</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  check: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  checkText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
});
