import { db } from '@/lib/firebase';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

interface NewsArticle {
  title: string;
  summary: string;
  imageUrl?: string;
  imageBase64?: string;
  url?: string;
}

function relativeTimeLabelFromDate(date?: Date | null) {
  if (!date) return null;
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} mins ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hrs ago`;
  const days = Math.floor(hrs / 24);
  return `${days} days ago`;
}

export default function NewsDetailScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const [article, setArticle] = useState<NewsArticle>({
    title: '',
    summary: '',
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchArticle = async () => {
      try {
        const articleId = Array.isArray(params.id) ? params.id[0] : params.id;

        // If we have an ID, fetch from Firestore to get complete data including imageBase64
        if (articleId) {
          console.log('Fetching article from Firestore:', articleId);
          const docSnap = await getDoc(doc(db, 'news', articleId as string));
          
          if (docSnap.exists()) {
            const data = docSnap.data();
            console.log('Article fetched - has imageBase64:', !!data.imageBase64);
            setArticle({
              title: data.title || '',
              summary: data.summary || '',
              imageUrl: data.imageUrl || '',
              imageBase64: data.imageBase64 || '',
              url: data.url || '',
            });
            setLoading(false);
            return;
          }
        }

        // Fallback: use params if Firestore fetch failed or no ID provided
        console.log('Using fallback params');
        const getParamString = (p: string | string[] | undefined) => {
          if (!p) return '';
          return Array.isArray(p) ? p[0] : p;
        };

        setArticle({
          title: getParamString(params.title),
          summary: getParamString(params.summary),
          imageUrl: getParamString(params.imageUrl),
          url: getParamString(params.url),
        });
      } catch (error) {
        console.error('Error fetching article:', error);
        const getParamString = (p: string | string[] | undefined) => {
          if (!p) return '';
          return Array.isArray(p) ? p[0] : p;
        };
        setArticle({
          title: getParamString(params.title),
          summary: getParamString(params.summary),
          imageUrl: getParamString(params.imageUrl),
          url: getParamString(params.url),
        });
      } finally {
        setLoading(false);
      }
    };

    fetchArticle();
  }, [params.id]);

  const title = article.title;
  const summary = article.summary;
  const imageUrl = article.imageUrl;
  const imageBase64 = article.imageBase64;
  const url = article.url;

  // Use imageBase64 if available, otherwise fall back to imageUrl
  const displayImage = imageBase64 || imageUrl;

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" /*color="#667eea"*/ color="#3226d9" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()} style={styles.closeButton}>
          <Text style={styles.closeText}>Close</Text>
        </Pressable>
      </View>

      {displayImage ? (
        <Image 
          source={{ uri: displayImage }} 
          style={styles.image}
          resizeMode="contain"
        />
      ) : null}

      <Text style={styles.title}>{title}</Text>

      <View style={styles.metaRow}>
        {url ? <Text style={styles.metaText}>{url}</Text> : null}
      </View>

      <Text style={styles.summary}>{summary}</Text>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  content: { padding: 16 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerRow: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 16 },
  closeButton: { padding: 8 },
  closeText: { /*color: '#667eea',*/ color: '#3226d9', fontWeight: '700' },
  image: { width: '100%', height: 250, borderRadius: 12, marginBottom: 16, backgroundColor: '#e0e0e0' },
  title: { fontSize: 22, fontWeight: '800', color: '#1a1a1a', marginBottom: 12, lineHeight: 28 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  metaText: { fontSize: 12, color: '#777' },
  summary: { fontSize: 16, color: '#333', lineHeight: 24 },
});
