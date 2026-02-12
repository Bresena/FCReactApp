import FontAwesome from '@expo/vector-icons/FontAwesome';
import * as ImagePicker from 'expo-image-picker';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { DEFAULT_WALLPAPER } from '@/constants/DefaultWallpaper';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';

export default function UploadNewsScreen() {
  const { user, role } = useAuth();
  const colorScheme = useColorScheme();
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [url, setUrl] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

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

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Missing Title', 'Please enter a news title.');
      return;
    }

    if (!summary.trim()) {
      Alert.alert('Missing Summary', 'Please enter a news summary.');
      return;
    }

    try {
      setSubmitting(true);

      // Default to wallpaper if the admin did not attach an image
      let imageBase64: string = DEFAULT_WALLPAPER;
      let usedDefaultImage = true;

      console.log('Publishing news', { title, summary, url, imageUri });

      if (imageUri) {
        // Convert selected image to Base64
        try {
          console.log('Converting image to base64...');
          setUploadingImage(true);
          
          // Handle web and native platforms differently
          if (Platform.OS === 'web') {
            // For web, use fetch directly
            const response = await fetch(imageUri);
            if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`);
            }
            const blob = await response.blob();
            imageBase64 = await new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result as string);
              reader.onerror = (e) => reject(new Error('FileReader failed'));
              reader.readAsDataURL(blob);
            });
          } else {
            // For native platforms, read directly from file system
            const response = await fetch(imageUri);
            if (!response.ok) {
              throw new Error(`Failed to fetch image: ${response.status}`);
            }
            const blob = await response.blob();
            imageBase64 = await new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result as string);
              reader.onerror = (e) => reject(new Error('FileReader failed'));
              reader.readAsDataURL(blob);
            });
          }
          
          if (!imageBase64 || imageBase64.length === 0) {
            throw new Error('Image conversion produced empty result');
          }
          
          console.log('Image converted, size:', imageBase64.length, 'bytes');
          usedDefaultImage = false;
        } catch (imageError: any) {
          console.error('Image conversion failed:', imageError?.message || imageError);
          Alert.alert('Image Error', imageError?.message || 'Failed to process image. Please try another image.');
          return;
        } finally {
          setUploadingImage(false);
        }
      }

      try {
        const docRef = await addDoc(collection(db, 'news'), {
          title: title.trim(),
          summary: summary.trim(),
          url: url.trim() || null,
          imageBase64,
          createdAt: serverTimestamp(),
          createdByAdmin: true,
          adminId: user.uid,
          usedDefaultWallpaper: usedDefaultImage,
        });
        console.log('News document created with id:', docRef.id);
      } catch (dbError: any) {
        console.error('Failed to create news document', dbError);
        Alert.alert('Publish Error', dbError?.message || 'Could not publish news.');
        return;
      }

      setTitle('');
      setSummary('');
      setUrl('');
      setImageUri(null);
      Alert.alert('Success', 'News has been published and is now visible on the Home page.');
    } catch (error: any) {
      console.error('Unexpected error publishing news', error);
      Alert.alert('Error', error?.message || 'Could not publish news. Please try again.');
    } finally {
      setSubmitting(false);
      setUploadingImage(false);
    }
  };

  const pickImage = async () => {
    try {
      // Request permissions
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Required', 'Please allow access to your photo library.');
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setImageUri(result.assets[0].uri);
        console.log('Image selected:', result.assets[0].uri);
      }
    } catch (error: any) {
      console.error('Image picker error:', error);
      Alert.alert('Error', error?.message || 'Failed to pick image.');
    }
  };

  const removeImage = () => {
    setImageUri(null);
  };
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header Section */}
        <View style={styles.headerSection}>
          <View style={styles.iconContainer}>
            <FontAwesome
              name="newspaper-o"
              size={32}
              color={Colors[colorScheme ?? 'light'].tint}
            />
          </View>
          <Text style={styles.mainTitle}>Upload News</Text>
          <Text style={styles.headerSubtitle}>
            Publish news directly to the Home page
          </Text>
        </View>

        {/* Form Section */}
        <View style={styles.formSection}>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>News Title *</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter the news headline..."
              placeholderTextColor="#999"
              value={title}
              onChangeText={setTitle}
              maxLength={200}
            />
            <Text style={styles.characterCount}>{title.length}/200</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Summary *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Write a brief summary of the news..."
              placeholderTextColor="#999"
              value={summary}
              onChangeText={setSummary}
              multiline
              maxLength={1000}
              textAlignVertical="top"
            />
            <Text style={styles.characterCount}>{summary.length}/1000</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Source URL (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="https://example.com/news-article"
              placeholderTextColor="#999"
              value={url}
              onChangeText={setUrl}
              keyboardType="url"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>News Image (optional)</Text>
            {imageUri ? (
              <View style={styles.imagePreviewContainer}>
                <Image
                  source={{ uri: imageUri }}
                  style={styles.imagePreview}
                  resizeMode="contain"
                />
                <Pressable
                  style={styles.removeImageButton}
                  onPress={removeImage}
                >
                  <FontAwesome name="times" size={16} color="#fff" />
                </Pressable>
              </View>
            ) : (
              <Pressable
                style={styles.imagePickerButton}
                onPress={pickImage}
              >
                <FontAwesome name="image" size={24} color={Colors[colorScheme ?? 'light'].tint} />
                <Text style={styles.imagePickerText}>Tap to select image</Text>
                <Text style={styles.imagePickerSubtext}>Any aspect ratio</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Info Box */}
        <View style={styles.infoBox}>
          <FontAwesome
            name="info-circle"
            size={20}
            color={Colors[colorScheme ?? 'light'].tint}
          />
          <Text style={styles.infoText}>
            News will be published immediately and displayed on the Home page for all users.
          </Text>
        </View>

        {/* Submit Button */}
        <Pressable
          style={[
            styles.button,
            (submitting || !title.trim() || !summary.trim()) && styles.buttonDisabled,
          ]}
          onPress={handleSubmit}
          disabled={submitting || !title.trim() || !summary.trim()}
        >
          <FontAwesome name="upload" size={18} color="#fff" style={styles.buttonIcon} />
          <Text style={styles.buttonText}>
            {submitting ? (uploadingImage ? 'Uploading Image...' : 'Publishing...') : 'Publish News'}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#f8f9fa',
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
  headerSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  iconContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#e7f1ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  mainTitle: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 8,
    color: '#1a1a1a',
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  formSection: {
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    color: '#333',
  },
  textArea: {
    minHeight: 120,
  },
  characterCount: {
    fontSize: 12,
    color: '#999',
    textAlign: 'right',
    marginTop: 4,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#e7f1ff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  button: {
    /*backgroundColor: '#1f6feb',*/
    backgroundColor: '#3226d9',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    /*shadowColor: '#1f6feb',*/
    shadowColor: '#3226d9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonIcon: {
    marginRight: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  imagePickerButton: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePickerText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginTop: 12,
  },
  imagePickerSubtext: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  imagePreviewContainer: {
    position: 'relative',
  },
  imagePreview: {
    width: '100%',
    minHeight: 250,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#dc2626',
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
