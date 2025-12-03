import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';

interface Contact {
  id: string;
  name: string;
  phone: string;
}

const MAX_CONTACTS = 3;

export default function SettingsScreen() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [message, setMessage] = useState('Help! I am in danger. Here is my location:');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const savedContacts = await AsyncStorage.getItem('contacts');
      const savedMessage = await AsyncStorage.getItem('emergencyMessage');
      if (savedContacts) setContacts(JSON.parse(savedContacts));
      if (savedMessage) setMessage(savedMessage);
    } catch {
      Alert.alert('Error', 'Failed to load settings');
    }
  };

  const saveSettings = async (updatedContacts: Contact[], updatedMessage: string) => {
    try {
      await AsyncStorage.setItem('contacts', JSON.stringify(updatedContacts));
      await AsyncStorage.setItem('emergencyMessage', updatedMessage);
    } catch (error) {
      console.error('Failed to save settings', error);
    }
  };

  const addContact = () => {
    if (contacts.length >= MAX_CONTACTS) {
      Alert.alert('Limit Reached', `You can only add up to ${MAX_CONTACTS} contacts.`);
      return;
    }
    if (!newName.trim() || !newPhone.trim()) {
      Alert.alert('Invalid Input', 'Please enter both name and phone number.');
      return;
    }

    const newContact: Contact = {
      id: Date.now().toString(),
      name: newName.trim(),
      phone: newPhone.trim(),
    };

    const updatedContacts = [...contacts, newContact];
    setContacts(updatedContacts);
    saveSettings(updatedContacts, message);
    setNewName('');
    setNewPhone('');
  };

  const removeContact = (id: string) => {
    const updatedContacts = contacts.filter((c) => c.id !== id);
    setContacts(updatedContacts);
    saveSettings(updatedContacts, message);
  };

  const handleMessageChange = (text: string) => {
    setMessage(text);
    saveSettings(contacts, text); // Auto-save message
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.headerTitle}>Safety Settings</Text>
        <Text style={styles.headerSubtitle}>Configure your emergency contacts and message.</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Emergency Message</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={message}
              onChangeText={handleMessageChange}
              multiline
              placeholder="Enter your emergency message..."
              placeholderTextColor="#666"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Emergency Contacts ({contacts.length}/{MAX_CONTACTS})
          </Text>
          
          {contacts.length < MAX_CONTACTS && (
            <View style={styles.addContactForm}>
              <TextInput
                style={styles.input}
                placeholder="Contact Name"
                placeholderTextColor="#666"
                value={newName}
                onChangeText={setNewName}
              />
              <TextInput
                style={styles.input}
                placeholder="Phone Number"
                placeholderTextColor="#666"
                value={newPhone}
                onChangeText={setNewPhone}
                keyboardType="phone-pad"
              />
              <TouchableOpacity style={styles.addButton} onPress={addContact}>
                <Text style={styles.addButtonText}>Add Contact</Text>
                <Ionicons name="add-circle" size={20} color="#FFF" />
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.contactsList}>
            {contacts.map((contact, index) => (
              <Animated.View
                key={contact.id}
                entering={FadeInDown.delay(index * 100)}
                exiting={FadeOutUp}
                style={styles.contactCard}
              >
                <View style={styles.contactInfo}>
                  <Text style={styles.contactName}>{contact.name}</Text>
                  <Text style={styles.contactPhone}>{contact.phone}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => removeContact(contact.id)}
                  style={styles.removeButton}
                >
                  <Ionicons name="trash-outline" size={20} color="#FF4444" />
                </TouchableOpacity>
              </Animated.View>
            ))}
            {contacts.length === 0 && (
              <Text style={styles.emptyText}>No contacts added yet.</Text>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212', // Dark background
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#AAA',
    marginBottom: 30,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#4A90E2',
    marginBottom: 15,
  },
  inputContainer: {
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 5,
    borderWidth: 1,
    borderColor: '#333',
  },
  input: {
    backgroundColor: '#1E1E1E',
    color: '#FFF',
    padding: 15,
    borderRadius: 12,
    fontSize: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#333',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
    marginBottom: 0,
    borderWidth: 0,
  },
  addContactForm: {
    marginBottom: 20,
  },
  addButton: {
    backgroundColor: '#4A90E2',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 12,
    marginTop: 5,
  },
  addButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
  contactsList: {
    gap: 10,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1E1E1E',
    padding: 15,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#4A90E2',
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '600',
  },
  contactPhone: {
    color: '#AAA',
    fontSize: 14,
    marginTop: 2,
  },
  removeButton: {
    padding: 10,
  },
  emptyText: {
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 20,
  },
});
