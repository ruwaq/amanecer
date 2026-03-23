import { useCallback, useEffect, useMemo } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";

type CelebrationProps = {
  visible: boolean;
  onComplete?: () => void;
  milestone?: number;
  milestoneLabel?: string;
  milestoneMessage?: string;
};

const PARTICLE_EMOJIS = [
  "\u{1F331}", // seedling
  "\u{1F33F}", // herb
  "\u{1F33B}", // sunflower
  "\u{1F333}", // tree
  "\u{1F33A}", // hibiscus
  "\u2728",    // sparkles
  "\u2B50",    // star
  "\u{1F389}", // party
];

const PARTICLE_COUNT = 18;
const ANIMATION_DURATION = 3000;

type ParticleConfig = {
  emoji: string;
  startX: number;
  delay: number;
  fallDuration: number;
  drift: number;
  size: number;
};

function generateParticles(screenWidth: number): ParticleConfig[] {
  const particles: ParticleConfig[] = [];
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push({
      emoji: PARTICLE_EMOJIS[i % PARTICLE_EMOJIS.length]!,
      startX: Math.random() * (screenWidth - 40),
      delay: Math.random() * 800,
      fallDuration: 1800 + Math.random() * 1200,
      drift: (Math.random() - 0.5) * 60,
      size: 18 + Math.random() * 14,
    });
  }
  return particles;
}

function Particle({
  config,
  visible,
  screenHeight,
}: {
  config: ParticleConfig;
  visible: boolean;
  screenHeight: number;
}) {
  const translateY = useSharedValue(-50);
  const translateX = useSharedValue(config.startX);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      translateY.value = -50;
      translateX.value = config.startX;
      opacity.value = 0;

      // Fade in, then fall, then fade out
      opacity.value = withDelay(
        config.delay,
        withSequence(
          withTiming(1, { duration: 200 }),
          withTiming(1, { duration: config.fallDuration - 600 }),
          withTiming(0, { duration: 400 }),
        ),
      );

      translateY.value = withDelay(
        config.delay,
        withTiming(screenHeight + 50, {
          duration: config.fallDuration,
          easing: Easing.in(Easing.quad),
        }),
      );

      translateX.value = withDelay(
        config.delay,
        withTiming(config.startX + config.drift, {
          duration: config.fallDuration,
          easing: Easing.inOut(Easing.sin),
        }),
      );
    } else {
      opacity.value = 0;
      translateY.value = -50;
    }
  }, [visible, config, screenHeight, translateY, translateX, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
    ],
    opacity: opacity.value,
  }));

  return (
    <Animated.Text
      style={[
        styles.particle,
        { fontSize: config.size },
        animatedStyle,
      ]}
    >
      {config.emoji}
    </Animated.Text>
  );
}

export function Celebration({
  visible,
  onComplete,
  milestone,
  milestoneLabel,
  milestoneMessage,
}: CelebrationProps) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const bannerOpacity = useSharedValue(0);
  const bannerScale = useSharedValue(0.5);

  const particles = useMemo(
    () => generateParticles(screenWidth),
    [screenWidth],
  );

  const handleComplete = useCallback(() => {
    onComplete?.();
  }, [onComplete]);

  useEffect(() => {
    if (visible) {
      // Banner animation: scale in, hold, fade out
      bannerOpacity.value = withSequence(
        withTiming(1, { duration: 400 }),
        withTiming(1, { duration: 1800 }),
        withTiming(0, { duration: 600, easing: Easing.out(Easing.quad) }),
      );
      bannerScale.value = withSequence(
        withTiming(1, { duration: 400, easing: Easing.out(Easing.back(1.5)) }),
        withTiming(1, { duration: 1800 }),
        withTiming(0.8, { duration: 600 }),
      );

      // Call onComplete after full animation
      const timer = setTimeout(() => {
        handleComplete();
      }, ANIMATION_DURATION);
      return () => clearTimeout(timer);
    } else {
      bannerOpacity.value = 0;
      bannerScale.value = 0.5;
    }

    return undefined;
  }, [visible, bannerOpacity, bannerScale, handleComplete]);

  const bannerAnimatedStyle = useAnimatedStyle(() => ({
    opacity: bannerOpacity.value,
    transform: [{ scale: bannerScale.value }],
  }));

  if (!visible) return null;

  return (
    <View style={styles.overlay} pointerEvents="none">
      {/* Falling particles */}
      {particles.map((config, index) => (
        <Particle
          key={index}
          config={config}
          visible={visible}
          screenHeight={screenHeight}
        />
      ))}

      {/* Milestone banner */}
      {milestone ? (
        <Animated.View style={[styles.bannerContainer, bannerAnimatedStyle]}>
          <View style={styles.banner}>
            <Text style={styles.bannerEmoji}>{"\u{1F389}"}</Text>
            <Text style={styles.bannerMilestone}>
              {milestoneLabel ?? `${milestone} days!`}
            </Text>
            {milestoneMessage ? (
              <Text style={styles.bannerMessage}>{milestoneMessage}</Text>
            ) : null}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
  },
  particle: {
    position: "absolute",
  },
  bannerContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  banner: {
    backgroundColor: "rgba(0, 0, 0, 0.85)",
    borderRadius: 20,
    paddingHorizontal: 32,
    paddingVertical: 24,
    alignItems: "center",
    gap: 8,
    maxWidth: 280,
  },
  bannerEmoji: {
    fontSize: 40,
  },
  bannerMilestone: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#FFC107",
  },
  bannerMessage: {
    fontSize: 15,
    color: "#FAFAF8",
    textAlign: "center",
    lineHeight: 20,
  },
});
