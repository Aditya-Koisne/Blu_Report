#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Voice Report Application
Tests all implemented endpoints with realistic data
"""

import requests
import json
import base64
import time
import uuid
from datetime import datetime

# Backend URL from environment
BACKEND_URL = "http://localhost:8001/api"

class VoiceReportTester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.worker_token = None
        self.contractor_token = None
        self.worker_user_id = None
        self.contractor_user_id = None
        self.org_id = None
        self.report_id = None
        self.test_results = []
        
    def log_test(self, test_name, success, details="", response_data=None):
        """Log test results"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}")
        if details:
            print(f"   Details: {details}")
        if response_data and not success:
            print(f"   Response: {response_data}")
        print()
        
        self.test_results.append({
            "test": test_name,
            "success": success,
            "details": details,
            "response": response_data
        })
    
    def generate_dummy_audio_base64(self):
        """Generate dummy audio data as base64"""
        # Create a small dummy audio file content
        dummy_audio = b"RIFF\x24\x00\x00\x00WAVEfmt \x10\x00\x00\x00\x01\x00\x01\x00\x44\xac\x00\x00\x88X\x01\x00\x02\x00\x10\x00data\x00\x00\x00\x00"
        return base64.b64encode(dummy_audio).decode()
    
    def generate_dummy_photo_base64(self):
        """Generate dummy photo data as base64"""
        # Create a minimal JPEG header
        dummy_jpeg = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x01\x00H\x00H\x00\x00\xff\xdb\x00C\x00\x08\x06\x06\x07\x06\x05\x08\x07\x07\x07\t\t\x08\n\x0c\x14\r\x0c\x0b\x0b\x0c\x19\x12\x13\x0f\x14\x1d\x1a\x1f\x1e\x1d\x1a\x1c\x1c $.' \",#\x1c\x1c(7),01444\x1f'9=82<.342\xff\xc0\x00\x11\x08\x00\x01\x00\x01\x01\x01\x11\x00\x02\x11\x01\x03\x11\x01\xff\xc4\x00\x14\x00\x01\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x08\xff\xc4\x00\x14\x10\x01\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\xff\xda\x00\x0c\x03\x01\x00\x02\x11\x03\x11\x00\x3f\x00\xaa\xff\xd9"
        return base64.b64encode(dummy_jpeg).decode()
    
    def test_root_endpoint(self):
        """Test root API endpoint"""
        try:
            # Try the languages endpoint which should be public
            response = requests.get(f"{self.base_url}/languages")
            if response.status_code == 200:
                data = response.json()
                self.log_test("Root Endpoint (Languages)", True, f"API is running, languages available: {len(data) if isinstance(data, list) else 'unknown'}")
                return True
            else:
                self.log_test("Root Endpoint (Languages)", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Root Endpoint (Languages)", False, f"Connection error: {str(e)}")
            return False
    
    def test_worker_registration(self):
        """Test worker registration"""
        try:
            worker_data = {
                "email": f"worker_{uuid.uuid4().hex[:8]}@construction.com",
                "password": "SecurePass123!",
                "name": "राज कुमार",  # Hindi name
                "role": "worker",
                "orgName": "ABC Construction Ltd",  # camelCase
                "primaryLanguage": "hi"  # Hindi language code
            }
            
            response = requests.post(f"{self.base_url}/auth/register", json=worker_data)
            
            if response.status_code == 200:
                data = response.json()
                if "token" in data and "user" in data:
                    self.worker_token = data["token"]
                    self.worker_user_id = data["user"]["id"]
                    self.org_id = data["user"]["orgId"]  # Assuming camelCase response
                    self.log_test("Worker Registration", True, f"Worker registered: {data['user']['name']}")
                    return True
                else:
                    self.log_test("Worker Registration", False, "Missing token or user in response", data)
                    return False
            else:
                self.log_test("Worker Registration", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Worker Registration", False, f"Error: {str(e)}")
            return False
    
    def test_contractor_registration(self):
        """Test contractor registration"""
        try:
            contractor_data = {
                "email": f"contractor_{uuid.uuid4().hex[:8]}@construction.com",
                "password": "SecurePass123!",
                "name": "अमित शर्मा",  # Hindi name
                "role": "contractor",
                "orgName": "Sharma Construction",  # camelCase
                "primaryLanguage": "hi"
            }
            
            response = requests.post(f"{self.base_url}/auth/register", json=contractor_data)
            
            if response.status_code == 200:
                data = response.json()
                if "token" in data and "user" in data:
                    self.contractor_token = data["token"]
                    self.contractor_user_id = data["user"]["id"]
                    self.log_test("Contractor Registration", True, f"Contractor registered: {data['user']['name']}")
                    return True
                else:
                    self.log_test("Contractor Registration", False, "Missing token or user in response", data)
                    return False
            else:
                self.log_test("Contractor Registration", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Contractor Registration", False, f"Error: {str(e)}")
            return False
    
    def test_worker_login(self):
        """Test worker login with existing credentials"""
        try:
            # First register a user to login with
            login_data = {
                "email": f"logintest_{uuid.uuid4().hex[:8]}@construction.com",
                "password": "LoginTest123!"
            }
            
            # Register first
            register_data = {
                **login_data,
                "name": "लॉगिन टेस्ट",
                "role": "worker",
                "orgName": "Test Construction",  # camelCase
                "primaryLanguage": "hi"
            }
            
            reg_response = requests.post(f"{self.base_url}/auth/register", json=register_data)
            if reg_response.status_code != 200:
                self.log_test("Worker Login", False, "Failed to create test user for login", reg_response.text)
                return False
            
            # Now test login
            response = requests.post(f"{self.base_url}/auth/login", json=login_data)
            
            if response.status_code == 200:
                data = response.json()
                if "token" in data and "user" in data:
                    self.log_test("Worker Login", True, f"Login successful for: {data['user']['name']}")
                    return True
                else:
                    self.log_test("Worker Login", False, "Missing token or user in response", data)
                    return False
            else:
                self.log_test("Worker Login", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Worker Login", False, f"Error: {str(e)}")
            return False
    
    def test_get_current_user(self):
        """Test getting current user info"""
        if not self.worker_token:
            self.log_test("Get Current User", False, "No worker token available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.worker_token}"}
            response = requests.get(f"{self.base_url}/auth/me", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and "email" in data and "role" in data:
                    self.log_test("Get Current User", True, f"User info retrieved: {data['name']}")
                    return True
                else:
                    self.log_test("Get Current User", False, "Missing required fields in response", data)
                    return False
            else:
                self.log_test("Get Current User", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Get Current User", False, f"Error: {str(e)}")
            return False
    
    def test_create_report(self):
        """Test creating a report with audio and photos"""
        if not self.worker_token:
            self.log_test("Create Report", False, "No worker token available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.worker_token}"}
            
            report_data = {
                "audioBase64": self.generate_dummy_audio_base64(),  # camelCase
                "photosBase64": [self.generate_dummy_photo_base64(), self.generate_dummy_photo_base64()],  # camelCase
                "gpsCoords": {"latitude": 28.6139, "longitude": 77.2090},  # camelCase, Delhi coordinates
                "timestamp": datetime.now().isoformat(),
                "transcriptLanguage": "hi"  # Hindi language for transcription
            }
            
            response = requests.post(f"{self.base_url}/reports/create", json=report_data, headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if "report_id" in data and "status" in data:
                    self.report_id = data["report_id"]
                    self.log_test("Create Report", True, f"Report created with ID: {self.report_id}, status: {data['status']}")
                    return True
                else:
                    self.log_test("Create Report", False, "Missing report_id or status in response", data)
                    return False
            else:
                self.log_test("Create Report", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Create Report", False, f"Error: {str(e)}")
            return False
    
    def test_get_report_details(self):
        """Test getting report details"""
        if not self.worker_token or not self.report_id:
            self.log_test("Get Report Details", False, "No worker token or report ID available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.worker_token}"}
            response = requests.get(f"{self.base_url}/reports/{self.report_id}", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and "status" in data:
                    self.log_test("Get Report Details", True, f"Report details retrieved, status: {data['status']}")
                    return True
                else:
                    self.log_test("Get Report Details", False, "Missing required fields in response", data)
                    return False
            else:
                self.log_test("Get Report Details", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Get Report Details", False, f"Error: {str(e)}")
            return False
    
    def test_accept_transcript(self):
        """Test accepting transcript and triggering AI generation"""
        if not self.worker_token or not self.report_id:
            self.log_test("Accept Transcript", False, "No worker token or report ID available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.worker_token}"}
            
            # First get the report to see if it has a transcript
            get_response = requests.get(f"{self.base_url}/reports/{self.report_id}", headers=headers)
            if get_response.status_code != 200:
                self.log_test("Accept Transcript", False, "Could not get report details", get_response.text)
                return False
            
            report_data = get_response.json()
            
            # Accept transcript with cleaned text
            accept_data = {
                "transcriptClean": "यह एक परीक्षण रिपोर्ट है। आज हमने निर्माण कार्य पूरा किया।"  # Hindi test transcript
            }
            
            response = requests.post(f"{self.base_url}/reports/{self.report_id}/accept-transcript", 
                                   json=accept_data, headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if "status" in data:
                    self.log_test("Accept Transcript", True, f"Transcript accepted, status: {data['status']}")
                    return True
                else:
                    self.log_test("Accept Transcript", False, "Missing status in response", data)
                    return False
            else:
                self.log_test("Accept Transcript", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Accept Transcript", False, f"Error: {str(e)}")
            return False
    
    def test_list_reports_worker(self):
        """Test listing reports as worker"""
        if not self.worker_token:
            self.log_test("List Reports (Worker)", False, "No worker token available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.worker_token}"}
            response = requests.get(f"{self.base_url}/reports", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if "reports" in data and isinstance(data["reports"], list):
                    self.log_test("List Reports (Worker)", True, f"Retrieved {len(data['reports'])} reports")
                    return True
                else:
                    self.log_test("List Reports (Worker)", False, "Invalid response format", data)
                    return False
            else:
                self.log_test("List Reports (Worker)", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("List Reports (Worker)", False, f"Error: {str(e)}")
            return False
    
    def test_list_reports_contractor(self):
        """Test listing reports as contractor"""
        if not self.contractor_token:
            self.log_test("List Reports (Contractor)", False, "No contractor token available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.contractor_token}"}
            response = requests.get(f"{self.base_url}/reports", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if "reports" in data and isinstance(data["reports"], list):
                    self.log_test("List Reports (Contractor)", True, f"Retrieved {len(data['reports'])} reports")
                    return True
                else:
                    self.log_test("List Reports (Contractor)", False, "Invalid response format", data)
                    return False
            else:
                self.log_test("List Reports (Contractor)", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("List Reports (Contractor)", False, f"Error: {str(e)}")
            return False
    
    def test_update_report(self):
        """Test updating report fields"""
        if not self.worker_token or not self.report_id:
            self.log_test("Update Report", False, "No worker token or report ID available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.worker_token}"}
            
            update_data = {
                "job_title": "फर्श की टाइलिंग का काम",  # Hindi: Floor tiling work
                "summary": "आज हमने मुख्य हॉल में टाइल लगाने का काम पूरा किया।",  # Hindi summary
                "materials": "सिरेमिक टाइल्स, सीमेंट, रेत",  # Hindi: Ceramic tiles, cement, sand
                "location": "दिल्ली, भारत"  # Hindi: Delhi, India
            }
            
            response = requests.put(f"{self.base_url}/reports/{self.report_id}", json=update_data, headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if "status" in data and data["status"] == "updated":
                    self.log_test("Update Report", True, "Report updated successfully")
                    return True
                else:
                    self.log_test("Update Report", False, "Unexpected response format", data)
                    return False
            else:
                self.log_test("Update Report", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Update Report", False, f"Error: {str(e)}")
            return False
    
    def test_share_report(self):
        """Test getting share info for WhatsApp"""
        if not self.worker_token or not self.report_id:
            self.log_test("Share Report", False, "No worker token or report ID available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.worker_token}"}
            response = requests.get(f"{self.base_url}/reports/{self.report_id}/share", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if "whatsapp_url" in data and "message" in data:
                    self.log_test("Share Report", True, "Share info generated successfully")
                    return True
                else:
                    self.log_test("Share Report", False, "Missing required fields in response", data)
                    return False
            else:
                self.log_test("Share Report", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Share Report", False, f"Error: {str(e)}")
            return False
    
    def test_access_control(self):
        """Test access control between worker and contractor"""
        if not self.worker_token or not self.contractor_token or not self.report_id:
            self.log_test("Access Control", False, "Missing required tokens or report ID")
            return False
        
        try:
            # Try to access worker's report with contractor token (should fail)
            headers = {"Authorization": f"Bearer {self.contractor_token}"}
            response = requests.get(f"{self.base_url}/reports/{self.report_id}", headers=headers)
            
            if response.status_code == 403:
                self.log_test("Access Control", True, "Contractor correctly denied access to worker's report")
                return True
            elif response.status_code == 200:
                self.log_test("Access Control", False, "Contractor should not have access to worker's report")
                return False
            else:
                self.log_test("Access Control", False, f"Unexpected status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Access Control", False, f"Error: {str(e)}")
            return False
    
    def test_invalid_auth(self):
        """Test invalid authentication"""
        try:
            headers = {"Authorization": "Bearer invalid_token"}
            response = requests.get(f"{self.base_url}/auth/me", headers=headers)
            
            if response.status_code == 401:
                self.log_test("Invalid Auth", True, "Invalid token correctly rejected")
                return True
            else:
                self.log_test("Invalid Auth", False, f"Expected 401, got {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Invalid Auth", False, f"Error: {str(e)}")
            return False
    
    def run_all_tests(self):
        """Run all tests in sequence"""
        print("=" * 60)
        print("VOICE REPORT BACKEND API TESTING")
        print("=" * 60)
        print(f"Testing backend at: {self.base_url}")
        print()
        
        # Core API tests
        self.test_root_endpoint()
        
        # Authentication tests
        self.test_worker_registration()
        self.test_contractor_registration()
        self.test_worker_login()
        self.test_get_current_user()
        self.test_invalid_auth()
        
        # Report workflow tests
        self.test_create_report()
        self.test_get_report_details()
        self.test_accept_transcript()
        self.test_list_reports_worker()
        self.test_list_reports_contractor()
        self.test_update_report()
        self.test_share_report()
        
        # Security tests
        self.test_access_control()
        
        # Summary
        print("=" * 60)
        print("TEST SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for result in self.test_results if result["success"])
        total = len(self.test_results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed/total)*100:.1f}%")
        
        if total - passed > 0:
            print("\nFAILED TESTS:")
            for result in self.test_results:
                if not result["success"]:
                    print(f"❌ {result['test']}: {result['details']}")
        
        return passed == total

if __name__ == "__main__":
    tester = VoiceReportTester()
    success = tester.run_all_tests()
    exit(0 if success else 1)