import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';

export default function AccountScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const { user, role, login, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Missing fields', 'Email and password are required.');
      return;
    }
    try {
      setErrorMessage('');
      setStatusMessage('Signing in...');
      setLoading(true);
      await login(email.trim(), password);
      setEmail('');
      setPassword('');
      setStatusMessage('Signed in.');
    } catch (error: any) {
      const message = error?.message ?? 'Unable to login.';
      setErrorMessage(message);
      Alert.alert('Login failed', error?.message ?? 'Unable to login.');
    } finally {
      setLoading(false);
      setStatusMessage('');
    }
  };

  if (user) {
    return (
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <FontAwesome name="user-circle" size={60} color={Colors[colorScheme ?? 'light'].tint} />
          </View>
          <Text style={styles.profileTitle}>My Account</Text>
          <Text style={styles.profileSubtitle}>Welcome back!</Text>
        </View>

        {/* Account Info Card */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={styles.infoIconContainer}>
              <FontAwesome name="envelope" size={18} color={Colors[colorScheme ?? 'light'].tint} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Email</Text>
              <Text style={styles.infoValue}>{user.email}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <View style={styles.infoIconContainer}>
              <FontAwesome name="shield" size={18} color={Colors[colorScheme ?? 'light'].tint} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Account Type</Text>
              <Text style={styles.infoValue}>{role ? role.charAt(0).toUpperCase() + role.slice(1) : 'User'}</Text>
            </View>
          </View>
        </View>

        {/* Logout Button */}
        <Pressable style={[styles.button, styles.logoutButton]} onPress={logout}>
          <FontAwesome name="sign-out" size={16} color="#fff" />
          <Text style={styles.buttonText}>Logout</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.loginHeader}>
          <View style={styles.loginIconContainer}>
            <FontAwesome name="sign-in" size={32} color={Colors[colorScheme ?? 'light'].tint} />
          </View>
          <Text style={styles.loginTitle}>Sign In</Text>
          <Text style={styles.loginSubtitle}>Access your account</Text>
        </View>

        {/* Form Card */}
        <View style={styles.formCard}>
          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Email Address</Text>
            <View style={styles.inputContainer}>
              <FontAwesome name="envelope-o" size={16} color="#999" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter your email"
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
            onPress={handleLogin} 
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size={18} color="#fff" />
            ) : (
              <>
                <FontAwesome name="sign-in" size={16} color="#fff" />
                <Text style={styles.buttonText}>Sign In</Text>
              </>
            )}
          </Pressable>
        </View>

        {/* Divider */}
        <View style={styles.dividerContainer}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Secondary Actions */}
        <Pressable 
          style={[styles.button, styles.secondaryButton, loading && styles.buttonDisabled]} 
          onPress={() => router.push('/register')}
          disabled={loading}
        >
          <FontAwesome name="user-plus" size={16} color={Colors[colorScheme ?? 'light'].tint} />
          <Text style={[styles.buttonText, styles.secondaryText]}>Create Account</Text>
        </Pressable>

        <Pressable 
          style={[styles.button, styles.adminButton, loading && styles.buttonDisabled]} 
          onPress={() => router.push('/admin-login')}
          disabled={loading}
        >
          <FontAwesome name="shield" size={16} color="#fff" />
          <Text style={styles.buttonText}>Admin Login</Text>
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
  
  // Profile View Styles
  profileHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#e7f1ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  profileTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  profileSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  
  // Info Card
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  infoIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#e7f1ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: '#999',
    fontWeight: '600',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  divider: {
    height: 1,
    backgroundColor: '#f0f0f0',
  },
  
  // Login View Styles
  loginHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  loginIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#e7f1ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  loginTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  loginSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  
  // Form Styles
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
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
  
  // Divider
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e0e0e0',
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 13,
    color: '#999',
    fontWeight: '600',
  },
  
  // Buttons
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
    /*backgroundColor: '#1f6feb',*/
    backgroundColor: '#3226d9',
    /*shadowColor: '#1f6feb',*/
    shadowColor: '#3226d9',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  secondaryButton: {
    backgroundColor: '#fff',
    borderWidth: 2,
    /*borderColor: '#1f6feb',*/
    borderColor: '#3226d9',
  },
  secondaryText: {
    /*color: '#1f6feb',*/
    color: '#3226d9',
    fontWeight: '700',
  },
  adminButton: {
    backgroundColor: '#111827',
  },
  logoutButton: {
    backgroundColor: '#e74c3c',
    shadowColor: '#e74c3c',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  
  // Messages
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
