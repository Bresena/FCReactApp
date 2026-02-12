import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { isAdminEmail, useAuth } from '@/context/AuthContext';

export default function AdminLoginScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const handleAdminLogin = async () => {
    if (!email || !password) {
      Alert.alert('Missing fields', 'Email and password are required.');
      return;
    }

    if (!isAdminEmail(email)) {
      setErrorMessage('This email is not configured as an admin.');
      Alert.alert('Not an admin', 'This email is not configured as an admin.');
      return;
    }

    try {
      setErrorMessage('');
      setStatusMessage('Signing in as admin...');
      setLoading(true);
      await login(email.trim(), password);
      setEmail('');
      setPassword('');
      setStatusMessage('Signed in.');
      router.back();
    } catch (error: any) {
      const message = error?.message ?? 'Unable to login.';
      setErrorMessage(message);
      Alert.alert('Login failed', message);
    } finally {
      setLoading(false);
      setStatusMessage('');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <FontAwesome name="shield" size={32} color={Colors[colorScheme ?? 'light'].tint} />
          </View>
          <Text style={styles.mainTitle}>Admin Login</Text>
          <Text style={styles.subtitle}>Administrative access required</Text>
        </View>

        {/* Info Banner */}
        <View style={styles.infoBanner}>
          <FontAwesome name="info-circle" size={16} color={Colors[colorScheme ?? 'light'].tint} />
          <Text style={styles.infoText}>Use an email listed in the admin allowlist</Text>
        </View>

        {/* Form Card */}
        <View style={styles.formCard}>
          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Admin Email</Text>
            <View style={styles.inputContainer}>
              <FontAwesome name="envelope-o" size={16} color="#999" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter your admin email"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                placeholderTextColor="#999"
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Password</Text>
            <View style={styles.inputContainer}>
              <FontAwesome name="lock" size={16} color="#999" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter your password"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                placeholderTextColor="#999"
              />
            </View>
          </View>

          {!!statusMessage && <Text style={styles.statusText}>✓ {statusMessage}</Text>}
          {!!errorMessage && <Text style={styles.errorText}>✗ {errorMessage}</Text>}

          <Pressable 
            style={[styles.button, styles.primaryButton, loading && styles.buttonDisabled]} 
            onPress={handleAdminLogin} 
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size={18} color="#fff" />
            ) : (
              <>
                <FontAwesome name="shield" size={16} color="#fff" />
                <Text style={styles.buttonText}>Login as Admin</Text>
              </>
            )}
          </Pressable>

          <Pressable 
            style={styles.backButton}
            onPress={() => router.back()}
            disabled={loading}
          >
            <FontAwesome name="arrow-left" size={14} color={Colors[colorScheme ?? 'light'].tint} />
            <Text style={styles.backButtonText}>Back</Text>
          </Pressable>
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
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#e7f1ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  mainTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e7f1ff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 24,
    gap: 10,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    /*color: '#1f6feb',*/
    color: '#3226d9',
    fontWeight: '600',
    lineHeight: 18,
  },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  formGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderRadius: 10,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 15,
    color: '#1a1a1a',
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  primaryButton: {
    backgroundColor: '#3226d9',
    shadowColor: '#3226d9',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  backButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  backButtonText: {
    /*color: '#1f6feb',*/
    color: '#3226d9',
    fontWeight: '600',
    fontSize: 14,
  },
  statusText: {
    marginBottom: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#d4edda',
    color: '#155724',
    fontWeight: '600',
    borderRadius: 8,
    fontSize: 13,
  },
  errorText: {
    marginBottom: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#f8d7da',
    color: '#721c24',
    fontWeight: '600',
    borderRadius: 8,
    fontSize: 13,
  },
});
