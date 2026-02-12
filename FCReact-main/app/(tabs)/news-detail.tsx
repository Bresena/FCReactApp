import { db } from '@/lib/firebase';
import { useLocalSearchParams } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

interface ArticleData {
  title: string;
  summary: string;
  imageUrl?: string;
  imageBase64?: string;
  url?: string;
}

const DEFAULT_IMAGE = 'data:image/png;base64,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';


export default function NewsDetail() {
  const params = useLocalSearchParams();
  const [article, setArticle] = useState<ArticleData>({
    title: '',
    summary: '',
  });
  const [loading, setLoading] = useState(true);

  const getParamString = (p: string | string[] | undefined) => {
    if (!p) return '';
    return Array.isArray(p) ? p[0] : p;
  };

  useEffect(() => {
    const fetchArticle = async () => {
      try {
        const articleId = getParamString(params.id as any);
        console.log('NewsDetail - Received articleId:', articleId);
        
        if (!articleId) {
          console.log('No article ID, using fallback params');
          setArticle({
            title: getParamString(params.title as any),
            summary: getParamString(params.summary as any),
            imageUrl: getParamString(params.imageUrl as any),
            imageBase64: getParamString(params.imageBase64 as any),
            url: getParamString(params.url as any),
          });
          setLoading(false);
          return;
        }

        const docSnap = await getDoc(doc(db, 'news', articleId));
        console.log('Firestore fetch - Document exists:', docSnap.exists());
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          console.log('Article data keys:', Object.keys(data));
          console.log('Has imageBase64:', !!data.imageBase64);
          console.log('Has imageUrl:', !!data.imageUrl);
          
          setArticle({
            title: data.title || '',
            summary: data.summary || '',
            imageUrl: data.imageUrl || '',
            imageBase64: data.imageBase64 || '',
            url: data.url || '',
          });
        } else {
          console.log('Document not found, using fallback');
          setArticle({
            title: getParamString(params.title as any),
            summary: getParamString(params.summary as any),
            imageUrl: getParamString(params.imageUrl as any),
            imageBase64: getParamString(params.imageBase64 as any),
            url: getParamString(params.url as any),
          });
        }
      } catch (error) {
        console.error('Error fetching article:', error);
        setArticle({
          title: getParamString(params.title as any),
          summary: getParamString(params.summary as any),
          imageUrl: getParamString(params.imageUrl as any),
          imageBase64: getParamString(params.imageBase64 as any),
          url: getParamString(params.url as any),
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

  console.log('NewsDetail render - imageBase64 exists:', !!imageBase64, 'size:', imageBase64?.length || 0);
  console.log('NewsDetail render - imageUrl exists:', !!imageUrl);

  const openURL = () => {
    if (!url) return;
    const formattedUrl = url.startsWith('http') ? url : `https://${url}`;
    Linking.canOpenURL(formattedUrl).then((supported) => {
      if (supported) Linking.openURL(formattedUrl);
      else console.warn("Can't open URL:", formattedUrl);
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.inner}>
        {loading ? (
          <ActivityIndicator size="large" color="#3226d9"
          /*color="#667eea"*/ />
        ) : (
          <>
            {(imageBase64 || imageUrl || DEFAULT_IMAGE) ? (
              <View style={styles.heroSection}>
                <Image 
                  source={{
                            uri:
                              imageBase64 && imageBase64.startsWith('data:image')
                                ? imageBase64
                                : imageUrl && imageUrl.startsWith('http')
                                ? imageUrl
                                : DEFAULT_IMAGE
                          }}

                  style={styles.heroImage}
                  resizeMode="contain"
                  onLoad={() => console.log('Image loaded successfully')}
                  onError={(error) => {
                    console.error('Image load error:', error);
                    console.log('Failed to load image - imageBase64:', !!imageBase64, 'imageUrl:', !!imageUrl, 'using default image');
                  }}
                />
              </View>
            ) : (
              <Text style={styles.noImageText}>No image available (base64: {!!imageBase64}, url: {!!imageUrl})</Text>
            )}

            <View style={styles.articleCard}>
          <Text style={styles.title}>{title}</Text>

          {url ? <Text style={styles.sourceText}>{url}</Text> : null}

          <Text style={styles.summary}>{summary}</Text>

          {url ? (
            <Pressable onPress={openURL} style={({ pressed }) => [
              styles.ctaButton,
              pressed && styles.ctaPressed,
            ]}>
              <Text style={styles.ctaText}>Read full article</Text>
            </Pressable>
          ) : null}
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4f6f8',
  },
  contentContainer: {
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: 840,
  },

  /* Hero Image */
  heroSection: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#eaeaea',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 5,
  },
  heroImage: {
    width: '100%',
    minHeight: 300,
    resizeMode: 'contain',
  },
  noImageText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginBottom: 20,
  },

  /* Article Card */
  articleCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },

  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#111827',
    lineHeight: 34,
    marginBottom: 10,
  },
  sourceText: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 14,
  },
  summary: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 26,
    marginBottom: 22,
  },

  /* CTA */
  ctaButton: {
    /*backgroundColor: '#4f46e5',*/
    backgroundColor: '#3226d9',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  ctaPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  ctaText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 15,
  },
  imageSection: {
  width: '100%',
  borderRadius: 14,
  overflow: 'hidden',
  backgroundColor: '#f1f3f5',
  marginBottom: 18,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.06,
  shadowRadius: 8,
  elevation: 2,
},
articleImage: {
  width: '100%',
  height: 200,
  resizeMode: 'cover',
},

});
