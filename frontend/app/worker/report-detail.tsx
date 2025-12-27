import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function ReportDetailScreen() {
  const { token } = useAuth();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editedData, setEditedData] = useState<any>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadReport();
  }, []);

  const loadReport = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/reports/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setReport(response.data);
      setEditedData(response.data.report_json || {});
    } catch (error) {
      console.error('Error loading report:', error);
      Alert.alert('Error', 'Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put(
        `${API_URL}/api/reports/${id}`,
        editedData,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setEditing(false);
      loadReport();
      Alert.alert('Success', 'Report updated successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to update report');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (!report) {
    return (
      <View style={styles.container}>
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
        {!editing ? (
          <TouchableOpacity onPress={() => setEditing(true)} style={styles.editButton}>
            <Ionicons name="create-outline" size={24} color="#007AFF" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={handleSave} disabled={saving}>
            {saving ? (
              <ActivityIndicator color="#007AFF" />
            ) : (
              <Ionicons name="checkmark" size={28} color="#34C759" />
            )}
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={styles.content}>
        {/* Job Title */}
        <View style={styles.field}>
          <Text style={styles.label}>Job Title</Text>
          {editing ? (
            <TextInput
              style={styles.input}
              value={editedData.job_title || ''}
              onChangeText={(text) => setEditedData({ ...editedData, job_title: text })}
              placeholder="Enter job title"
            />
          ) : (
            <Text style={styles.value}>{report.report_json?.job_title || 'N/A'}</Text>
          )}
        </View>

        {/* Summary */}
        <View style={styles.field}>
          <Text style={styles.label}>Summary</Text>
          {editing ? (
            <TextInput
              style={[styles.input, styles.textArea]}
              value={editedData.summary || ''}
              onChangeText={(text) => setEditedData({ ...editedData, summary: text })}
              placeholder="Enter summary"
              multiline
              numberOfLines={4}
            />
          ) : (
            <Text style={styles.value}>{report.report_json?.summary || 'N/A'}</Text>
          )}
        </View>

        {/* Materials */}
        <View style={styles.field}>
          <Text style={styles.label}>Materials Used</Text>
          {editing ? (
            <TextInput
              style={[styles.input, styles.textArea]}
              value={editedData.materials || ''}
              onChangeText={(text) => setEditedData({ ...editedData, materials: text })}
              placeholder="Enter materials"
              multiline
              numberOfLines={3}
            />
          ) : (
            <Text style={styles.value}>{report.report_json?.materials || 'N/A'}</Text>
          )}
        </View>

        {/* Location */}
        <View style={styles.field}>
          <Text style={styles.label}>Location</Text>
          {editing ? (
            <TextInput
              style={styles.input}
              value={editedData.location || ''}
              onChangeText={(text) => setEditedData({ ...editedData, location: text })}
              placeholder="Enter location"
            />
          ) : (
            <Text style={styles.value}>{report.report_json?.location || 'N/A'}</Text>
          )}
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

        {/* Share Button */}
        {!editing && (
          <TouchableOpacity
            style={styles.shareButton}
            onPress={() => router.push(`/worker/share?id=${id}`)}
          >
            <Ionicons name="share-social" size={24} color="#FFFFFF" />
            <Text style={styles.shareButtonText}>Share Report</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  editButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    padding: 24,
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
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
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
  shareButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
    marginBottom: 32,
  },
  shareButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
});