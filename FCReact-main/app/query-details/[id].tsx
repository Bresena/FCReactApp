import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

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

export default function QueryDetailsScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const colorScheme = useColorScheme();
  const [query, setQuery] = useState<QueryItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchQuery = async () => {
      if (!id || typeof id !== 'string') return;

      try {
        setLoading(true);
        const docRef = doc(db, 'queries', id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          setQuery({
            id: docSnap.id,
            ...(docSnap.data() as Omit<QueryItem, 'id'>),
          });
        }
      } catch (error) {
        console.error('Error fetching query:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchQuery();
  }, [id]);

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

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors[colorScheme ?? 'light'].tint} />
        </View>
      </SafeAreaView>
    );
  }

  if (!query) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <Text style={styles.errorText}>Query not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <FontAwesome name="arrow-left" size={24} color={Colors[colorScheme ?? 'light'].tint} />
        </Pressable>
        <Text style={styles.headerTitle}>Query Details</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {(query.imageUrl || query.imageBase64) && (
          <Image 
            source={{ uri: query.imageBase64 || query.imageUrl }} 
            style={styles.image}
            resizeMode="contain"
          />
        )}

        <View style={styles.statusBadge}>
          <FontAwesome 
            name={getStatusIcon(query.status).icon} 
            size={16}
            color="#fff"
            style={{ marginRight: 8 }}
          />
          <Text style={styles.statusText}>
            {getStatusLabel(query.status)}
          </Text>
        </View>

        {query.title && (
          <Text style={styles.title}>{query.title}</Text>
        )}

        <Text style={styles.sectionLabel}>Description</Text>
        <Text style={styles.description}>
          {query.description || query.text}
        </Text>

        {query.sourceUrl && (
          <>
            <Text style={styles.sectionLabel}>Source URL</Text>
            <Pressable 
              style={styles.urlButton}
              onPress={() => {
                Linking.openURL(query.sourceUrl || '');
              }}
            >
              <FontAwesome name="external-link" size={16} color="#fff" />
              <Text style={styles.urlButtonText}>Open in Browser</Text>
            </Pressable>
            <Text style={styles.urlText} selectable>{query.sourceUrl}</Text>
          </>
        )}

        <View style={styles.footer}>
          <FontAwesome name="calendar" size={14} color="#999" />
          <Text style={styles.dateText}>
            {query.createdAt?.toDate?.()?.toLocaleDateString() || 'Recently'}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: '#fff',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1a1a1a',
  },
  content: {
    padding: 16,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#999',
    fontWeight: '600',
  },
  image: {
    width: '100%',
    height: undefined,
    aspectRatio: 1,
    borderRadius: 12,
    marginBottom: 20,
    backgroundColor: '#f0f0f0',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#27ae60',
    borderRadius: 20,
    marginBottom: 20,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1a1a1a',
    marginBottom: 20,
    lineHeight: 32,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#999',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  description: {
    fontSize: 15,
    fontWeight: '500',
    color: '#555',
    lineHeight: 22,
    marginBottom: 20,
  },
  urlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    /*backgroundColor: '#1f6feb',*/
    backgroundColor: '#3226d9',
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  urlButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
    marginLeft: 8,
  },
  urlText: {
    fontSize: 12,
    /*color: '#1f6feb',*/
    color: '#3226d9',
    marginBottom: 20,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    marginTop: 20,
  },
  dateText: {
    fontSize: 12,
    color: '#999',
    marginLeft: 8,
    fontWeight: '500',
  },
});
