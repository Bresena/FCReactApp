import { db } from '@/lib/firebase';
import { useRouter } from 'expo-router';
import { collection, onSnapshot } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View
} from 'react-native';



const { width } = Dimensions.get('window');

// Featured headlines (unchanged)
const FEATURED_HEADLINES: NewsItem[] = [];

// Resolve the correct image source for React Native <Image />
function getImageSource(imageBase64?: string, imageUrl?: string) {
  // Validate Base64 string - must start with 'data:' and have content
  if (imageBase64 && imageBase64.startsWith('data:')) {
    console.log('📷 Using Base64 image, size:', imageBase64.length, 'bytes');
    return { uri: imageBase64 };
  }
  
  // Use URL if available and valid (handles both Cloud Storage and HTTP URLs)
  if (imageUrl && (imageUrl.startsWith('http://') || imageUrl.startsWith('https://'))) {
    console.log('🔗 Using Cloud Storage URL image');
    return { uri: imageUrl };
  }
  
  // Fallback to placeholder
  console.log('❌ No valid image, using placeholder');
  return { uri: 'data:image/png;base64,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' };
}

type NewsItem = {
  id: string;
  title: string;
  summary: string;
  url?: string;
  imageUrl?: string;
  imageBase64?: string;
  createdAt?: any;
  createdByAdmin?: boolean;
  usedDefaultWallpaper?: boolean;
  isVerifiedTrue?: boolean;
};


// Helpers for reading time & relative time
function approxReadingTime(summary?: string) {
  if (!summary) return '1 min read';
  const words = summary.trim().split(/\s+/).length;
  const minutes = Math.max(1, Math.round(words / 200));
  return `${minutes} min read`;
}

function relativeTimeLabel(createdAt?: any) {
  if (!createdAt) return null;
  const date = createdAt.toDate ? createdAt.toDate() : new Date(createdAt);
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} mins ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hrs ago`;
  const days = Math.floor(hrs / 24);
  return `${days} days ago`;
}

// Serialize news item for query string
// NOTE: Do NOT include imageBase64 in URL params - it's too large and will be fetched from Firestore
function serializeNewsItem(item: NewsItem) {
  const createdAtIso = item.createdAt
    ? item.createdAt.toDate
      ? item.createdAt.toDate().toISOString()
      : new Date(item.createdAt).toISOString()
    : undefined;
  return {
    id: item.id,
    title: item.title,
    summary: item.summary,
    url: item.url || '',
    imageUrl: item.imageUrl || '',
    createdAt: createdAtIso,
  } as Record<string, string | undefined>;
}

export default function HomeScreen() {
  const router = useRouter();
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Use an unordered real-time listener and sort client-side. This avoids
    // Firestore query ordering on a server timestamp field which can delay
    // the appearance of locally-written documents until the server resolves
    // the timestamp. We prioritize locally-pending writes so new submissions
    // are shown immediately, then order by server timestamp when available.
    const newsRef = collection(db, 'news');
    const unsubscribe = onSnapshot(newsRef, (snapshot) => {
      const itemsWithMeta = snapshot.docs.map((docSnap) => {
        const data = docSnap.data() as Omit<NewsItem, 'id'>;
        const serverTs = data.createdAt?.toMillis?.()
          || (data.createdAt?.seconds ? data.createdAt.seconds * 1000 : undefined);
        const createTime = docSnap.createTime ? docSnap.createTime.toMillis() : 0;
        const isPending = docSnap.metadata?.hasPendingWrites ?? false;

        const logData = {
          id: docSnap.id,
          title: data.title?.substring(0, 30),
          hasImageBase64: !!data.imageBase64,
          imageBase64Length: data.imageBase64?.length || 0,
          imageBase64Preview: data.imageBase64?.substring(0, 50) || 'N/A',
          hasImageUrl: !!data.imageUrl,
          imageUrl: data.imageUrl?.substring(0, 50) || 'N/A',
          hasUsedDefaultWallpaper: !!data.usedDefaultWallpaper,
          usedDefaultWallpaper: data.usedDefaultWallpaper,
          allKeys: Object.keys(data),
          isPending,
          serverTs,
          createTime,
        };
        console.log('📰 News item fetched:', logData);

        return {
          id: docSnap.id,
          ...data,
          __isPending: isPending,
          __serverTs: serverTs,
          __createTime: createTime,
        } as NewsItem & { __isPending: boolean; __serverTs?: number; __createTime: number };
      });

      // Sort: pending writes first, then by server timestamp desc, then by createTime desc
      itemsWithMeta.sort((a, b) => {
        if (a.__isPending !== b.__isPending) return a.__isPending ? -1 : 1;
        const aTs = a.__serverTs ?? a.__createTime ?? 0;
        const bTs = b.__serverTs ?? b.__createTime ?? 0;
        return bTs - aTs;
      });

      const items = itemsWithMeta.map(({ __isPending, __serverTs, __createTime, ...rest }) => rest as NewsItem);

      console.log('✅ Total news items fetched:', items.length);
      if (items.length > 0) {
        console.log('🔍 Sample item has imageBase64:', !!items[0].imageBase64);
      }
      setNews([...FEATURED_HEADLINES, ...items]);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#667eea" />
        <Text style={styles.loadingText}>Loading latest news...</Text>
      </View>
    );
  }

  const topStory = news[0];
  const regularNews = news.slice(1);

  const navigateToNews = (item: NewsItem) => {
    const serialized = serializeNewsItem(item);
    const queryString = new URLSearchParams(
      serialized as Record<string, string>
    ).toString();
    router.push(`/news-detail?${queryString}`);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.listContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.headerGradient}>
        <Text style={styles.appTitle}>📰 News Hub</Text>
        <Text style={styles.appSubtitle}>Your source for verified news</Text>
      </View>


      {/* Regular News */}
      {regularNews.length > 0 && (
        <View style={styles.regularSection}>
          <Text style={styles.sectionTitle}>📋 Latest Updates</Text>
          <Text style={styles.sectionSub}>
            Quick updates and breaking short reads
          </Text>
          {regularNews.map((item, index) => (
            <Pressable
              key={item.id}
              onPress={() => navigateToNews(item)}
              style={({ pressed }) => [
                styles.newsCard,
                pressed && styles.newsCardPressed,
              ]}
            >
              <View style={styles.imageContainer}>
                <Image
                  source={getImageSource(item.imageBase64, item.imageUrl)}
                  style={styles.newsCardImage}
                  resizeMode="cover"
                  onError={(error) => {
                    console.error('❌ Failed to load news item image:', item.title?.substring(0, 30), {
                      hasImageBase64: !!item.imageBase64,
                      base64Length: item.imageBase64?.length || 0,
                      hasImageUrl: !!item.imageUrl,
                      error,
                    });
                  }}
                  onLoad={() => {
                    console.log('✅ Loaded news item image:', item.title?.substring(0, 30));
                  }}
                />
                <View style={styles.debugLabel}>
                  <Text style={styles.debugText}>
                    {item.imageBase64 ? '📷 BASE64' : item.imageUrl ? '🔗 URL' : '❌ NONE'}
                  </Text>
                </View>
              </View>
              <View style={styles.newsCardRight}>
                <Text style={styles.newsTitle}>{item.title}</Text>
                {item.createdAt && (
                  <Text style={styles.publishedDateSmall}>
                    {relativeTimeLabel(item.createdAt)}
                  </Text>
                )}

              </View>
            </Pressable>
          ))}
        </View>
      )}

      {news.length === 0 && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>📭</Text>
          <Text style={styles.emptyStateTitle}>No News Available</Text>
          <Text style={styles.emptyStateSubtitle}>
            Check back later for updates
          </Text>
        </View>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// Styles (keep your existing styles)
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingBottom: 20,
  },

  // Header
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 20,
    backgroundColor: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },

  // Section Header
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },

  // Top News Section
  topNewsSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },

  // Featured News Section
  featuredNewsSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#f8f9fa',
  },
  // Explicit visual-only styles used by the layout for improved spacing/hierarchy
  headerGradient: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 20,
    alignItems: 'flex-start',
  },
  appTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#000000',
    marginBottom: 6,
    lineHeight: 34,
  },
  appSubtitle: {
    fontSize: 14,
    color: '#444444',
    lineHeight: 20,
  },
  featuredNewsCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  featuredNumberBadge: {
    width: 36,
    height: 36,
    borderRadius: 50,
    backgroundColor: '#f59e0b',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  featuredNumber: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  featuredContent: {
    flex: 1,
  },
  featuredTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 4,
    lineHeight: 18,
  },
  featuredSummary: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
    lineHeight: 16,
  },
  featuredSource: {
    fontSize: 11,
    color: '#999',
  },
  // Featured grid + cards (visual-only adjustments)
  featuredGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  featuredCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 0,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
    overflow: 'hidden',
  },
  featuredCardImage: {
    width: '100%',
    height: 180,
    backgroundColor: '#f0f0f0',
  },
  featuredCardHeader: {
    height: 72,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  featuredHeaderTitle: {
    color: '#1a1a1a',
    fontWeight: '700',
    fontSize: 14,
    lineHeight: 18,
    padding: 12,
  },
  featuredCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 6,
    lineHeight: 18,
  },
  featuredCardSummary: {
    fontSize: 12,
    color: '#666',
    lineHeight: 16,
  },
  featuredCardBody: {
    padding: 12,
    paddingTop:6,
  },
  featuredScroll: {
    paddingLeft: 16,
    paddingVertical: 8,
  },
  topNewsCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  topNewsNumberBadge: {
    width: 40,
    height: 40,
    borderRadius: 50,
    /*backgroundColor: '#667eea',*/
    backgroundColor: '#3226d9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  topNewsNumber: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 18,
  },
  topNewsContent: {
    flex: 1,
  },
  topNewsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 6,
    lineHeight: 22,
  },
  topNewsSummary: {
    fontSize: 13,
    color: '#555',
    marginBottom: 6,
    lineHeight: 18,
  },
  topNewsSource: {
    fontSize: 12,
    color: '#888',
  },

  // News Card (All News)
  newsCard: {
    flexDirection: 'column',
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    marginHorizontal: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  newsCardImage: {
    width: '100%',
    height: 200,
    backgroundColor: '#f0f0f0',
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
  },
  debugLabel: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    zIndex: 10,
  },
  debugText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  newsCardLeft: {
    width: 64,
    justifyContent: 'center',
    alignItems: 'center',
  },
  newsCardRight: {
    flex: 1,
    padding: 12,
  },
  newsNumberBadge: {
    width: 44,
    height: 44,
    borderRadius: 44,
    /*backgroundColor: '#764ba2',*/
    backgroundColor: '#3226d9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  newsNumber: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  newsContent: {
    flex: 1,
  },
  newsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 6,
    lineHeight: 22,
  },
  newsSummary: {
    fontSize: 13,
    color: '#555',
    marginBottom: 6,
    lineHeight: 20,
  },
  newsLink: {
    fontSize: 11,
    color: '#888',
    fontStyle: 'italic',
  },

  helperText: {
    marginTop: 24,
    color: '#888',
    textAlign: 'center',
    fontSize: 16,
  },
  newsCardPressed: {
    transform: [{ translateY: 0 }],
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
    borderLeftColor: '#cfcfcf',
  },
  // Missing styles for Home page
  loadingText: {
    marginTop: 12,
    color: '#666',
    fontSize: 14,
  },
  topStoryContainer: {
    marginHorizontal: 16,
    marginTop: 16,
  },
  topStoryCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  topStoryTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1a1a1a',
    marginBottom: 10,
    lineHeight: 26,
  },
  topStoryImage: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: '#f0f0f0',
  },
  topImageContainer: {
    position: 'relative',
    width: '100%',
    marginBottom: 16,
  },
  topStorySummary: {
    fontSize: 15,
    color: '#555',
    lineHeight: 22,
    marginBottom: 12,
  },
  sourceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sourceIcon: {
    marginRight: 6,
  },
  sourceText: {
    fontSize: 12,
    color: '#888',
  },
  featuredSection: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  regularSection: {
    marginTop: 24,
  },
  newsSource: {
    fontSize: 12,
    color: '#888',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 48,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
    marginTop: 16,
  },
  emptyStateSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  // New visual-only helpers/styles
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  metaText: {
    fontSize: 12,
    color: '#777',
  },
  sectionDivider: {
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.04)',
    marginVertical: 18,
    marginHorizontal: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  swipeHint: {
    fontSize: 12,
    color: '#888',
  },
  sectionSub: {
    fontSize: 13,
    color: '#666',
    marginTop: 4,
    marginBottom: 8,
  },
  publishedDate: {
  fontSize: 12,
  color: 'rgba(0,0,0,0.55)',
  marginTop: 6,
  fontWeight: '500',
},

publishedDateSmall: {
  fontSize: 11,
  color: 'rgba(0,0,0,0.45)',
  marginTop: 4,
},

});
