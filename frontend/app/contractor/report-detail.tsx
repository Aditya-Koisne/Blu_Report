import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function ContractorReportDetail() {
  const { token } = useAuth();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReport();
  }, []);

  const loadReport = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/reports/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setReport(response.data);
    } catch (error) {
      console.error('Error loading report:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (!report) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text>Report not found</Text>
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
        <Text style={styles.title}>Report Details</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        {/* Status Badge */}
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(report.status) }]}>
          <Ionicons name={getStatusIcon(report.status) as any} size={20} color="#FFFFFF" />
          <Text style={styles.statusText}>{report.status.toUpperCase()}</Text>
        </View>

        {/* Job Title */}
        <View style={styles.field}>
          <Text style={styles.label}>Job Title</Text>
          <Text style={styles.value}>{report.report_json?.job_title || 'N/A'}</Text>
        </View>

        {/* Summary */}
        <View style={styles.field}>
          <Text style={styles.label}>Summary</Text>
          <Text style={styles.value}>{report.report_json?.summary || 'N/A'}</Text>
        </View>

        {/* Materials */}
        <View style={styles.field}>
          <Text style={styles.label}>Materials Used</Text>
          <Text style={styles.value}>{report.report_json?.materials || 'N/A'}</Text>
        </View>

        {/* Location */}
        <View style={styles.field}>
          <Text style={styles.label}>Location</Text>
          <Text style={styles.value}>{report.report_json?.location || 'N/A'}</Text>
        </View>

        {/* Issues */}
        {report.report_json?.issues && (
          <View style={styles.field}>
            <Text style={styles.label}>Issues Reported</Text>
            <Text style={styles.value}>{report.report_json.issues}</Text>
          </View>
        )}

        {/* Next Steps */}
        {report.report_json?.next_steps && (
          <View style={styles.field}>
            <Text style={styles.label}>Next Steps</Text>
            <Text style={styles.value}>{report.report_json.next_steps}</Text>
          </View>
        )}

        {/* GPS Coordinates */}
        {report.gps_coords && (
          <View style={styles.field}>
            <Text style={styles.label}>GPS Coordinates</Text>
            <View style={styles.gpsInfo}>
              <Ionicons name="location" size={20} color="#34C759" />
              <Text style={styles.gpsText}>
                {report.gps_coords.latitude.toFixed(6)}, {report.gps_coords.longitude.toFixed(6)}
              </Text>
            </View>
          </View>
        )}

        {/* Photos */}
        {report.photos && report.photos.length > 0 && (
          <View style={styles.field}>
            <Text style={styles.label}>Photos</Text>
            <View style={styles.photosGrid}>
              {report.photos.map((photo: string, index: number) => (
                <Image
                  key={index}
                  source={{ uri: `data:image/jpeg;base64,${photo}` }}
                  style={styles.photo}
                />
              ))}
            </View>
          </View>
        )}

        {/* Timestamp */}
        <View style={styles.field}>
          <Text style={styles.label}>Date & Time</Text>
          <Text style={styles.value}>
            {new Date(report.timestamp).toLocaleString('en-IN', {
              dateStyle: 'full',
              timeStyle: 'short',
            })}
          </Text>
        </View>

        {/* Transcript */}
        {report.transcript_raw && (
          <View style={styles.field}>
            <Text style={styles.label}>Original Transcript</Text>
            <View style={styles.transcriptBox}>
              <Text style={styles.transcriptText}>{report.transcript_raw}</Text>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function getStatusColor(status: string) {
  switch (status) {
    case 'complete':
      return '#34C759';
    case 'processing':
      return '#FF9500';
    case 'failed':
      return '#FF3B30';
    default:
      return '#8E8E93';
  }
}

function getStatusIcon(status: string) {
  switch (status) {
    case 'complete':
      return 'checkmark-circle';
    case 'processing':
      return 'hourglass';
    case 'failed':
      return 'close-circle';
    default:
      return 'document';
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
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
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginBottom: 24,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  field: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8E8E93',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  value: {
    fontSize: 16,
    color: '#1A1A1A',
    lineHeight: 24,
  },
  gpsInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gpsText: {
    fontSize: 14,
    color: '#666',
  },
  photosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  photo: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },
  transcriptBox: {
    backgroundColor: '#F0F0F0',
    borderRadius: 12,
    padding: 16,
  },
  transcriptText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});