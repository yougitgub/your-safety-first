import { Linking, NativeModules, PermissionsAndroid, Platform } from 'react-native';

const { DirectSms } = NativeModules;

export const sendSms = async (phoneNumber: string, message: string): Promise<string> => {
    // Android: Try Direct SMS first
    if (Platform.OS === 'android') {
        if (!DirectSms) {
            throw new Error('DirectSms module is not linked. Make sure you added the package in MainApplication.kt and rebuilt the app.');
        }

        try {
            const granted = await PermissionsAndroid.request(
                PermissionsAndroid.PERMISSIONS.SEND_SMS,
                {
                    title: 'SMS Permission',
                    message: 'App needs SMS permission to send alerts automatically. If denied, it will open your default SMS app.',
                    buttonNeutral: 'Ask Me Later',
                    buttonNegative: 'Cancel',
                    buttonPositive: 'OK',
                },
            );

            if (granted === PermissionsAndroid.RESULTS.GRANTED) {
                return DirectSms.sendDirectSms(phoneNumber, message);
            }
        } catch (err) {
            console.warn('Permission request error:', err);
            // Proceed to fallback
        }
    }

    // Fallback: Open Default SMS App (Android Denied or iOS)
    const separator = Platform.OS === 'ios' ? '&' : '?';
    const cleanPhone = phoneNumber.replace(/[^\d+]/g, '');
    const url = `sms:${cleanPhone}${separator}body=${encodeURIComponent(message)}`;

    console.log('Attempting to open SMS app with URL:', url);

    try {
        const supported = await Linking.canOpenURL(url);
        if (supported) {
            await Linking.openURL(url);
            return "Opened SMS app";
        } else {
            // Try opening anyway as canOpenURL is unreliable on Android 11+ without queries
            await Linking.openURL(url);
            return "Opened SMS app (forced)";
        }
    } catch (err) {
        console.error('Error opening SMS app:', err);
        throw new Error(`Could not open SMS app: ${err}`);
    }
};
