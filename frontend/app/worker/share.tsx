import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Linking,
  Share as RNShare,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function ShareScreen() {
  const { token } = useAuth();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [shareData, setShareData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadShareInfo();
  }, []);

  const loadShareInfo = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/reports/${id}/share`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setShareData(response.data);
    } catch (error) {
      console.error('Error loading share info:', error);
      Alert.alert('Error', 'Failed to load share info');
    } finally {
      setLoading(false);
    }
  };

  const handleWhatsAppShare = async () => {
    if (!shareData) return;

    try {
      const canOpen = await Linking.canOpenURL(shareData.whatsapp_url);
      if (canOpen) {
        await Linking.openURL(shareData.whatsapp_url);
      } else {
        await RNShare.share({
          message: shareData.message,
        });
      }
    } catch (error) {
      console.error('Error sharing:', error);
      Alert.alert('Error', 'Failed to share');
    }
  };

  const handleGenericShare = async () => {
    if (!shareData) return;

    try {
      await RNShare.share({
        message: shareData.message,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const handleDownloadPdf = async () => {
    try {
      if (Platform.OS === 'web') {
        const pdfUrl = `${API_URL}/api/reports/${id}/pdf`;
        const response = await fetch(pdfUrl, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        
        if (response.ok) {
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `blu-report_${id}.pdf`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
        } else {
          Alert.alert('Error', 'Failed to download PDF');
        }
      } else {
        const pdfUrl = `${API_URL}/api/reports/${id}/pdf`;
        Linking.openURL(pdfUrl);
      }
    } catch (error) {
      console.error('Error downloading PDF:', error);
      Alert.alert('Error', 'Failed to download PDF');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.title}>Share Report</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.content}>
        <Ionicons name="share-social-outline" size={80} color="#007AFF" />
        <Text style={styles.heading}>Blu-Report</Text>
        <Text style={styles.subheading}>Share your work report</Text>
        <Text style={styles.subtext}>Choose how you'd like to share this report</Text>

        {shareData && (
          <View style={styles.preview}>
            <Text style={styles.previewTitle}>Preview:</Text>
            <Text style={styles.previewText}>{shareData.message}</Text>
          </View>
        )}

        <View style={styles.buttons}>
          <TouchableOpacity style={styles.whatsappButton} onPress={handleWhatsAppShare}>
            <Ionicons name="logo-whatsapp" size={32} color="#FFFFFF" />
            <Text style={styles.buttonText}>Share via WhatsApp</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.shareButton} onPress={handleGenericShare}>
            <Ionicons name="share-outline" size={28} color="#007AFF" />
            <Text style={styles.shareButtonText}>Share via Other Apps</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.pdfButton} onPress={handleDownloadPdf}>
            <Ionicons name="document-text" size={28} color="#FF9500" />
            <Text style={styles.pdfButtonText}>Download PDF Report</Text>
          </TouchableOpacity>
        </View>
      </View>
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
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5F5F5',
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#007AFF',
    marginTop: 16,
    textAlign: 'center',
  },
  subheading: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1A1A1A',
    marginTop: 8,
    textAlign: 'center',
  },
  subtext: {
    fontSize: 16,
    color: '#8E8E93',
    marginTop: 8,
    marginBottom: 32,
    textAlign: 'center',
  },
  preview: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    width: '100%',
    marginBottom: 32,
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8E8E93',
    marginBottom: 12,
  },
  previewText: {
    fontSize: 14,
    color: '#1A1A1A',
    lineHeight: 20,
  },
  buttons: {
    width: '100%',
    gap: 16,
  },
  whatsappButton: {
    backgroundColor: '#25D366',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  shareButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  shareButtonText: {
    color: '#007AFF',
    fontSize: 18,
    fontWeight: '600',
  },
  pdfButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderWidth: 2,
    borderColor: '#FF9500',
  },
  pdfButtonText: {
    color: '#FF9500',
    fontSize: 18,
    fontWeight: '600',
  },
});
