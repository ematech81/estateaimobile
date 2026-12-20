import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { MAX_PHOTOS } from '@/lib/upload';
import { colors, radius, spacing } from '@/theme';

// Smaller files upload faster on mobile data, with no visible loss on a phone.
const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };

// Choose or take up to five photos. The first one is the cover.
export function PhotoPicker({ photos, onChange }: { photos: string[]; onChange: (photos: string[]) => void }) {
  const room = MAX_PHOTOS - photos.length;

  function add(result: ImagePicker.ImagePickerResult) {
    if (result.canceled) return;
    const picked = result.assets.map((a) => a.uri).filter((uri) => !photos.includes(uri));
    // Some Android galleries ignore the selection limit.
    onChange([...photos, ...picked.slice(0, room)]);
    if (picked.length > room) Alert.alert(`A listing can have at most ${MAX_PHOTOS} photos.`);
  }

  async function choose() {
    try {
      add(await ImagePicker.launchImageLibraryAsync({ ...OPTIONS, allowsMultipleSelection: room > 1, selectionLimit: room }));
    } catch {
      Alert.alert('Could not open your photos.');
    }
  }

  async function takePhoto() {
    try {
      const { granted } = await ImagePicker.requestCameraPermissionsAsync();
      if (!granted) return Alert.alert('Camera access is off', 'Allow camera access in your phone settings to take photos.');
      add(await ImagePicker.launchCameraAsync(OPTIONS));
    } catch {
      Alert.alert('Could not open the camera.');
    }
  }

  return (
    <View style={{ gap: spacing.md }}>
      {photos.length > 0 && (
        <View style={styles.grid}>
          {photos.map((uri, i) => (
            <View key={uri} style={styles.tile}>
              <Pressable
                onPress={() => onChange([uri, ...photos.filter((p) => p !== uri)])}
                disabled={i === 0}
                accessibilityRole="button"
                accessibilityLabel={i === 0 ? 'Cover photo' : `Make photo ${i + 1} the cover`}
                style={styles.fill}
              >
                <Image source={{ uri }} style={styles.fill} />
              </Pressable>
              {i === 0 && <Text style={styles.cover}>Cover</Text>}
              <Pressable
                onPress={() => onChange(photos.filter((p) => p !== uri))}
                accessibilityRole="button"
                accessibilityLabel={`Remove photo ${i + 1}`}
                hitSlop={8}
                style={styles.remove}
              >
                <Text style={styles.removeText}>✕</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {room > 0 && (
        <View style={styles.buttons}>
          <Pressable onPress={choose} accessibilityRole="button" style={styles.button}>
            <Text style={styles.buttonText}>🖼️  Choose photos</Text>
          </Pressable>
          <Pressable onPress={takePhoto} accessibilityRole="button" style={styles.button}>
            <Text style={styles.buttonText}>📷  Take photo</Text>
          </Pressable>
        </View>
      )}

      <Text style={styles.hint}>
        {photos.length} of {MAX_PHOTOS} added.{photos.length > 1 ? ' Tap a photo to make it the cover.' : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: { width: '31%', aspectRatio: 1, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surfaceHigh },
  fill: { width: '100%', height: '100%' },
  cover: { position: 'absolute', left: 4, bottom: 4, backgroundColor: colors.emeraldDark, color: colors.white, fontSize: 11, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.sm, overflow: 'hidden' },
  remove: { position: 'absolute', right: 4, top: 4, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(11,28,48,0.8)', alignItems: 'center', justifyContent: 'center' },
  removeText: { color: colors.white, fontSize: 13, fontWeight: '800' },
  buttons: { flexDirection: 'row', gap: spacing.sm },
  button: { flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.emeraldDark, backgroundColor: colors.card },
  buttonText: { fontSize: 13, fontWeight: '700', color: colors.emeraldDark },
  hint: { fontSize: 12, color: colors.textMuted },
});
