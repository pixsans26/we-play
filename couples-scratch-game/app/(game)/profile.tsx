import { env } from "@/lib/env";
import { apiFetch, getAvatarUrl, getAvatarSource } from "@/lib/apiClient";
import React, { useEffect, useState, useRef } from "react";
import { Platform, View, Text, Pressable, ScrollView, Animated, Easing, Image, TouchableOpacity, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Reanimated, { FadeInDown } from "react-native-reanimated";
import { BlurView } from "@/components/CustomBlurView";
import MaskedView from "@react-native-masked-view/masked-view";

import { useAuthStore } from "@/store/authStore";
import { useThemeStore, getTheme } from "@/store/themeStore";
import { useScratchHistory } from "@/hooks/useScratchHistory";
import { LEVEL_BADGES } from "@/types";
import { FadingEdgeMask } from "@/components/FadingEdgeMask/FadingEdgeMask";
import { GradientIcon } from "@/components/GradientIcon";

export default function ProfileScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const coupleProfile = useAuthStore((s) => s.coupleProfile);
  const setCoupleProfile = useAuthStore((s) => s.setCoupleProfile);
  const isPartnerA = useAuthStore((s) => s.isPartnerA);
  const isDark = useThemeStore((s) => s.isDark);
  const theme = getTheme(isDark);
  const { getAllHistory } = useScratchHistory();

  const [currentLevel, setCurrentLevel] = useState(1);
  const [completedCount, setCompletedCount] = useState(0);
  const [imageCount, setImageCount] = useState(0);
  const [taskCount, setTaskCount] = useState(0);
  const [spinCount, setSpinCount] = useState(0);
  const [lotteryCount, setLotteryCount] = useState(0);

  const bgAnim = useRef(new Animated.Value(0)).current;

  useFocusEffect(
    React.useCallback(() => {
      loadProgress();
    }, [coupleProfile, isPartnerA])
  );

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(bgAnim, { toValue: 1, duration: 4000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(bgAnim, { toValue: 0, duration: 4000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  async function loadProgress() {
    if (!coupleProfile) return;
    try {
      const BASE_URL = env.EXPO_PUBLIC_API_URL;

      // Refresh latest couple profile (including emails, interests, age, gender)
      if (user?.uid) {
        apiFetch(`${BASE_URL}/api/couple/${encodeURIComponent(user.uid)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((record) => {
            if (record && record.partnerAName) {
              setCoupleProfile({
                id: record.id,
                partnerAUid: record.partnerAUid,
                partnerBUid: record.partnerBUid ?? null,
                partnerAName: record.partnerAName,
                partnerBName: record.partnerBName ?? null,
                partnerAEmail: record.partnerAEmail ?? record.partnerAUser?.email ?? null,
                partnerBEmail: record.partnerBEmail ?? record.partnerBUser?.email ?? null,
                partnerAAvatar: record.partnerAAvatar ?? null,
                partnerBAvatar: record.partnerBAvatar ?? null,
                partnerAAge: record.partnerAAge ?? null,
                partnerBAge: record.partnerBAge ?? null,
                partnerAGender: record.partnerAGender ?? null,
                partnerBGender: record.partnerBGender ?? null,
                whatALikes: record.whatALikes ?? null,
                whatBLikes: record.whatBLikes ?? null,
                status: record.status ?? null,
                inviteCode: record.inviteCode ?? null,
              });
            }
          })
          .catch(() => {});
      }

      const resA = await apiFetch(`${BASE_URL}/api/progress/${coupleProfile.partnerAUid}`);
      let pA = { currentLevel: 1, scratchCount: 0, completedCount: 0 };
      if (resA.ok) {
        const dataA = await resA.json();
        pA = {
          currentLevel: dataA.currentLevel ?? 1,
          scratchCount: dataA.scratchCount ?? 0,
          completedCount: dataA.completedCount ?? 0,
        };
      }

      let pB = { currentLevel: 1, scratchCount: 0, completedCount: 0 };
      if (coupleProfile.partnerBUid) {
        const resB = await apiFetch(`${BASE_URL}/api/progress/${coupleProfile.partnerBUid}`);
        if (resB.ok) {
          const dataB = await resB.json();
          pB = {
            currentLevel: dataB.currentLevel ?? 1,
            scratchCount: dataB.scratchCount ?? 0,
            completedCount: dataB.completedCount ?? 0,
          };
        }
      }

      const activeProgress = isPartnerA ? pA : pB;
      setCurrentLevel(activeProgress.currentLevel);
      setCompletedCount(activeProgress.completedCount);

      const partnerBUidFallback = coupleProfile.partnerBUid || `partner_b_pending_${coupleProfile.id || "0"}`;
      const history = await getAllHistory(coupleProfile.partnerAUid, partnerBUidFallback);

      const myUid = isPartnerA
        ? coupleProfile.partnerAUid
        : (coupleProfile.partnerBUid || `partner_b_pending_${coupleProfile.id || "0"}`);

      // Per-game totals = A + B combined (total couple plays)
      setImageCount(history.filter((h) => h.taskType === "image" && h.completed).length);
      setTaskCount(history.filter((h) => h.taskType === "text" && h.completed).length);
      setSpinCount(history.filter((h) => h.taskType === "spin_wheel" && h.completed).length);
      setLotteryCount(history.filter((h) => h.taskType === "lottery" && h.completed).length);
    } catch (err) {
      console.error("Failed to load progress", err);
    }
  }

  const badge = LEVEL_BADGES[currentLevel] ?? LEVEL_BADGES[5];
  const partnerAName = coupleProfile?.partnerAName ?? "Partner A";
  const partnerBName = coupleProfile?.partnerBName ?? "Partner B";
  const isLinked = coupleProfile?.status !== "pending" && !!coupleProfile?.partnerBUid;
  const displayName = isLinked 
    ? (isPartnerA ? `${partnerAName} & ${partnerBName}` : `${partnerBName} & ${partnerAName}`)
    : (isPartnerA ? partnerAName : partnerBName);

  const heartColor = isDark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.25)";

  return (
    <LinearGradient colors={theme.background as any} locations={[0, 0.5, 1]} style={{ flex: 1 }}>

      {/* Decorative Background Hearts */}
      <Animated.View style={{ position: "absolute", top: 80, left: -20, transform: [{ rotate: "-15deg" }, { translateY: bgAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -20] }) }] }}>
        <Ionicons name="heart" size={120} color={heartColor} />
      </Animated.View>
      <Animated.View style={{ position: "absolute", top: 250, right: -10, transform: [{ rotate: "25deg" }, { translateY: bgAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 30] }) }] }}>
        <Ionicons name="heart" size={80} color={heartColor} />
      </Animated.View>
      <Animated.View style={{ position: "absolute", bottom: 150, left: 30, transform: [{ rotate: "-10deg" }, { translateY: bgAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -40] }) }] }}>
        <Ionicons name="heart" size={150} color={heartColor} />
      </Animated.View>

      {/* Blurred Header with Fade at Bottom */}
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 50,
        }}
      >
        {Platform.OS === "web" ? (
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: isDark ? "rgba(21, 0, 37, 0.85)" : "rgba(255, 255, 255, 0.85)",
              }
            ]}
          />
        ) : (
          <MaskedView
            style={StyleSheet.absoluteFill}
            maskElement={
              <LinearGradient
                colors={["black", "black", "transparent"]}
                locations={[0, 0.6, 1]}
                style={{ flex: 1 }}
              />
            }
          >
            <BlurView
              intensity={80}
              tint={isDark ? "dark" : "light"}
              style={StyleSheet.absoluteFill}
            />
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: isDark ? "rgba(21, 0, 37, 0.4)" : "rgba(255, 255, 255, 0.4)",
                }
              ]}
            />
          </MaskedView>
        )}

        <View
          style={{
            paddingTop: 56,
            paddingBottom: 24,
            paddingHorizontal: 22,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <View>
            <Text style={{ color: isDark ? "#ffffff" : "#0f172a", fontSize: 24,  fontFamily: "DynaPuff_700Bold", textShadowColor: isDark ? "rgba(0,0,0,0.3)" : "rgba(255,255,255,0.5)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 }}>Our Profile</Text>
            <Text style={{ color: isDark ? "rgba(255,255,255,0.8)" : "rgba(15,23,42,0.8)", fontSize: 13, marginTop: 1, fontFamily: "Nunito_700Bold" }}>Your couple stats</Text>
          </View>
          <View style={{ flex: 1 }} />
          <Pressable onPress={() => router.push("/(game)/edit-profile")} style={{ padding: 12, backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.05)", borderRadius: 20 }}>
             <Ionicons name="pencil" size={20} color={isDark ? "#ffffff" : "#0f172a"} />
          </Pressable>
        </View>
      </View>

      <FadingEdgeMask style={{ flex: 1 }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 140, paddingBottom: 110 }}
          showsVerticalScrollIndicator={false}
        >

          {/* Couple hero */}
          <Reanimated.View entering={FadeInDown.delay(100).duration(400)} style={{ marginBottom: 20 }}>
            <LinearGradient
              colors={theme.accentGradient as any}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={{ borderRadius: 32, overflow: "hidden", padding: 24, alignItems: "center" }}
            >
              {/* Avatars */}
              <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 14 }}>
                <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: "rgba(0,0,0,0.25)", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                  {coupleProfile?.partnerAAvatar ? (
                    <Image source={getAvatarSource(coupleProfile.partnerAAvatar)} style={{ width: "100%", height: "100%", borderRadius: 30 }} resizeMode="cover" />
                  ) : (
                    <MaterialCommunityIcons name={coupleProfile?.partnerAGender?.toLowerCase() === "female" ? "face-woman" : coupleProfile?.partnerAGender?.toLowerCase() === "male" ? "face-man" : "account"} size={36} color="rgba(255,255,255,0.7)" style={{ marginTop: 2 }} />
                  )}
                </View>
                <View style={{ marginHorizontal: -8, width: 36, height: 36, borderRadius: 32, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.4)", alignItems: "center", justifyContent: "center", zIndex: 1 }}>
                  <GradientIcon name="heart" size={18} />
                </View>
                <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: "rgba(0,0,0,0.25)", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                  {coupleProfile?.partnerBAvatar ? (
                    <Image source={getAvatarSource(coupleProfile.partnerBAvatar)} style={{ width: "100%", height: "100%", borderRadius: 30 }} resizeMode="cover" />
                  ) : (
                    <MaterialCommunityIcons name={coupleProfile?.partnerBGender?.toLowerCase() === "female" ? "face-woman" : coupleProfile?.partnerBGender?.toLowerCase() === "male" ? "face-man" : "account"} size={36} color="rgba(255,255,255,0.7)" style={{ marginTop: 2 }} />
                  )}
                </View>
              </View>
              <Text style={{ color: "#ffffff", fontSize: 22,  fontFamily: "DynaPuff_700Bold", marginBottom: 4, textShadowColor: "rgba(0,0,0,0.3)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 }}>
                {displayName}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(0,0,0,0.2)", paddingHorizontal: 12, paddingVertical: 4, borderRadius: 32, overflow: "hidden" }}>
                <Text style={{ fontSize: 18 }}>{badge.emoji}</Text>
                <Text style={{ color: "#ffffff", fontSize: 14,  fontFamily: "Nunito_700Bold" }}>
                  Level {currentLevel} • {badge.label}
                </Text>
              </View>
            </LinearGradient>
          </Reanimated.View>

          {/* Stats cards */}
          <Reanimated.View entering={FadeInDown.delay(200).duration(400)} style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
            <View style={{ width: "48%", borderRadius: 32, overflow: "hidden" }}>
              <BlurView intensity={isDark ? 40 : 60} tint={isDark ? "dark" : "light"} style={{ flex: 1, borderRadius: 24, overflow: "hidden" }}>
                <LinearGradient colors={isDark ? [theme.card.bg as string, theme.card.bg as string] : ["#eff6ff", "#ffffff"]} style={{ flex: 1, padding: 16, alignItems: "center", borderWidth: isDark ? 0 : 1, borderColor: theme.card.border, shadowColor: isDark ? "transparent" : "#3b82f6", shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.05, shadowRadius: 8, elevation: isDark ? 0 : 2 }}>
                  <Ionicons name="image-outline" size={24} color="#3b82f6" style={{ marginBottom: 4 }} />
                  <Text style={{ color: isDark ? "#ffffff" : "#0f172a", fontSize: 18,  fontFamily: "DynaPuff_700Bold" }}>{imageCount}</Text>
                  <Text style={{ color: isDark ? "rgba(255,255,255,0.8)" : "#64748b", fontSize: 10, marginTop: 2,  fontFamily: "Nunito_700Bold" }}>Moments</Text>
                </LinearGradient>
              </BlurView>
            </View>
            <View style={{ width: "48%", borderRadius: 32, overflow: "hidden" }}>
              <BlurView intensity={isDark ? 40 : 60} tint={isDark ? "dark" : "light"} style={{ flex: 1, borderRadius: 24, overflow: "hidden" }}>
                <LinearGradient colors={isDark ? [theme.card.bg as string, theme.card.bg as string] : ["#f0fdf4", "#ffffff"]} style={{ flex: 1, padding: 16, alignItems: "center", borderWidth: isDark ? 0 : 1, borderColor: theme.card.border, shadowColor: isDark ? "transparent" : "#10b981", shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.05, shadowRadius: 8, elevation: isDark ? 0 : 2 }}>
                  <Ionicons name="document-text-outline" size={24} color="#10b981" style={{ marginBottom: 4 }} />
                  <Text style={{ color: isDark ? "#ffffff" : "#0f172a", fontSize: 18,  fontFamily: "DynaPuff_700Bold" }}>{taskCount}</Text>
                  <Text style={{ color: isDark ? "rgba(255,255,255,0.8)" : "#64748b", fontSize: 10, marginTop: 2,  fontFamily: "Nunito_700Bold" }}>Missions</Text>
                </LinearGradient>
              </BlurView>
            </View>
            <View style={{ width: "48%", borderRadius: 32, overflow: "hidden" }}>
              <BlurView intensity={isDark ? 40 : 60} tint={isDark ? "dark" : "light"} style={{ flex: 1, borderRadius: 24, overflow: "hidden" }}>
                <LinearGradient colors={isDark ? [theme.card.bg as string, theme.card.bg as string] : ["#fffbeb", "#ffffff"]} style={{ flex: 1, padding: 16, alignItems: "center", borderWidth: isDark ? 0 : 1, borderColor: theme.card.border, shadowColor: isDark ? "transparent" : "#fbbf24", shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.05, shadowRadius: 8, elevation: isDark ? 0 : 2 }}>
                  <Ionicons name="disc-outline" size={24} color="#f59e0b" style={{ marginBottom: 4 }} />
                  <Text style={{ color: isDark ? "#ffffff" : "#0f172a", fontSize: 18,  fontFamily: "DynaPuff_700Bold" }}>{spinCount}</Text>
                  <Text style={{ color: isDark ? "rgba(255,255,255,0.8)" : "#64748b", fontSize: 10, marginTop: 2,  fontFamily: "Nunito_700Bold" }}>Spins</Text>
                </LinearGradient>
              </BlurView>
            </View>
            <View style={{ width: "48%", borderRadius: 32, overflow: "hidden" }}>
              <BlurView intensity={isDark ? 40 : 60} tint={isDark ? "dark" : "light"} style={{ flex: 1, borderRadius: 24, overflow: "hidden" }}>
                <LinearGradient colors={isDark ? [theme.card.bg as string, theme.card.bg as string] : ["#fdf2f8", "#ffffff"]} style={{ flex: 1, padding: 16, alignItems: "center", borderWidth: isDark ? 0 : 1, borderColor: theme.card.border, shadowColor: isDark ? "transparent" : theme.accent, shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.05, shadowRadius: 8, elevation: isDark ? 0 : 2 }}>
                  <GradientIcon name="dice-outline" size={24} style={{ marginBottom: 4 }} />
                  <Text style={{ color: isDark ? "#ffffff" : "#0f172a", fontSize: 18,  fontFamily: "DynaPuff_700Bold" }}>{lotteryCount}</Text>
                  <Text style={{ color: isDark ? "rgba(255,255,255,0.8)" : "#64748b", fontSize: 10, marginTop: 2,  fontFamily: "Nunito_700Bold" }}>Heart Draws</Text>
                </LinearGradient>
              </BlurView>
            </View>
          </Reanimated.View>

          {/* Partner Cards (YOU shown first) */}
          <Reanimated.View entering={FadeInDown.delay(300).duration(400)}>
            {(() => {
              const partnerADetails = {
                key: "partnerA",
                name: partnerAName,
                email: coupleProfile?.partnerAEmail ?? coupleProfile?.partnerAUser?.email ?? (isPartnerA ? user?.email : null) ?? null,
                age: coupleProfile?.partnerAAge ?? null,
                gender: coupleProfile?.partnerAGender ?? null,
                avatar: coupleProfile?.partnerAAvatar ?? null,
                likes: coupleProfile?.whatALikes ?? null,
                isYou: isPartnerA,
                isUnlinked: false,
                tintBg: isDark ? [theme.card.bg as string, theme.card.bg as string] : ["#fdf2f8", "#ffffff"],
                avatarBg: isDark ? "rgba(233,30,140,0.3)" : "#fce7f3",
                iconColor: isDark ? "#fbcfe8" : "#db2777",
                shadowCol: theme.accent,
              };
              const partnerBDetails = {
                key: "partnerB",
                name: partnerBName,
                email: coupleProfile?.partnerBEmail ?? coupleProfile?.partnerBUser?.email ?? (!isPartnerA ? user?.email : null) ?? null,
                age: coupleProfile?.partnerBAge ?? null,
                gender: coupleProfile?.partnerBGender ?? null,
                avatar: coupleProfile?.partnerBAvatar ?? null,
                likes: coupleProfile?.whatBLikes ?? null,
                isYou: !isPartnerA,
                isUnlinked: !isLinked,
                tintBg: isDark ? [theme.card.bg as string, theme.card.bg as string] : ["#faf5ff", "#ffffff"],
                avatarBg: isDark ? "rgba(168,85,247,0.3)" : "#f3e8ff",
                iconColor: isDark ? "#e9d5ff" : "#9333ea",
                shadowCol: "#a855f7",
              };

              const orderedPartners = isPartnerA
                ? [partnerADetails, partnerBDetails]
                : [partnerBDetails, partnerADetails];

              return orderedPartners.map((p, idx) => {
                const interestsList = p.likes
                  ? p.likes.split(",").map((s) => s.trim()).filter(Boolean)
                  : [];

                return (
                  <LinearGradient
                    key={p.key}
                    colors={p.tintBg as any}
                    style={{
                      borderRadius: 24,
                      padding: 20,
                      marginBottom: idx === 0 ? 12 : 20,
                      borderWidth: isDark ? 0 : 1,
                      borderColor: theme.card.border,
                      shadowColor: isDark ? "transparent" : p.shadowCol,
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.05,
                      shadowRadius: 8,
                      elevation: isDark ? 0 : 2,
                    }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
                      <View style={{ width: 52, height: 52, borderRadius: 26, overflow: "hidden", backgroundColor: p.avatarBg, alignItems: "center", justifyContent: "center" }}>
                        {p.avatar ? (
                          <Image source={getAvatarSource(p.avatar)} style={{ width: "100%", height: "100%" }} />
                        ) : (
                          <MaterialCommunityIcons
                            name={p.gender?.toLowerCase() === "female" ? "face-woman" : p.gender?.toLowerCase() === "male" ? "face-man" : "account"}
                            size={30}
                            color={p.iconColor}
                          />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <Text style={{ color: isDark ? "#ffffff" : "#0f172a", fontSize: 17, fontFamily: "DynaPuff_700Bold" }}>
                            {p.isUnlinked ? "Not Linked" : p.name}
                          </Text>
                        </View>
                        {p.isUnlinked ? (
                          <TouchableOpacity onPress={() => router.push("/(game)/partner")} style={{ marginTop: 6, alignSelf: "flex-start", backgroundColor: "#3b82f6", paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 }}>
                            <Text style={{ color: "#ffffff", fontSize: 12, fontFamily: "Nunito_700Bold" }}>Link Partner</Text>
                          </TouchableOpacity>
                        ) : (
                          <>
                            <Text style={{ color: isDark ? "rgba(255,255,255,0.8)" : "#475569", fontSize: 13, marginTop: 2, fontWeight: "600" }}>
                              {p.age ? `Age ${p.age}` : "Age not set"}
                              {p.gender ? ` · ${p.gender}` : ""}
                            </Text>
                            {p.email ? (
                              <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 4 }}>
                                <Ionicons name="mail-outline" size={13} color={isDark ? "rgba(255,255,255,0.65)" : "#64748b"} />
                                <Text style={{ color: isDark ? "rgba(255,255,255,0.75)" : "#475569", fontSize: 12, fontFamily: "Nunito_700Bold" }} numberOfLines={1}>
                                  {p.email}
                                </Text>
                              </View>
                            ) : null}
                          </>
                        )}
                      </View>
                      <View style={{ backgroundColor: p.isYou ? "#10b981" : (p.isUnlinked ? "#64748b" : "#ec4899"), borderRadius: 999, overflow: "hidden", paddingHorizontal: 12, paddingVertical: 6 }}>
                        <Text style={{ color: "#ffffff", fontSize: 11, fontFamily: "DynaPuff_700Bold" }}>
                          {p.isYou ? "YOU" : (p.isUnlinked ? "PENDING" : "PARTNER")}
                        </Text>
                      </View>
                    </View>

                    {/* Interests / What They Like */}
                    {!p.isUnlinked && (
                      <View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(15,23,42,0.08)" }}>
                        <Text style={{ color: isDark ? "rgba(255,255,255,0.65)" : "#64748b", fontSize: 11, fontFamily: "Nunito_700Bold", marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.6 }}>
                          Interests & Preferences
                        </Text>
                        {interestsList.length > 0 ? (
                          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                            {interestsList.map((tag) => (
                              <View
                                key={tag}
                                style={{
                                  paddingHorizontal: 10,
                                  paddingVertical: 5,
                                  borderRadius: 999,
                                  backgroundColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(236,72,153,0.1)",
                                  borderWidth: 1,
                                  borderColor: isDark ? "rgba(255,255,255,0.15)" : "rgba(236,72,153,0.2)",
                                }}
                              >
                                <Text style={{ color: isDark ? "#f9a8d4" : "#be185d", fontSize: 12, fontFamily: "Nunito_700Bold" }}>
                                  {tag}
                                </Text>
                              </View>
                            ))}
                          </View>
                        ) : (
                          <Text style={{ color: isDark ? "rgba(255,255,255,0.45)" : "#94a3b8", fontSize: 12, fontStyle: "italic" }}>
                            No interests added yet
                          </Text>
                        )}
                      </View>
                    )}
                  </LinearGradient>
                );
              });
            })()}
          </Reanimated.View>

          {/* Account & Connection Info */}
          <Reanimated.View entering={FadeInDown.delay(500).duration(400)} style={{ borderRadius: 24, overflow: "hidden", marginBottom: 20 }}>
            <BlurView intensity={isDark ? 40 : 60} tint={isDark ? "dark" : "light"} style={{ borderRadius: 24, overflow: "hidden", padding: 18, gap: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <Ionicons name="mail-outline" size={18} color={isDark ? "#ffffff" : "#4c0519"} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: isDark ? "rgba(255,255,255,0.6)" : "#64748b", fontSize: 11, fontFamily: "Nunito_700Bold" }}>Signed-in Account</Text>
                  <Text style={{ color: isDark ? "#ffffff" : "#4c0519", fontSize: 14, fontWeight: "600" }}>{user?.email ?? "No email"}</Text>
                </View>
              </View>
              {coupleProfile?.inviteCode ? (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(15,23,42,0.08)" }}>
                  <Ionicons name="key-outline" size={18} color={isDark ? "#ffffff" : "#4c0519"} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: isDark ? "rgba(255,255,255,0.6)" : "#64748b", fontSize: 11, fontFamily: "Nunito_700Bold" }}>Couple Invite Code</Text>
                    <Text style={{ color: isDark ? "#ffffff" : "#4c0519", fontSize: 14, fontFamily: "DynaPuff_700Bold", letterSpacing: 1.5 }}>{coupleProfile.inviteCode}</Text>
                  </View>
                  <View style={{ backgroundColor: isLinked ? "rgba(16,185,129,0.2)" : "rgba(245,158,11,0.2)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}>
                    <Text style={{ color: isLinked ? "#10b981" : "#f59e0b", fontSize: 11, fontFamily: "Nunito_700Bold" }}>
                      {isLinked ? "Connected" : "Pending"}
                    </Text>
                  </View>
                </View>
              ) : null}
            </BlurView>
          </Reanimated.View>

          {/* History */}
          <Reanimated.View entering={FadeInDown.delay(600).duration(400)} style={{ borderRadius: 999, overflow: "hidden" }}>
            <BlurView intensity={isDark ? 40 : 60} tint={isDark ? "dark" : "light"} style={{ borderRadius: 999, overflow: "hidden" }}>
              <Pressable
                onPress={() => router.push("/(game)/history")}
                style={({ pressed }) => ({
                  opacity: pressed ? 0.8 : 1,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  paddingVertical: 15,
                  backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.05)",
                })}
              >
                <Ionicons name="heart" size={20} color={isDark ? "#ffffff" : "#4c0519"} />
                <Text style={{ color: isDark ? "#ffffff" : "#4c0519", fontSize: 16,  fontFamily: "DynaPuff_700Bold", textShadowColor: isDark ? "rgba(0,0,0,0.3)" : "rgba(255,255,255,0.5)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 }}>Our History</Text>
              </Pressable>
            </BlurView>
          </Reanimated.View>

          {/* Footer info */}
          <View style={{ alignItems: "center", marginTop: 24, marginBottom: 24 }}>
            <Text style={{ color: isDark ? "rgba(255,255,255,0.6)" : "rgba(15,23,42,0.6)", fontSize: 12, fontWeight: "700" }}>
              Keep scratching to level up!
            </Text>
          </View>
        </ScrollView>
      </FadingEdgeMask>
    </LinearGradient>
  );
}
