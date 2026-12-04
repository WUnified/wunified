import { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { PhotoViewer } from '../../../components/PhotoViewer';
import { Colors } from '../../../constants/colors';
import { Fonts } from '../../../constants/typography';

interface ListingPhotoGalleryProps {
  images: readonly string[];
  listingTitle: string;
}

export function ListingPhotoGallery({ images, listingTitle }: ListingPhotoGalleryProps) {
  const { width: windowWidth } = useWindowDimensions();
  const [width, setWidth] = useState(windowWidth);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);

  if (images.length === 0) {
    return (
      <View style={styles.placeholder}>
        <Text style={styles.placeholderText}>No photo available</Text>
      </View>
    );
  }

  return (
    <View
      onLayout={({ nativeEvent }) => {
        if (nativeEvent.layout.width > 0) setWidth(nativeEvent.layout.width);
      }}
    >
      <ScrollView
        horizontal
        onMomentumScrollEnd={({ nativeEvent }) => {
          setCurrentIndex(Math.round(nativeEvent.contentOffset.x / width));
        }}
        pagingEnabled
        showsHorizontalScrollIndicator={false}
      >
        {images.map((image, index) => (
          <Pressable
            accessibilityHint="Opens the whole photo full screen"
            accessibilityLabel={`Enlarge photo ${index + 1} of ${images.length}`}
            accessibilityRole="imagebutton"
            key={`${image}-${index}`}
            onPress={() => setViewerUrl(image)}
          >
            <Image
              accessibilityLabel={`${listingTitle}, photo ${index + 1} of ${images.length}`}
              resizeMode="contain"
              source={{ uri: image }}
              style={[styles.image, { width }]}
            />
          </Pressable>
        ))}
      </ScrollView>
      {/* Always shown, so students know the whole photo is a tap away. */}
      <View pointerEvents="none" style={styles.counter}>
        <Text style={styles.counterText}>
          {images.length > 1
            ? `${currentIndex + 1} / ${images.length} · Tap to enlarge`
            : 'Tap to enlarge'}
        </Text>
      </View>
      <PhotoViewer onClose={() => setViewerUrl(null)} url={viewerUrl} />
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    // The detail view shows the whole photo; a dark matte frames tall photos instead
    // of bright bars.
    backgroundColor: Colors.background,
    height: 240,
  },
  placeholder: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    height: 180,
    justifyContent: 'center',
  },
  placeholderText: {
    color: Colors.textMuted,
    fontFamily: Fonts.body,
    fontSize: 13,
  },
  counter: {
    alignSelf: 'center',
    backgroundColor: Colors.glass,
    borderRadius: 999,
    bottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
    position: 'absolute',
  },
  counterText: {
    color: Colors.text,
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
});
