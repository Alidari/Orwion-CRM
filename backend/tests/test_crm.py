"""
CRM Module Backend Tests
Tests for Hotel CRM - Guest Request Management
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestCRMModule:
    """CRM Guest Request Management Tests"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test user and get auth token"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login with test credentials
        login_response = self.session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "test@orwion.com",
            "password": "Test123!"
        })
        
        if login_response.status_code == 200:
            token = login_response.json().get("access_token")
            self.session.headers.update({"Authorization": f"Bearer {token}"})
            self.user = login_response.json().get("user")
        else:
            # Register if not exists
            register_response = self.session.post(f"{BASE_URL}/api/auth/register", json={
                "email": "test@orwion.com",
                "password": "Test123!",
                "name": "Test Admin",
                "role": "admin"
            })
            if register_response.status_code == 200:
                token = register_response.json().get("access_token")
                self.session.headers.update({"Authorization": f"Bearer {token}"})
                self.user = register_response.json().get("user")
            else:
                pytest.skip("Could not authenticate")
        
        self.created_request_ids = []
        yield
        
        # Cleanup created requests
        for req_id in self.created_request_ids:
            try:
                self.session.delete(f"{BASE_URL}/api/crm/requests/{req_id}")
            except:
                pass
    
    # ============ CREATE TESTS ============
    
    def test_create_guest_request_manual(self):
        """Test creating a manual guest request"""
        payload = {
            "guest_name": "TEST_John Smith",
            "room_number": "101",
            "original_message": "The air conditioning is not working properly",
            "department": "technical",
            "priority": "high",
            "source": "manual",
            "notes": "Guest called front desk"
        }
        
        response = self.session.post(f"{BASE_URL}/api/crm/requests", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["guest_name"] == payload["guest_name"]
        assert data["room_number"] == payload["room_number"]
        assert data["original_message"] == payload["original_message"]
        assert data["department"] == payload["department"]
        assert data["priority"] == payload["priority"]
        assert data["source"] == payload["source"]
        assert data["status"] == "pending"
        assert "id" in data
        assert "created_at" in data
        
        self.created_request_ids.append(data["id"])
        print(f"✓ Created guest request: {data['id']}")
    
    def test_create_request_with_english_message_translation(self):
        """Test AI translation - English to Turkish"""
        payload = {
            "guest_name": "TEST_Maria Garcia",
            "room_number": "205",
            "original_message": "I need extra towels and pillows please",
            "department": "housekeeping",
            "priority": "medium",
            "source": "whatsapp"
        }
        
        response = self.session.post(f"{BASE_URL}/api/crm/requests", json=payload)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["guest_name"] == payload["guest_name"]
        assert "translated_message" in data
        assert "detected_language" in data
        
        # Translation should have been attempted
        print(f"✓ Original: {data['original_message']}")
        print(f"✓ Translated: {data.get('translated_message', 'N/A')}")
        print(f"✓ Detected Language: {data.get('detected_language', 'N/A')}")
        
        self.created_request_ids.append(data["id"])
    
    def test_create_request_all_departments(self):
        """Test creating requests for all 6 departments"""
        departments = ["technical", "front_desk", "kitchen", "housekeeping", "management", "other"]
        
        for dept in departments:
            payload = {
                "guest_name": f"TEST_Guest_{dept}",
                "room_number": str(100 + departments.index(dept)),
                "original_message": f"Test request for {dept} department",
                "department": dept,
                "priority": "medium",
                "source": "manual"
            }
            
            response = self.session.post(f"{BASE_URL}/api/crm/requests", json=payload)
            assert response.status_code == 200, f"Failed for department {dept}: {response.text}"
            
            data = response.json()
            assert data["department"] == dept
            self.created_request_ids.append(data["id"])
            print(f"✓ Created request for department: {dept}")
    
    def test_create_request_all_priorities(self):
        """Test creating requests with all priority levels"""
        priorities = ["low", "medium", "high", "urgent"]
        
        for prio in priorities:
            payload = {
                "guest_name": f"TEST_Priority_{prio}",
                "room_number": "300",
                "original_message": f"Test request with {prio} priority",
                "department": "front_desk",
                "priority": prio,
                "source": "phone"
            }
            
            response = self.session.post(f"{BASE_URL}/api/crm/requests", json=payload)
            assert response.status_code == 200, f"Failed for priority {prio}: {response.text}"
            
            data = response.json()
            assert data["priority"] == prio
            self.created_request_ids.append(data["id"])
            print(f"✓ Created request with priority: {prio}")
    
    def test_create_request_all_sources(self):
        """Test creating requests from all sources"""
        sources = ["manual", "whatsapp", "phone", "email"]
        
        for src in sources:
            payload = {
                "guest_name": f"TEST_Source_{src}",
                "room_number": "400",
                "original_message": f"Test request from {src}",
                "department": "front_desk",
                "priority": "medium",
                "source": src
            }
            
            response = self.session.post(f"{BASE_URL}/api/crm/requests", json=payload)
            assert response.status_code == 200, f"Failed for source {src}: {response.text}"
            
            data = response.json()
            assert data["source"] == src
            self.created_request_ids.append(data["id"])
            print(f"✓ Created request from source: {src}")
    
    # ============ READ TESTS ============
    
    def test_get_all_requests(self):
        """Test getting all CRM requests"""
        response = self.session.get(f"{BASE_URL}/api/crm/requests")
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Retrieved {len(data)} requests")
    
    def test_get_requests_filter_by_department(self):
        """Test filtering requests by department"""
        # First create a request
        payload = {
            "guest_name": "TEST_Filter_Dept",
            "room_number": "500",
            "original_message": "Filter test",
            "department": "kitchen",
            "priority": "medium",
            "source": "manual"
        }
        create_resp = self.session.post(f"{BASE_URL}/api/crm/requests", json=payload)
        assert create_resp.status_code == 200
        self.created_request_ids.append(create_resp.json()["id"])
        
        # Filter by department
        response = self.session.get(f"{BASE_URL}/api/crm/requests", params={"department": "kitchen"})
        assert response.status_code == 200
        
        data = response.json()
        for req in data:
            assert req["department"] == "kitchen"
        print(f"✓ Filtered by department: {len(data)} kitchen requests")
    
    def test_get_requests_filter_by_status(self):
        """Test filtering requests by status"""
        response = self.session.get(f"{BASE_URL}/api/crm/requests", params={"status": "pending"})
        assert response.status_code == 200
        
        data = response.json()
        for req in data:
            assert req["status"] == "pending"
        print(f"✓ Filtered by status: {len(data)} pending requests")
    
    def test_get_requests_filter_by_priority(self):
        """Test filtering requests by priority"""
        response = self.session.get(f"{BASE_URL}/api/crm/requests", params={"priority": "urgent"})
        assert response.status_code == 200
        
        data = response.json()
        for req in data:
            assert req["priority"] == "urgent"
        print(f"✓ Filtered by priority: {len(data)} urgent requests")
    
    def test_get_single_request(self):
        """Test getting a single request by ID"""
        # Create a request first
        payload = {
            "guest_name": "TEST_Single_Get",
            "room_number": "600",
            "original_message": "Single get test",
            "department": "front_desk",
            "priority": "low",
            "source": "email"
        }
        create_resp = self.session.post(f"{BASE_URL}/api/crm/requests", json=payload)
        assert create_resp.status_code == 200
        request_id = create_resp.json()["id"]
        self.created_request_ids.append(request_id)
        
        # Get single request
        response = self.session.get(f"{BASE_URL}/api/crm/requests/{request_id}")
        assert response.status_code == 200
        
        data = response.json()
        assert data["id"] == request_id
        assert data["guest_name"] == payload["guest_name"]
        print(f"✓ Retrieved single request: {request_id}")
    
    def test_get_nonexistent_request(self):
        """Test getting a non-existent request returns 404"""
        fake_id = str(uuid.uuid4())
        response = self.session.get(f"{BASE_URL}/api/crm/requests/{fake_id}")
        assert response.status_code == 404
        print("✓ Non-existent request returns 404")
    
    # ============ UPDATE TESTS ============
    
    def test_update_request_status(self):
        """Test updating request status"""
        # Create a request
        payload = {
            "guest_name": "TEST_Update_Status",
            "room_number": "700",
            "original_message": "Status update test",
            "department": "technical",
            "priority": "high",
            "source": "phone"
        }
        create_resp = self.session.post(f"{BASE_URL}/api/crm/requests", json=payload)
        assert create_resp.status_code == 200
        request_id = create_resp.json()["id"]
        self.created_request_ids.append(request_id)
        
        # Update status to in_progress
        update_resp = self.session.put(f"{BASE_URL}/api/crm/requests/{request_id}", json={
            "status": "in_progress"
        })
        assert update_resp.status_code == 200
        assert update_resp.json()["status"] == "in_progress"
        
        # Update status to resolved
        update_resp = self.session.put(f"{BASE_URL}/api/crm/requests/{request_id}", json={
            "status": "resolved"
        })
        assert update_resp.status_code == 200
        assert update_resp.json()["status"] == "resolved"
        assert update_resp.json().get("resolved_at") is not None
        
        print("✓ Status updates working (pending -> in_progress -> resolved)")
    
    def test_update_request_department(self):
        """Test updating request department"""
        # Create a request
        payload = {
            "guest_name": "TEST_Update_Dept",
            "room_number": "701",
            "original_message": "Department update test",
            "department": "front_desk",
            "priority": "medium",
            "source": "manual"
        }
        create_resp = self.session.post(f"{BASE_URL}/api/crm/requests", json=payload)
        assert create_resp.status_code == 200
        request_id = create_resp.json()["id"]
        self.created_request_ids.append(request_id)
        
        # Update department
        update_resp = self.session.put(f"{BASE_URL}/api/crm/requests/{request_id}", json={
            "department": "technical"
        })
        assert update_resp.status_code == 200
        assert update_resp.json()["department"] == "technical"
        
        # Verify with GET
        get_resp = self.session.get(f"{BASE_URL}/api/crm/requests/{request_id}")
        assert get_resp.json()["department"] == "technical"
        
        print("✓ Department update working")
    
    def test_update_request_priority(self):
        """Test updating request priority"""
        # Create a request
        payload = {
            "guest_name": "TEST_Update_Priority",
            "room_number": "702",
            "original_message": "Priority update test",
            "department": "housekeeping",
            "priority": "low",
            "source": "manual"
        }
        create_resp = self.session.post(f"{BASE_URL}/api/crm/requests", json=payload)
        assert create_resp.status_code == 200
        request_id = create_resp.json()["id"]
        self.created_request_ids.append(request_id)
        
        # Update priority
        update_resp = self.session.put(f"{BASE_URL}/api/crm/requests/{request_id}", json={
            "priority": "urgent"
        })
        assert update_resp.status_code == 200
        assert update_resp.json()["priority"] == "urgent"
        
        print("✓ Priority update working")
    
    def test_update_request_resolution_notes(self):
        """Test adding resolution notes"""
        # Create a request
        payload = {
            "guest_name": "TEST_Resolution_Notes",
            "room_number": "703",
            "original_message": "Resolution notes test",
            "department": "technical",
            "priority": "high",
            "source": "phone"
        }
        create_resp = self.session.post(f"{BASE_URL}/api/crm/requests", json=payload)
        assert create_resp.status_code == 200
        request_id = create_resp.json()["id"]
        self.created_request_ids.append(request_id)
        
        # Add resolution notes
        update_resp = self.session.put(f"{BASE_URL}/api/crm/requests/{request_id}", json={
            "status": "resolved",
            "resolution_notes": "Fixed the AC unit, replaced filter"
        })
        assert update_resp.status_code == 200
        assert update_resp.json()["resolution_notes"] == "Fixed the AC unit, replaced filter"
        
        print("✓ Resolution notes update working")
    
    # ============ DELETE TESTS ============
    
    def test_delete_request(self):
        """Test deleting a request"""
        # Create a request
        payload = {
            "guest_name": "TEST_Delete_Request",
            "room_number": "800",
            "original_message": "Delete test",
            "department": "other",
            "priority": "low",
            "source": "manual"
        }
        create_resp = self.session.post(f"{BASE_URL}/api/crm/requests", json=payload)
        assert create_resp.status_code == 200
        request_id = create_resp.json()["id"]
        
        # Delete the request
        delete_resp = self.session.delete(f"{BASE_URL}/api/crm/requests/{request_id}")
        assert delete_resp.status_code == 200
        
        # Verify deletion
        get_resp = self.session.get(f"{BASE_URL}/api/crm/requests/{request_id}")
        assert get_resp.status_code == 404
        
        print("✓ Delete request working")
    
    def test_delete_nonexistent_request(self):
        """Test deleting non-existent request returns 404"""
        fake_id = str(uuid.uuid4())
        response = self.session.delete(f"{BASE_URL}/api/crm/requests/{fake_id}")
        assert response.status_code == 404
        print("✓ Delete non-existent returns 404")
    
    # ============ STATS TESTS ============
    
    def test_get_stats_daily(self):
        """Test getting daily CRM stats"""
        response = self.session.get(f"{BASE_URL}/api/crm/stats", params={"period": "daily"})
        assert response.status_code == 200
        
        data = response.json()
        assert "total_requests" in data
        assert "pending_requests" in data
        assert "in_progress_requests" in data
        assert "resolved_requests" in data
        assert "by_department" in data
        assert "by_priority" in data
        assert "avg_resolution_time_hours" in data
        
        print(f"✓ Daily stats: {data['total_requests']} total, {data['pending_requests']} pending")
    
    def test_get_stats_weekly(self):
        """Test getting weekly CRM stats"""
        response = self.session.get(f"{BASE_URL}/api/crm/stats", params={"period": "weekly"})
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data["by_department"], dict)
        assert isinstance(data["by_priority"], dict)
        
        print(f"✓ Weekly stats retrieved")
    
    def test_get_stats_monthly(self):
        """Test getting monthly CRM stats"""
        response = self.session.get(f"{BASE_URL}/api/crm/stats", params={"period": "monthly"})
        assert response.status_code == 200
        
        data = response.json()
        assert "avg_resolution_time_hours" in data
        
        print(f"✓ Monthly stats: avg resolution time = {data['avg_resolution_time_hours']}h")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
