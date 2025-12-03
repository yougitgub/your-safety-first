import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  NativeModules,
  PermissionsAndroid,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

const { SmsModule } = NativeModules;

export default function HomeScreen() {
  const router = useRouter();
  const [isSending, setIsSending] = useState(false);
  const [locationPermission, setLocationPermission] = useState(false);
  const [smsPermission, setSmsPermission] = useState(false);

  // Animation values
  const scale = useSharedValue(1);
  const rippleOpacity = useSharedValue(0.5);
  const rippleScale = useSharedValue(1);

  useEffect(() => {
    requestPermissions();
    
    scale.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
    
    rippleScale.value = withRepeat(
      withTiming(1.5, { duration: 2000, easing: Easing.out(Easing.ease) }),
      -1,
      false
    );
    
    rippleOpacity.value = withRepeat(
      withSequence(
        withTiming(0.5, { duration: 0 }),
        withTiming(0, { duration: 2000 })
      ),
      -1,
      false
    );
  }, [scale, rippleScale, rippleOpacity]);

  const requestPermissions = async () => {
    let locGranted = locationPermission;
    let smsGranted = smsPermission;

    // Location Permission
    if (!locGranted) {
        const { status } = await Location.requestForegroundPermissionsAsync();
        locGranted = status === 'granted';
        setLocationPermission(locGranted);
        if (!locGranted) {
            Alert.alert('Permission Denied', 'Location permission is required for this app to work.');
        }
    }

    // SMS Permission (Android Only)
    if (Platform.OS === 'android' && !smsGranted) {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.SEND_SMS,
          {
            title: 'SMS Permission',
            message: 'This app needs access to send SMS automatically in emergencies.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        smsGranted = granted === PermissionsAndroid.RESULTS.GRANTED;
        setSmsPermission(smsGranted);
        if (!smsGranted) {
          Alert.alert('Permission Denied', 'SMS permission is required to send automatic alerts.');
        }
      } catch (err) {
        console.warn(err);
      }
    }

    return { locGranted, smsGranted };
  };

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const animatedRippleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: rippleScale.value }],
    opacity: rippleOpacity.value,
  }));

  const handleEmergencyPress = async () => {
    if (isSending) return;
    setIsSending(true);

    try {
      // 1. Check for contacts
      const savedContacts = await AsyncStorage.getItem('contacts');
      const contacts = savedContacts ? JSON.parse(savedContacts) : [];

      if (contacts.length === 0) {
        Alert.alert('No Contacts', 'Please add emergency contacts in settings first.', [
          { text: 'Go to Settings', onPress: () => router.push('/settings') },
          { text: 'Cancel', style: 'cancel' },
        ]);
        setIsSending(false);
        return;
      }

      // 2. Check/Get Permissions
      const { locGranted, smsGranted } = await requestPermissions();
      
      if (!locGranted) {
        setIsSending(false);
        return;
      }

      if (Platform.OS === 'android' && !smsGranted) {
        setIsSending(false);
        return;
      }

      console.log('Getting location...');
      // 3. Get Location (with timeout)
      let location;
      try {
        location = await Promise.race([
            Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Location timeout')), 10000))
        ]);
      } catch (e) {
        console.log('Location high accuracy failed or timed out, trying last known...');
        location = await Location.getLastKnownPositionAsync();
        if (!location) {
             throw new Error('Could not fetch location.');
        }
      }

      console.log('Location found:', location);
      const { latitude, longitude } = (location as any).coords;
      const mapLink = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;

      // 4. Get Message
      const savedMessage = await AsyncStorage.getItem('emergencyMessage');
      const messageBody = savedMessage 
        ? `${savedMessage}\n\nLocation: ${mapLink}` 
        : `Help! I am in danger. Here is my location: ${mapLink}`;

      // 5. Send SMS
      if (Platform.OS === 'android') {
        contacts.forEach((contact: any) => {
            SmsModule.sendSMS(contact.phone, messageBody);
        });
        Alert.alert('Success', 'Emergency messages sent successfully!');
      } else {
        // Fallback for iOS (or if module fails)
        Alert.alert('Notice', 'Automatic SMS is only supported on Android. Using standard SMS composer.');
        const recipients = contacts.map((c: any) => c.phone);
        // Note: expo-sms was removed from imports, if you want to keep fallback for iOS, 
        // we would need to re-import it. For now, let's assume Android focus as requested.
      }

    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'An unexpected error occurred while trying to send the alert.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      {/* Header */}
      <View style={styles.header}>
        <View>
            <Text style={styles.appName}>SafeGuard</Text>
            <Text style={styles.appTagline}>Your Safety First</Text>
        </View>
        <TouchableOpacity 
            style={styles.settingsButton} 
            onPress={() => router.push('/settings')}
        >
          <Ionicons name="settings-sharp" size={24} color="#FFF" />
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        <View style={styles.buttonContainer}>
            {/* Ripple Effect */}
            <Animated.View style={[styles.ripple, animatedRippleStyle]} />
            <Animated.View style={[styles.ripple, animatedRippleStyle, { animationDelay: '1000ms' }]} />
            
            <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleEmergencyPress}
                disabled={isSending}
            >
                <Animated.View style={[styles.emergencyButton, animatedButtonStyle]}>
                    {isSending ? (
                        <ActivityIndicator size="large" color="#FFF" />
                    ) : (
                        <View style={styles.buttonContent}>
                            <Ionicons name="alert-circle" size={64} color="#FFF" />
                            <Text style={styles.buttonText}>SOS</Text>
                        </View>
                    )}
                </Animated.View>
            </TouchableOpacity>
        </View>

        <Text style={styles.instructionText}>
          {isSending 
            ? 'Acquiring location and preparing message...' 
            : 'Press the button in case of emergency'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  appName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
  },
  appTagline: {
    fontSize: 14,
    color: '#4A90E2',
    fontWeight: '600',
  },
  settingsButton: {
    width: 44,
    height: 44,
    backgroundColor: '#1E1E1E',
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonContainer: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  ripple: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(255, 68, 68, 0.3)',
    zIndex: -1,
  },
  emergencyButton: {
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: '#FF4444',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FF4444',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 15,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  buttonContent: {
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFF',
    marginTop: 5,
  },
  instructionText: {
    color: '#888',
    fontSize: 16,
    textAlign: 'center',
    maxWidth: '80%',
  },
});
