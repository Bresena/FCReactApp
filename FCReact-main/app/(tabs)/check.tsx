import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';
import { addDoc, collection, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { DEFAULT_WALLPAPER } from '@/constants/DefaultWallpaper';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';

type QueryItem = {
  id: string;
  title: string;
  description: string;
  userId: string;
  imageBase64?: string;
  status: 'pending' | 'true' | 'false';
  createdAt?: any;
};

export default function CheckQueriesScreen() {
  const { user, role } = useAuth();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const [queries, setQueries] = useState<QueryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedQuery, setSelectedQuery] = useState<QueryItem | null>(null);
  const [showArticleModal, setShowArticleModal] = useState(false);
  const [showQueryDetailModal, setShowQueryDetailModal] = useState(false);
  const [articleTitle, setArticleTitle] = useState('');
  const [articleSummary, setArticleSummary] = useState('');
  const [submittingArticle, setSubmittingArticle] = useState(false);

  // Protect this screen - only logged-in admins can access
  if (!user || role !== 'admin') {
    return (
      <View style={styles.centered}>
        <FontAwesome name="lock" size={48} color="#dc2626" />
        <Text style={styles.errorText}>Access Denied</Text>
        <Text style={styles.errorSubtext}>Admin privileges required</Text>
      </View>
    );
  }

  useEffect(() => {
    // Fetch ALL queries from database - they persist across logout/login
    const queryRef = query(collection(db, 'queries'), orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(queryRef, (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<QueryItem, 'id'>),
      }));
      setQueries(items);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const markStatus = async (item: QueryItem, newStatus: 'true' | 'false') => {
    if (newStatus === 'false') {
      // Open article modal for False - admin needs to provide correct info
      setSelectedQuery(item);
      setArticleTitle('');
      setArticleSummary('');
      setShowArticleModal(true);
      return;
    }

    // For True - publish the query as verified news to homepage
    try {
      setUpdatingId(item.id);
      
      // Use query's image if available, otherwise use default wallpaper
      const newsImageBase64 = item.imageBase64 || DEFAULT_WALLPAPER;
      
      console.log('📰 Publishing verified query:', {
        title: item.title,
        hasQueryImage: !!item.imageBase64,
        imageDataLength: item.imageBase64?.length || 0,
        usingDefault: !item.imageBase64,
      });
      
      // Add to news collection so it appears on homepage
      const newsRef = await addDoc(collection(db, 'news'), {
        title: `✅ Verified: ${item.title}`,
        summary: item.description,
        imageBase64: newsImageBase64,
        createdAt: serverTimestamp(),
        createdByAdmin: true,
        adminId: user.uid,
        verifiedQueryId: item.id,
        isVerifiedTrue: true,
        usedDefaultWallpaper: !item.imageBase64,
      });
      
      console.log('✅ News document created:', newsRef.id);
      console.log('   - Stored imageBase64 length:', newsImageBase64.length);

      // Update query status
      await updateDoc(doc(db, 'queries', item.id), {
        status: 'true',
        resolvedAt: serverTimestamp(),
        resolvedBy: user.uid,
        publishedToHomepage: true,
      });

      Alert.alert('Published!', 'This verified claim is now visible on the homepage.');
    } catch (error) {
      Alert.alert('Error', 'Could not update the query.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSubmitFalseArticle = async () => {
    if (!selectedQuery) return;

    if (!articleTitle.trim() || !articleSummary.trim()) {
      Alert.alert('Missing Info', 'Please enter both title and summary for the fact-check article.');
      return;
    }

    try {
      setSubmittingArticle(true);

      // Use query's image if available, otherwise use default wallpaper
      const factCheckImageBase64 = selectedQuery.imageBase64 || DEFAULT_WALLPAPER;

      // Add fact-check article to news collection
      await addDoc(collection(db, 'news'), {
        title: `❌ Fact Check: ${articleTitle.trim()}`,
        summary: articleSummary.trim(),
        imageBase64: factCheckImageBase64,
        createdAt: serverTimestamp(),
        createdByAdmin: true,
        adminId: user.uid,
        relatedQueryId: selectedQuery.id,
        originalClaim: `${selectedQuery.title} - ${selectedQuery.description}`,
        isFactCheck: true,
        usedDefaultWallpaper: !selectedQuery.imageBase64,
      });

      // Update query status
      await updateDoc(doc(db, 'queries', selectedQuery.id), {
        status: 'false',
        resolvedAt: serverTimestamp(),
        resolvedBy: user.uid,
        factCheckPublished: true,
      });

      setShowArticleModal(false);
      setSelectedQuery(null);
      setArticleTitle('');
      setArticleSummary('');
      Alert.alert('Published!', 'Fact-check article is now visible on the homepage.');
    } catch (error) {
      Alert.alert('Error', 'Could not publish the article.');
    } finally {
      setSubmittingArticle(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'true':
        return '#16a34a';
      case 'false':
        return '#dc2626';
      default:
        return '#f59e0b';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'true':
        return '✓ Verified True';
      case 'false':
        return '✗ Marked False';
      default:
        return '⏳ Pending Review';
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors[colorScheme ?? 'light'].tint} />
        <Text style={styles.helperText}>Loading queries...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>📋 All User Queries</Text>
        <Text style={styles.headerSubtitle}>
          {queries.length} total queries • Review and verify submissions
        </Text>
      </View>

      <FlatList
        data={queries}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <FontAwesome name="inbox" size={48} color="#ccc" />
            <Text style={styles.emptyText}>No queries submitted yet</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            {/* Status Badge */}
            <View style={styles.cardHeader}>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
                <Text style={styles.statusBadgeText}>{item.status.toUpperCase()}</Text>
              </View>
            </View>

            {/* Image */}
            {item.imageBase64 && (
              <Image
                source={{ uri: item.imageBase64 }}
                style={styles.queryImage}
                resizeMode="cover"
              />
            )}

            {/* Title Only */}
            <Text style={styles.queryTitle}>{item.title}</Text>

            {/* Status Label */}
            <Text style={[styles.statusLabel, { color: getStatusColor(item.status) }]}>
              {getStatusLabel(item.status)}
            </Text>

            {/* View Query Button - shows full details in modal */}
            {item.status === 'pending' && (
              <Pressable
                style={styles.viewButton}
                onPress={() => {
                  setSelectedQuery(item);
                  setShowQueryDetailModal(true);
                }}
              >
                <FontAwesome name="eye" size={14} color="#667eea" />
                <Text style={styles.viewButtonText}>View Full Query</Text>
              </Pressable>
            )}

            {/* Action Buttons */}
            {item.status === 'pending' && (
              <View style={styles.buttonRow}>
                <Pressable
                  style={[styles.button, styles.trueButton]}
                  onPress={() => markStatus(item, 'true')}
                  disabled={updatingId === item.id}
                >
                  <FontAwesome name="check" size={14} color="#fff" />
                  <Text style={styles.buttonText}>
                    {updatingId === item.id ? '...' : 'True → Publish'}
                  </Text>
                </Pressable>
                <Pressable
                  style={[styles.button, styles.falseButton]}
                  onPress={() => markStatus(item, 'false')}
                  disabled={updatingId === item.id}
                >
                  <FontAwesome name="times" size={14} color="#fff" />
                  <Text style={styles.buttonText}>
                    {updatingId === item.id ? '...' : 'False → Add Article'}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        )}
      />

      {/* Article Modal for False claims */}
      <Modal
        visible={showArticleModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowArticleModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>📝 Add Fact-Check Article</Text>
              <Pressable onPress={() => setShowArticleModal(false)}>
                <FontAwesome name="times" size={24} color="#666" />
              </Pressable>
            </View>

            {selectedQuery && (
              <View style={styles.originalClaimBox}>
                <Text style={styles.originalClaimLabel}>Original Claim (False):</Text>
                <Text style={styles.originalClaimText}>
                  <Text style={{ fontWeight: '700' }}>{selectedQuery.title}</Text>
                  {'\n'}
                  {selectedQuery.description}
                </Text>
              </View>
            )}

            <Text style={styles.inputLabel}>Correct Information Title *</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter the correct headline..."
              placeholderTextColor="#999"
              value={articleTitle}
              onChangeText={setArticleTitle}
              maxLength={200}
            />

            <Text style={styles.inputLabel}>Fact-Check Summary *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Explain why this is false and what the correct information is..."
              placeholderTextColor="#999"
              value={articleSummary}
              onChangeText={setArticleSummary}
              multiline
              maxLength={1000}
              textAlignVertical="top"
            />

            <View style={styles.modalButtonRow}>
              <Pressable
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowArticleModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalButton, styles.publishButton, submittingArticle && styles.buttonDisabled]}
                onPress={handleSubmitFalseArticle}
                disabled={submittingArticle || !articleTitle.trim() || !articleSummary.trim()}
              >
                <FontAwesome name="send" size={14} color="#fff" />
                <Text style={styles.publishButtonText}>
                  {submittingArticle ? 'Publishing...' : 'Publish Article'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Query Detail Modal */}
      <Modal
        visible={showQueryDetailModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowQueryDetailModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>📝 User Query Details</Text>
              <Pressable onPress={() => setShowQueryDetailModal(false)}>
                <FontAwesome name="times" size={24} color="#666" />
              </Pressable>
            </View>

            {selectedQuery && (
              <View>
                {selectedQuery.imageBase64 && (
                  <View style={styles.queryDetailImageContainer}>
                    <Image
                      source={{ uri: selectedQuery.imageBase64 }}
                      style={styles.queryDetailImage}
                      resizeMode="contain"
                    />
                  </View>
                )}
                <View style={styles.queryDetailBox}>
                  <Text style={styles.queryDetailLabel}>Query from User:</Text>
                  <Text style={styles.queryDetailText}>
                    <Text style={{ fontWeight: '700' }}>Title:</Text> {selectedQuery.title || '(No title)'}
                    {'\n\n'}
                    <Text style={{ fontWeight: '700' }}>Description:</Text> {selectedQuery.description || '(No description)'}
                  </Text>
                  <Text style={styles.queryMetaText}>
                    Status: <Text style={{ fontWeight: '700', color: getStatusColor(selectedQuery.status) }}>
                      {getStatusLabel(selectedQuery.status)}
                    </Text>
                  </Text>
                </View>
              </View>
            )}

            <View style={styles.modalButtonRow}>
              <Pressable
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowQueryDetailModal(false)}
              >
                <Text style={styles.cancelButtonText}>Close</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    padding: 20,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 16,
    paddingBottom: 8,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  queryImage: {
    width: '100%',
    height: 200,
    backgroundColor: '#f0f0f0',
  },
  queryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 12,
    padding: 16,
    paddingBottom: 8,
  },
  queryText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 12,
    lineHeight: 24,
  },
  statusLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  viewButton: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#e7f1ff',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 12,
    marginHorizontal: 16,
  },
  viewButtonText: {
    color: '#667eea',
    fontWeight: '600',
    fontSize: 13,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  trueButton: {
    backgroundColor: '#16a34a',
  },
  falseButton: {
    backgroundColor: '#dc2626',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  errorText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#dc2626',
    marginTop: 16,
  },
  errorSubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#f8f9fa',
  },
  helperText: {
    color: '#666',
    marginTop: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    color: '#999',
    fontSize: 16,
    marginTop: 16,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 500,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  originalClaimBox: {
    backgroundColor: '#fef2f2',
    borderLeftWidth: 4,
    borderLeftColor: '#dc2626',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  originalClaimLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#dc2626',
    marginBottom: 4,
  },
  originalClaimText: {
    fontSize: 14,
    color: '#333',
  },
  queryDetailBox: {
    backgroundColor: '#e7f1ff',
    borderLeftWidth: 4,
    /*borderLeftColor: '#667eea',*/
    borderLeftColor: '#3226d9',
    padding: 14,
    borderRadius: 8,
    marginBottom: 20,
  },
  queryDetailImage: {
    width: '100%',
    height: undefined,
    aspectRatio: 1,
    marginBottom: 16,
    borderRadius: 8,
  },
  queryDetailImageContainer: {
    width: '100%',
    maxHeight: 400,
    marginBottom: 16,
    borderRadius: 8,
    overflow: 'hidden',
  },
  queryDetailLabel: {
    fontSize: 12,
    fontWeight: '600',
    /*color: '#667eea',*/
    color: '#3226d9',
    marginBottom: 8,
  },
  queryDetailText: {
    fontSize: 15,
    color: '#333',
    marginBottom: 12,
    lineHeight: 22,
    fontWeight: '500',
  },
  queryMetaText: {
    fontSize: 13,
    color: '#666',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    color: '#333',
    marginBottom: 16,
  },
  textArea: {
    minHeight: 120,
  },
  modalButtonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  modalButton: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
  },
  cancelButtonText: {
    color: '#666',
    fontWeight: '600',
  },
  publishButton: {
    /*backgroundColor: '#1f6feb',*/
    backgroundColor: '#3226d9',
  },
  publishButtonText: {
    color: '#fff',
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
