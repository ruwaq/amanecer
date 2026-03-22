import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";

import { withOpacity } from "@amanecer/shared-utils";

import { useTheme } from "../../../shared/theme/ThemeProvider";

const MAX_PHOTOS = 3;
const IMAGE_QUALITY = 0.7;

type PhotoPickerProps = {
  photoUris: string[];
  onPhotosChange: (uris: string[]) => void;
};

export function PhotoPicker({ photoUris, onPhotosChange }: PhotoPickerProps) {
  const theme = useTheme();
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const canAddMore = photoUris.length < MAX_PHOTOS;

  const requestCameraPermission = async (): Promise<boolean> => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permiso necesario",
        "Necesitamos acceso a la camara para tomar fotos.",
        [{ text: "Entendido" }],
      );
      return false;
    }
    return true;
  };

  const requestGalleryPermission = async (): Promise<boolean> => {
    const { status } =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permiso necesario",
        "Necesitamos acceso a tu galeria para seleccionar fotos.",
        [{ text: "Entendido" }],
      );
      return false;
    }
    return true;
  };

  const handleCamera = async () => {
    if (!canAddMore) return;
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        quality: IMAGE_QUALITY,
        allowsEditing: false,
      });

      if (!result.canceled && result.assets[0]) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPhotosChange([...photoUris, result.assets[0].uri]);
      }
    } catch {
      Alert.alert("Error", "No se pudo tomar la foto. Intenta de nuevo.");
    }
  };

  const handleGallery = async () => {
    if (!canAddMore) return;
    const hasPermission = await requestGalleryPermission();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: IMAGE_QUALITY,
        allowsEditing: false,
      });

      if (!result.canceled && result.assets[0]) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPhotosChange([...photoUris, result.assets[0].uri]);
      }
    } catch {
      Alert.alert(
        "Error",
        "No se pudo seleccionar la foto. Intenta de nuevo.",
      );
    }
  };

  const handleRemovePhoto = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const updated = photoUris.filter((_, i) => i !== index);
    onPhotosChange(updated);
  };

  const handlePreview = (uri: string) => {
    setPreviewUri(uri);
  };

  return (
    <View>
      {/* Photo thumbnails */}
      {photoUris.length > 0 && (
        <View style={styles.thumbnailGrid}>
          {photoUris.map((uri, index) => (
            <View key={uri} style={styles.thumbnailWrapper}>
              <Pressable
                onPress={() => handlePreview(uri)}
                accessibilityRole="button"
                accessibilityLabel={`Ver foto ${index + 1}`}
              >
                <Image
                  source={{ uri }}
                  style={[
                    styles.thumbnail,
                    { borderColor: theme.border },
                  ]}
                />
              </Pressable>
              <Pressable
                onPress={() => handleRemovePhoto(index)}
                style={[
                  styles.removeButton,
                  { backgroundColor: theme.background },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Eliminar foto ${index + 1}`}
              >
                <Ionicons name="close-circle" size={22} color={theme.text} />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {/* Add photo buttons */}
      {canAddMore && (
        <View
          style={[
            styles.addRow,
            { backgroundColor: withOpacity(theme.surfaceVariant, 0.5) },
          ]}
        >
          <Pressable
            onPress={() => void handleCamera()}
            style={[
              styles.addButton,
              { backgroundColor: withOpacity(theme.primary, 0.1) },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Tomar foto con camara"
          >
            <Ionicons name="camera-outline" size={22} color={theme.primary} />
            <Text style={[styles.addButtonText, { color: theme.primary }]}>
              Camara
            </Text>
          </Pressable>
          <Pressable
            onPress={() => void handleGallery()}
            style={[
              styles.addButton,
              { backgroundColor: withOpacity(theme.accent, 0.1) },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Seleccionar de galeria"
          >
            <Ionicons name="images-outline" size={22} color={theme.accent} />
            <Text style={[styles.addButtonText, { color: theme.accent }]}>
              Galeria
            </Text>
          </Pressable>
        </View>
      )}

      {/* Counter */}
      {photoUris.length > 0 && (
        <Text style={[styles.counter, { color: theme.textTertiary }]}>
          {photoUris.length}/{MAX_PHOTOS} fotos
        </Text>
      )}

      {/* Full screen preview modal */}
      <Modal
        visible={previewUri !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewUri(null)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: theme.overlay }]}>
          <Pressable
            onPress={() => setPreviewUri(null)}
            style={styles.modalCloseArea}
            accessibilityRole="button"
            accessibilityLabel="Cerrar vista previa"
          >
            <View style={styles.modalCloseButton}>
              <Ionicons name="close" size={28} color="#FFFFFF" />
            </View>
          </Pressable>
          {previewUri && (
            <Image
              source={{ uri: previewUri }}
              style={styles.fullImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  thumbnailGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 10,
  },
  thumbnailWrapper: {
    position: "relative",
  },
  thumbnail: {
    width: 90,
    height: 90,
    borderRadius: 12,
    borderWidth: 1,
  },
  removeButton: {
    position: "absolute",
    top: -6,
    right: -6,
    borderRadius: 11,
  },
  addRow: {
    flexDirection: "row",
    gap: 10,
    padding: 12,
    borderRadius: 12,
  },
  addButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: "500",
  },
  counter: {
    fontSize: 12,
    textAlign: "right",
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  modalCloseArea: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 10,
  },
  modalCloseButton: {
    padding: 8,
  },
  fullImage: {
    width: "90%",
    height: "80%",
  },
});
