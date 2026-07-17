import React from "react";
import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";
import type { Team } from "@/constants/types";

interface TeamIconProps {
  team: Team;
  size?: number;
}

export function TeamIcon({ team, size = 40 }: TeamIconProps) {
  const fontSize = size * 0.33;
  const borderRadius = size * 0.22;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius,
          backgroundColor: team.primaryColor,
          borderColor: team.secondaryColor,
          borderWidth: size * 0.05,
        },
      ]}
    >
      {team.logoUrl ? <Image source={team.logoUrl} style={styles.logo} contentFit="contain" /> : <>
      <View
        style={[
          styles.inner,
          {
            width: size * 0.45,
            height: size * 0.45,
            borderRadius: size * 0.22,
            backgroundColor: team.secondaryColor + "40",
          },
        ]}
      />
      <Text
        style={[
          styles.text,
          { fontSize, color: team.secondaryColor === "#FFFFFF" ? "#FFFFFF" : "#FFFFFF" },
        ]}
        numberOfLines={1}
      >
        {team.shortName}
      </Text>
      </>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
  },
  inner: {
    position: "absolute",
    top: "10%",
    left: "10%",
  },
  text: {
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
    zIndex: 1,
  },
  logo: { width: "86%", height: "86%" },
});
