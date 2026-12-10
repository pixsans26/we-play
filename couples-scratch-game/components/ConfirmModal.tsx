import React, { useEffect } from "react";
import { View, Text, Modal, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import Animated, { FadeInDown, ZoomIn } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSound } from "@/hooks/useSound";

interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  destructive?: boolean;
  loading?: boolean;
  isDark: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmModal({
  visible,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  icon = "alert-circle-outline",
  destructive = false,
  loading = false,
  isDark,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const { playPopup } = useSound();

  useEffect(() => {
    if (visible) {
      playPopup();
    }
  }, [visible]);

  if (!visible) return null;

  const headerColors: [string, string] = destructive
    ? isDark
      ? ["#7f1d1d", "#450a0a"]
      : ["#fee2e2", "#fecaca"]
    : isDark
    ? ["#4c1d95", "#2e1065"]
    : ["#f3e8ff", "#e9d5ff"];

  const iconColor = destructive
    ? isDark
      ? "#fca5a5"
      : "#dc2626"
    : isDark
    ? "#e9d5ff"
    : "#6b21a8";

  const titleColor = destructive
    ? isDark
      ? "#ffffff"
      : "#991b1b"
    : isDark
    ? "#ffffff"
    : "#4c1d95";

  const confirmColors: [string, string] = destructive
    ? ["#ef4444", "#dc2626"]
    : ["#a855f7", "#7c3aed"];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.overlay} onPress={() => !loading && onCancel()}>
        <Pressable onPress={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 380 }}>
          <Animated.View
            entering={ZoomIn.duration(260).springify()}
            style={[
              styles.modalContainer,
              {
                backgroundColor: isDark ? "#1e1e2d" : "#ffffff",
                borderColor: destructive
                  ? isDark
                    ? "rgba(239,68,68,0.25)"
                    : "rgba(239,68,68,0.25)"
                  : isDark
                  ? "rgba(255,255,255,0.12)"
                  : "rgba(147,51,234,0.2)",
              },
            ]}
          >
            <LinearGradient colors={headerColors} style={styles.headerArea}>
              <View
                style={[
                  styles.iconCircle,
                  {
                    backgroundColor: destructive
                      ? isDark
                        ? "rgba(239,68,68,0.2)"
                        : "rgba(220,38,38,0.12)"
                      : isDark
                      ? "rgba(168,85,247,0.2)"
                      : "rgba(107,33,168,0.12)",
                  },
                ]}
              >
                <Ionicons name={icon} size={36} color={iconColor} />
              </View>
              <Animated.Text entering={FadeInDown.delay(80)} style={[styles.title, { color: titleColor }]}>
                {title}
              </Animated.Text>
            </LinearGradient>

            <View style={styles.contentArea}>
              <Animated.Text
                entering={FadeInDown.delay(140)}
                style={[styles.description, { color: isDark ? "rgba(255,255,255,0.82)" : "#475569" }]}
              >
                {message}
              </Animated.Text>

              <Animated.View entering={FadeInDown.delay(200)} style={styles.buttonRow}>
                <Pressable
                  disabled={loading}
                  onPress={onCancel}
                  style={({ pressed }) => [
                    styles.cancelButton,
                    {
                      backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "#f1f5f9",
                      opacity: pressed || loading ? 0.7 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.cancelText, { color: isDark ? "#e2e8f0" : "#334155" }]}>
                    {cancelText}
                  </Text>
                </Pressable>

                <Pressable
                  disabled={loading}
                  onPress={onConfirm}
                  style={({ pressed }) => [styles.confirmButton, { opacity: pressed || loading ? 0.85 : 1 }]}
                >
                  <LinearGradient
                    colors={confirmColors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.confirmInner}
                  >
                    {loading ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Text style={styles.confirmText}>{confirmText}</Text>
                    )}
                  </LinearGradient>
                </Pressable>
              </Animated.View>
            </View>
          </Animated.View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalContainer: {
    width: "100%",
    borderRadius: 28,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
    elevation: 10,
  },
  headerArea: {
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  title: {
    fontFamily: "DynaPuff_700Bold",
    fontSize: 22,
    textAlign: "center",
  },
  contentArea: {
    padding: 22,
    alignItems: "center",
  },
  description: {
    fontFamily: "Nunito_700Bold",
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 22,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  cancelButton: {
    flex: 1,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelText: {
    fontFamily: "Nunito_700Bold",
    fontSize: 15,
  },
  confirmButton: {
    flex: 1,
    borderRadius: 999,
    overflow: "hidden",
  },
  confirmInner: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmText: {
    color: "#ffffff",
    fontFamily: "Nunito_700Bold",
    fontSize: 15,
  },
});
