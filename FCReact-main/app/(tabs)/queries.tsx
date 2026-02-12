import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';
import { collection, query as firestoreQuery, getDocs, onSnapshot, orderBy, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';

type QueryItem = {
  id: string;
  title?: string;
  description?: string;
  text?: string;
  sourceUrl?: string;
  imageUrl?: string;
  imageBase64?: string;
  status: 'pending' | 'true' | 'false';
  createdAt?: any;
  userId?: string;
};

export default function MyQueriesScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const [queries, setQueries] = useState<QueryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setQueries([]);
      setLoading(false);
      return;
    }

    const fetchQueries = async () => {
      try {
        setLoading(true);
        setError(null);
        // Use a server-ordered, user-scoped query. Prefer serverCreatedAt but
        // fall back to the client `createdAt` so newly-created docs appear
        // immediately while the server timestamp is resolved.
        const q = firestoreQuery(
          collection(db, 'queries'),
          where('userId', '==', user.uid),
          orderBy('serverCreatedAt', 'desc')
        );

        const snapshot = await getDocs(q);

        const items = snapshot.docs
          .map((docSnap) => ({
            id: docSnap.id,
            ...(docSnap.data() as Omit<QueryItem, 'id'>),
          }))
          .sort((a, b) => {
            const aTime = (a.serverCreatedAt?.toMillis?.() || a.serverCreatedAt?.seconds * 1000) || (a.createdAt?.toMillis?.() || a.createdAt?.seconds * 1000) || 0;
            const bTime = (b.serverCreatedAt?.toMillis?.() || b.serverCreatedAt?.seconds * 1000) || (b.createdAt?.toMillis?.() || b.createdAt?.seconds * 1000) || 0;
            return bTime - aTime;
          });

        setQueries(items);
      } catch (err: any) {
        console.error('Error fetching queries:', err);
        setError(err?.message || 'Failed to load queries');
      } finally {
        setLoading(false);
      }
    };

    fetchQueries();

    // Also set up real-time listener for updates
    // Real-time listener using the same server-ordered, user-scoped query.
    const qListener = firestoreQuery(
      collection(db, 'queries'),
      where('userId', '==', user.uid),
      orderBy('serverCreatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      qListener,
      (snapshot) => {
        const items = snapshot.docs
          .map((docSnap) => ({
            id: docSnap.id,
            ...(docSnap.data() as Omit<QueryItem, 'id'>),
          }))
          // When serverCreatedAt is not yet populated for a just-written
          // document, fall back to the client-created `createdAt` so it
          // appears immediately in the correct order.
          .sort((a, b) => {
            const aTime = (a.serverCreatedAt?.toMillis?.() || a.serverCreatedAt?.seconds * 1000) || (a.createdAt?.toMillis?.() || a.createdAt?.seconds * 1000) || 0;
            const bTime = (b.serverCreatedAt?.toMillis?.() || b.serverCreatedAt?.seconds * 1000) || (b.createdAt?.toMillis?.() || b.createdAt?.seconds * 1000) || 0;
            return bTime - aTime;
          });
        setQueries(items);
      },
      (err) => {
        console.error('Snapshot error:', err);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  const getStatusIcon = (status: string): { icon: React.ComponentProps<typeof FontAwesome>['name']; color: string } => {
    switch (status) {
      case 'true':
        return { icon: 'check-circle', color: '#27ae60' };
      case 'false':
        return { icon: 'times-circle', color: '#e74c3c' };
      case 'pending':
      default:
        return { icon: 'clock-o', color: '#f39c12' };
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'true':
        return 'Verified ✓';
      case 'false':
        return 'False ✗';
      case 'pending':
      default:
        return 'Pending';
    }
  };

  if (!user) {
    return (
      <View style={styles.centered}>
        <View style={styles.emptyIconContainer}>
          <FontAwesome name="user" size={40} color={Colors[colorScheme ?? 'light'].tint} />
        </View>
        <Text style={styles.emptyTitle}>Not Signed In</Text>
        <Text style={styles.emptyText}>Please log in to view your queries.</Text>
        <Pressable style={styles.button} onPress={() => router.push('/(tabs)/account')}>
          <FontAwesome name="sign-in" size={16} color="#fff" style={styles.buttonIcon} />
          <Text style={styles.buttonText}>Go to Login</Text>
        </Pressable>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors[colorScheme ?? 'light'].tint} />
        <Text style={styles.helperText}>Loading your queries...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {queries.length > 0 && (
        <View style={styles.headerContainer}>
          <FontAwesome name="list-alt" size={24} color={Colors[colorScheme ?? 'light'].tint} />
          <Text style={styles.headerTitle}>My Queries</Text>
          <Text style={styles.queryCount}>{queries.length} query{queries.length !== 1 ? 'ies' : ''}</Text>
        </View>
      )}
      <FlatList
        data={queries}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <FontAwesome name="file-text-o" size={48} color="#ccc" />
            <Text style={styles.emptyTitle}>No Queries Yet</Text>
            <Text style={styles.emptyText}>Start by submitting a query for verification</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => {
            router.push(`/query-details/${item.id}`);
          }}>
            <View style={styles.card}>
            {(item.imageUrl || item.imageBase64) && (
              <View style={styles.imageContainer}>
                <Image 
                  source={{ uri: item.imageBase64 || item.imageUrl }} 
                  style={styles.cardImage}
                  resizeMode="contain"
                />
                <View style={[styles.statusBadge, { backgroundColor: getStatusIcon(item.status).color }]}>
                  <FontAwesome 
                    name={getStatusIcon(item.status).icon} 
                    size={14}
                    color="#fff"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.statusBadgeText}>{getStatusLabel(item.status)}</Text>
                </View>
              </View>
            )}
            <View style={styles.cardContent}>
              {item.title && (
                <Text style={styles.queryTitle}>{item.title}</Text>
              )}
              <Text style={styles.queryText} numberOfLines={4}>{item.description || item.text}</Text>
              {item.sourceUrl && (
                <Pressable onPress={() => Linking.openURL(item.sourceUrl || '')}>
                  <View style={styles.sourceUrlContainer}>
                    <FontAwesome name="link" size={14} /*color="#1f6feb"*/ color="#3226d9" />
                    <Text style={styles.sourceUrl} numberOfLines={1}>{item.sourceUrl}</Text>
                  </View>
                </Pressable>
              )}
              <View style={styles.cardFooter}>
                <FontAwesome name="calendar" size={12} color="#999" />
                <Text style={styles.dateText}>
                  {item.createdAt?.toDate?.()?.toLocaleDateString() || 'Recently'}
                </Text>
              </View>
            </View>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  headerContainer: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    marginTop: 8,
    color: '#1a1a1a',
  },
  queryCount: {
    fontSize: 13,
    color: '#999',
    marginTop: 4,
  },
  listContent: {
    padding: 16,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderLeftWidth: 4,
    /*borderLeftColor: '#1f6feb',*/
    borderLeftColor: '#3226d9',
  },
  cardImage: {
    width: '100%',
    height: '100%',
    backgroundColor: '#f0f0f0',
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
    height: 220,
    backgroundColor: '#f0f0f0',
  },

  cardContent: {
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },

  statusBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#27ae60',
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
  },

  queryTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1a1a1a',
    marginBottom: 10,
    lineHeight: 24,
  },
  queryText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#555',
    lineHeight: 20,
    marginBottom: 12,
  },
  sourceUrlContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#e7f1ff',
    borderRadius: 8,
    marginTop: 10,
  },
  sourceUrl: {
    fontSize: 12,
    /*color: '#1f6feb',*/
    color: '#3226d9',
    marginLeft: 6,
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  dateText: {
    fontSize: 12,
    color: '#999',
    marginLeft: 6,
    fontWeight: '500',
  },

  statusBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#f0f0f0',
    borderRadius: 20,
  },
  footerText: {
    fontSize: 12,
    color: '#999',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#e7f1ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  helperText: {
    color: '#666',
    marginTop: 12,
    fontSize: 14,
  },
  button: {
    /*backgroundColor: '#1f6feb',*/
    backgroundColor: '#3226d9',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    /*shadowColor: '#1f6feb',*/
    shadowColor: '#3226d9',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonIcon: {
    marginRight: 4,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingTop: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1a1a1a',
  },
  modalBody: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  modalImage: {
    width: '100%',
    height: 250,
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: '#f0f0f0',
  },
  modalStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#27ae60',
    borderRadius: 20,
    marginBottom: 16,
  },
  modalStatusText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#fff',
  },
  modalQueryTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1a1a1a',
    marginBottom: 16,
    lineHeight: 28,
  },
  modalSectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#999',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  modalQueryDescription: {
    fontSize: 15,
    fontWeight: '500',
    color: '#555',
    lineHeight: 22,
    marginBottom: 16,
  },
  modalUrlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    /*backgroundColor: '#1f6feb',*/
    backgroundColor: '#3226d9',
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  modalUrlButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
    marginLeft: 8,
  },
  modalUrlText: {
    fontSize: 12,
    /*color: '#1f6feb',*/
    color: '#3226d9',
    marginBottom: 16,
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    marginBottom: 16,
  },
  modalDateText: {
    fontSize: 12,
    color: '#999',
    marginLeft: 8,
    fontWeight: '500',
  },
  modalCloseButton: {
    backgroundColor: '#f0f0f0',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 16,
  },
  modalCloseButtonText: {
    color: '#1a1a1a',
    fontWeight: '700',
    fontSize: 16,
  },
});
