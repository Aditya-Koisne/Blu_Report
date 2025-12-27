import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function ProcessingScreen() {
  const { token } = useAuth();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [status, setStatus] = useState('Uploading...');
  const [error, setError] = useState(false);

  useEffect(() => {
    processReport();
  }, []);

  const processReport = async () => {
    try {
      setStatus('Transcribing audio...');
      
      const response = await axios.post(
        `${API_URL}/api/reports/${id}/process`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setStatus('Generating report...');
      
      // Wait a bit for animation
      setTimeout(() => {
        router.replace(`/worker/report-detail?id=${id}`);
      }, 1000);
    } catch (error: any) {
      console.error('Error processing report:', error);
      setError(true);
      setStatus('Processing failed');
      
      setTimeout(() => {
        router.back();
      }, 2000);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {error ? (
          <Ionicons name="close-circle" size={80} color="#FF3B30" />
        ) : (
          <ActivityIndicator size="large" color="#007AFF" />
        )}
        <Text style={[styles.statusText, error && styles.errorText]}>{status}</Text>
        {!error && (
          <Text style={styles.subtext}>This may take a minute...</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  statusText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1A1A1A',
    marginTop: 24,
    textAlign: 'center',
  },
  errorText: {
    color: '#FF3B30',
  },
  subtext: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 8,
    textAlign: 'center',
  },
});