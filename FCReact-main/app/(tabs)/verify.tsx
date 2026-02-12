import FontAwesome from '@expo/vector-icons/FontAwesome';
import * as ImagePicker from 'expo-image-picker';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { DEFAULT_WALLPAPER } from '@/constants/DefaultWallpaper';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';

export default function VerifyScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const handleSubmit = async () => {
    if (!user) {
      Alert.alert('Not Signed In', 'Please sign in to submit a query.');
      return;
    }

    if (!title.trim() || !description.trim()) {
      Alert.alert('Missing details', 'Please enter both title and description.');
      return;
    }

    try {
      setSubmitting(true);
      
      // Default to wallpaper if the user did not attach an image
      let imageBase64: string = DEFAULT_WALLPAPER;
      let usedDefaultImage = true;

      // Convert image to Base64 if provided
      if (imageUri) {
        try {
          setUploadingImage(true);
          console.log('🖼️ Converting image to base64...');
          
          const response = await fetch(imageUri);
          const blob = await response.blob();
          const reader = new FileReader();
          reader.readAsDataURL(blob);
          
          imageBase64 = await new Promise((resolve, reject) => {
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
          });
          
          console.log('✅ Image converted, size:', imageBase64?.length || 0, 'bytes');
          usedDefaultImage = false;
          setUploadingImage(false);
        } catch (imageError: any) {
          console.error('❌ Image conversion failed:', imageError?.message);
          setUploadingImage(false);
          Alert.alert('Image Error', 'Failed to process image. Please try another image.');
          return;
        }
      } else {
        console.log('ℹ️ No image provided, will use default wallpaper');
      }
      
      // Save query to Firestore
      try {
        const docRef = await addDoc(collection(db, 'queries'), {
          userId: user.uid,
          title: title.trim(),
          description: description.trim(),
          sourceUrl: sourceUrl.trim(),
          imageBase64,
          status: 'pending',
          createdAt: new Date(),
          serverCreatedAt: serverTimestamp(),
          usedDefaultWallpaper: usedDefaultImage,
        });
        console.log('📝 Query saved to Firestore with ID:', docRef.id);
        console.log('   - Has custom image:', !usedDefaultImage);
        console.log('   - Used default wallpaper:', usedDefaultImage);
      } catch (dbError) {
        console.error('❌ Failed to save query to Firestore:', dbError);
        Alert.alert('Error', 'Failed to save query. Please try again.');
        return;
      }
      
      setTitle('');
      setDescription('');
      setSourceUrl('');
      setImageUri(null);
      Alert.alert('Success', 'Your query has been submitted and saved. Check "My Queries" to track its status.');
    } catch (error: any) {
      console.error('Query submission error:', error);
      Alert.alert('Error', error?.message || 'Could not submit your query.');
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
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header Section */}
        <View style={styles.headerSection}>
          <View style={styles.iconContainer}>
            <FontAwesome name="edit" size={32} color={Colors[colorScheme ?? 'light'].tint} />
          </View>
          <Text style={styles.mainTitle}>Submit Query</Text>
          <Text style={styles.headerSubtitle}>
            Submit news or claims for fact-checking
          </Text>
        </View>

        {/* Input Section */}
        <View style={styles.formSection}>
          <View style={styles.inputHeader}>
            <Text style={styles.inputLabel}>Title</Text>
          </View>
          <TextInput
            style={[styles.input, styles.singleLineInput]}
            placeholder="Enter title..."
            placeholderTextColor="#999"
            value={title}
            onChangeText={setTitle}
            maxLength={150}
          />

          <View style={styles.inputHeader}>
            <Text style={styles.inputLabel}>Description</Text>
            <Text style={styles.characterCount}>{description.length}/500</Text>
          </View>
          <TextInput
            style={styles.input}
            placeholder="Enter description..."
            placeholderTextColor="#999"
            value={description}
            onChangeText={setDescription}
            multiline
            maxLength={500}
            textAlignVertical="top"
          />

          <View style={styles.inputHeader}>
            <Text style={styles.inputLabel}>Source URL (optional)</Text>
          </View>
          <TextInput
            style={[styles.input, styles.singleLineInput]}
            placeholder="https://example.com"
            placeholderTextColor="#999"
            value={sourceUrl}
            onChangeText={setSourceUrl}
            keyboardType="url"
          />

          <View style={styles.inputHeader}>
            <Text style={styles.inputLabel}>Image (optional)</Text>
          </View>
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

        {/* Login Prompt */}
        {!user && (
          <View style={styles.loginPrompt}>
            <FontAwesome name="info-circle" size={20} color={Colors[colorScheme ?? 'light'].tint} />
            <Text style={styles.loginText}>
              Sign in to submit your query and track verification status.
            </Text>
          </View>
        )}

        {/* Submit Button */}
        <Pressable 
          style={[styles.button, (submitting || !title.trim() || !description.trim()) && styles.buttonDisabled]} 
          onPress={handleSubmit} 
          disabled={submitting || !title.trim() || !description.trim()}
        >
          <FontAwesome name="send" size={18} color="#fff" style={styles.buttonIcon} />
          <Text style={styles.buttonText}>
            {submitting ? (uploadingImage ? 'Uploading Image...' : 'Submitting...') : user ? 'Submit Query' : 'Login to Submit'}
          </Text>
        </Pressable>

        {/* Footer */}
        <View style={styles.footerSection}>
          <Text style={styles.footerText}>
            Your submissions will be reviewed and you can track their status in My Queries.
          </Text>
        </View>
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
  inputHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  characterCount: {
    fontSize: 13,
    color: '#999',
    fontWeight: '600',
  },
  input: {
    minHeight: 160,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: '#fff',
    color: '#1a1a1a',
    fontFamily: 'System',
  },
  singleLineInput: {
    minHeight: 50,
  },
  imagePickerButton: {
    minHeight: 150,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 16,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  imagePreviewContainer: {
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 24,
    backgroundColor: '#f0f0f0',
    height: 200,
  },
  imagePreview: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePickerText: {
    fontSize: 16,
    color: '#666',
    marginTop: 8,
  },
  imagePickerSubtext: {
    fontSize: 13,
    color: '#999',
    marginTop: 4,
  },
  loginPrompt: {
    flexDirection: 'row',
    backgroundColor: '#e7f1ff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 24,
    alignItems: 'flex-start',
  },
  loginText: {
    flex: 1,
    fontSize: 14,
    /*color: '#1f6feb',*/
    color: '#3226d9',
    marginLeft: 12,
    lineHeight: 20,
  },
  button: {
    /*backgroundColor: '#1f6feb',*/
    backgroundColor: '#3226d9',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    /*shadowColor: '#1f6feb',*/
    shadowColor: '#3226d9',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 20,
  },
  buttonIcon: {
    marginRight: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  footerSection: {
    alignItems: 'center',
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  footerText: {
    fontSize: 13,
    color: '#999',
    textAlign: 'center',
    lineHeight: 18,
  },
});
