import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { MAX_REVIEW_COMMENT_LENGTH, validateReview } from '@/lib/review-rules';
import { submitRideReview } from '@/lib/reviews';

const ACCENT = '#FF6B35';
const GOLD = '#F5B700';
const RED = '#EF4444';

const STAR_LABELS = ['', 'Poor', 'Below average', 'Okay', 'Good', 'Excellent'];

type Props = {
  visible: boolean;
  bookingId: string | null;
  driverName: string;
  routeLabel: string;
  onClose: () => void;
  onSubmitted: (bookingId: string, rating: number) => void;
  cardBg: string;
  textPri: string;
  textSub: string;
  hair: string;
  inputBg: string;
};

export function RateDriverModal({
  visible,
  bookingId,
  driverName,
  routeLabel,
  onClose,
  onSubmitted,
  cardBg,
  textPri,
  textSub,
  hair,
  inputBg,
}: Props) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setRating(0);
      setComment('');
      setError(null);
      setSubmitting(false);
    }
  }, [visible, bookingId]);

  async function onSubmit() {
    if (!bookingId || submitting) return;
    const validationError = validateReview(rating, comment);
    if (validationError) {
      setError(validationError);
      return;
    }
    setSubmitting(true);
    setError(null);
    const err = await submitRideReview(bookingId, rating, comment);
    setSubmitting(false);
    if (err) {
      setError(err);
      return;
    }
    onSubmitted(bookingId, rating);
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdropWrap}
      >
        <Pressable style={styles.backdrop} onPress={submitting ? undefined : onClose} />
        <View style={[styles.sheet, { backgroundColor: cardBg, borderColor: hair }]}>
          <ThemedText style={[styles.title, { color: textPri }]}>Rate {driverName}</ThemedText>
          <ThemedText style={[styles.route, { color: textSub }]} numberOfLines={1}>
            {routeLabel}
          </ThemedText>

          <View style={styles.starsRow} accessibilityRole="adjustable" accessibilityLabel="Star rating">
            {[1, 2, 3, 4, 5].map(n => (
              <Pressable
                key={n}
                onPress={() => {
                  setRating(n);
                  setError(null);
                }}
                hitSlop={6}
                accessibilityLabel={`${n} star${n === 1 ? '' : 's'}`}
              >
                <IconSymbol name={n <= rating ? 'star.fill' : 'star'} size={38} color={n <= rating ? GOLD : textSub} />
              </Pressable>
            ))}
          </View>
          <ThemedText style={[styles.starLabel, { color: rating ? textPri : textSub }]}>
            {rating ? STAR_LABELS[rating] : 'Tap a star'}
          </ThemedText>

          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="Anything to share about the trip? (optional)"
            placeholderTextColor={textSub}
            multiline
            maxLength={MAX_REVIEW_COMMENT_LENGTH}
            style={[styles.input, { backgroundColor: inputBg, color: textPri, borderColor: hair }]}
          />

          {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}

          <Pressable onPress={onSubmit} disabled={submitting} style={[styles.submitWrap, { opacity: rating ? 1 : 0.5 }]}>
            <LinearGradient colors={[ACCENT, '#FF4500']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.submitGrad}>
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <ThemedText style={styles.submitText}>Submit rating</ThemedText>
              )}
            </LinearGradient>
          </Pressable>
          <Pressable onPress={onClose} disabled={submitting} style={styles.laterBtn}>
            <ThemedText style={[styles.laterText, { color: textSub }]}>Not now</ThemedText>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdropWrap: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 20,
    paddingBottom: 32,
    gap: 10,
  },
  title: { fontSize: 20, fontWeight: '900', textAlign: 'center' },
  route: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  starsRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 8 },
  starLabel: { fontSize: 14, fontWeight: '800', textAlign: 'center' },
  input: {
    minHeight: 84,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    fontSize: 14,
    textAlignVertical: 'top',
    marginTop: 4,
  },
  error: { color: RED, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  submitWrap: { borderRadius: 14, overflow: 'hidden', marginTop: 4 },
  submitGrad: { height: 50, alignItems: 'center', justifyContent: 'center' },
  submitText: { color: '#fff', fontSize: 15, fontWeight: '900' },
  laterBtn: { alignItems: 'center', paddingVertical: 6 },
  laterText: { fontSize: 13, fontWeight: '700' },
});
