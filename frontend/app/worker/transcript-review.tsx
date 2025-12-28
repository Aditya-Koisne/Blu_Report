import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function TranscriptReviewScreen() {
  const { token } = useAuth();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [transcript, setTranscript] = useState('');
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    loadReport();
    // Poll for transcript readiness
    const interval = setInterval(checkTranscriptStatus, 3000);
    return () => clearInterval(interval);
  }, []);

  const loadReport = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/reports/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setReport(response.data);
      setTranscript(response.data.transcriptClean || '');
      setLoading(false);
    } catch (error) {
      console.error('Error loading report:', error);
      Alert.alert('Error', 'Failed to load report');
      setLoading(false);
    }
  };

  const checkTranscriptStatus = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/reports/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (response.data.status === 'transcript_ready' && response.data.transcriptClean) {
        setReport(response.data);
        setTranscript(response.data.transcriptClean);
        setLoading(false);
      }
    } catch (error) {
      console.error('Error checking status:', error);
    }
  };

  const handleAccept = async () => {
    setAccepting(true);
    try {
      await axios.post(
        `${API_URL}/api/reports/${id}/accept-transcript`,
        { transcriptClean: transcript },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Navigate to processing screen
      router.replace(`/worker/processing?id=${id}`);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.error || 'Failed to accept transcript');
      setAccepting(false);
    }
  };

  const handleReRecord = () => {
    Alert.alert(
      'Re-record',
      'Are you sure you want to discard this recording and record again?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Re-record',
          style: 'destructive',
          onPress: () => router.replace('/worker/record'),
        },
      ]
    );
  };

  if (loading || !report) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Transcribing audio...</Text>
        <Text style={styles.loadingSubtext}>This may take a minute...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.title}>Review Transcript</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        {/* Blu-Report: User Instructions */}
        <View style={styles.instructionBox}>
          <Ionicons name="information-circle" size={24} color="#007AFF" />
          <Text style={styles.instructionText}>
            Please review your spoken work details below. You can edit the text before accepting.
          </Text>
        </View>

        {/* Transcript Input */}
        <View style={styles.transcriptSection}>
          <Text style={styles.sectionLabel}>Your Transcript:</Text>
          <TextInput
            style={styles.transcriptInput}
            value={transcript}
            onChangeText={setTranscript}
            multiline
            numberOfLines={15}
            placeholder="Transcript will appear here..."
            placeholderTextColor="#999"
            textAlignVertical="top"
          />
          <Text style={styles.charCount}>{transcript.length} characters</Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsSection}>
          <TouchableOpacity
            style={[styles.acceptButton, accepting && styles.buttonDisabled]}
            onPress={handleAccept}
            disabled={accepting || !transcript.trim()}
          >
            {accepting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={24} color="#FFFFFF" />
                <Text style={styles.acceptButtonText}>Accept & Generate Report</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.reRecordButton} onPress={handleReRecord}>
            <Ionicons name="mic" size={20} color="#FF3B30" />
            <Text style={styles.reRecordButtonText}>Re-record</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginTop: 16,
  },
  loadingSubtext: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    paddingTop: 60,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 24,
  },
  instructionBox: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  instructionText: {
    flex: 1,
    fontSize: 14,
    color: '#1A1A1A',
    lineHeight: 20,
  },
  transcriptSection: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  transcriptInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    minHeight: 300,
  },
  charCount: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 8,
    textAlign: 'right',
  },
  actionsSection: {
    gap: 12,
    marginBottom: 32,
  },
  acceptButton: {
    backgroundColor: '#34C759',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  acceptButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  reRecordButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#FF3B30',
  },
  reRecordButtonText: {
    color: '#FF3B30',
    fontSize: 16,
    fontWeight: '600',
  },
});