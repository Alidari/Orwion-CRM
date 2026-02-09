#!/usr/bin/env python3
"""
Comprehensive Backend API Test Suite for Orwion Teknoloji Portal
Tests all CRUD operations, authentication, and business logic
"""

import requests
import sys
import json
from datetime import datetime, timedelta
from typing import Dict, Any, Optional

class OrwionAPITester:
    def __init__(self, base_url: str = "https://asset-ticket-hub-2.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        self.created_resources = {
            'users': [],
            'companies': [],
            'assets': [],
            'tickets': [],
            'proposals': []
        }

    def log_result(self, test_name: str, success: bool, details: str = "", response_data: Any = None):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {test_name}")
        else:
            print(f"❌ {test_name} - {details}")
        
        self.test_results.append({
            'test': test_name,
            'success': success,
            'details': details,
            'response_data': response_data
        })

    def make_request(self, method: str, endpoint: str, data: Dict = None, expected_status: int = 200) -> tuple[bool, Dict]:
        """Make HTTP request with error handling"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)
            else:
                return False, {'error': f'Unsupported method: {method}'}

            success = response.status_code == expected_status
            try:
                response_data = response.json()
            except:
                response_data = {'status_code': response.status_code, 'text': response.text}

            return success, response_data

        except requests.exceptions.RequestException as e:
            return False, {'error': str(e)}

    def test_health_check(self):
        """Test API health endpoint"""
        success, data = self.make_request('GET', 'health')
        self.log_result("Health Check", success, 
                       "" if success else f"Health check failed: {data}")
        return success

    def test_user_registration(self):
        """Test user registration"""
        test_user = {
            "email": f"test_admin_{datetime.now().strftime('%H%M%S')}@orwion.com",
            "password": "TestPass123!",
            "name": "Test Admin User",
            "role": "admin"
        }
        
        success, data = self.make_request('POST', 'auth/register', test_user, 200)
        
        if success and 'access_token' in data:
            self.token = data['access_token']
            self.user_id = data['user']['id']
            self.created_resources['users'].append(data['user']['id'])
            self.log_result("User Registration", True)
            return True
        else:
            self.log_result("User Registration", False, f"Registration failed: {data}")
            return False

    def test_user_login(self):
        """Test login with admin credentials"""
        login_data = {
            "email": "admin@orwion.com",
            "password": "admin123"
        }
        
        success, data = self.make_request('POST', 'auth/login', login_data, 200)
        
        if success and 'access_token' in data:
            self.token = data['access_token']
            self.user_id = data['user']['id']
            self.log_result("Admin Login", True)
            return True
        else:
            self.log_result("Admin Login", False, f"Login failed: {data}")
            return False

    def test_get_current_user(self):
        """Test getting current user info"""
        success, data = self.make_request('GET', 'auth/me')
        self.log_result("Get Current User", success,
                       "" if success else f"Failed to get user: {data}")
        return success

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        success, data = self.make_request('GET', 'dashboard/stats')
        
        if success:
            required_fields = ['total_tickets', 'pending_tickets', 'total_assets', 'total_companies']
            has_all_fields = all(field in data for field in required_fields)
            self.log_result("Dashboard Stats", has_all_fields,
                           "" if has_all_fields else f"Missing fields in stats: {data}")
            return has_all_fields
        else:
            self.log_result("Dashboard Stats", False, f"Stats request failed: {data}")
            return False

    def test_company_crud(self):
        """Test company CRUD operations"""
        # Create company
        company_data = {
            "name": f"Test Company {datetime.now().strftime('%H%M%S')}",
            "address": "Test Address 123",
            "phone": "+90 555 123 4567",
            "email": "test@company.com",
            "tax_number": "1234567890",
            "contact_person": "Test Contact"
        }
        
        success, data = self.make_request('POST', 'companies', company_data, 200)
        if not success:
            self.log_result("Create Company", False, f"Failed to create: {data}")
            return False
        
        company_id = data['id']
        self.created_resources['companies'].append(company_id)
        self.log_result("Create Company", True)
        
        # Get company
        success, data = self.make_request('GET', f'companies/{company_id}')
        self.log_result("Get Company", success,
                       "" if success else f"Failed to get company: {data}")
        
        # List companies
        success, data = self.make_request('GET', 'companies')
        self.log_result("List Companies", success and isinstance(data, list),
                       "" if success else f"Failed to list companies: {data}")
        
        # Update company
        update_data = {"name": "Updated Test Company"}
        success, data = self.make_request('PUT', f'companies/{company_id}', update_data)
        self.log_result("Update Company", success,
                       "" if success else f"Failed to update: {data}")
        
        return company_id

    def test_asset_crud(self, company_id: str):
        """Test asset CRUD operations"""
        # Create asset
        asset_data = {
            "name": f"Test Server {datetime.now().strftime('%H%M%S')}",
            "serial_number": f"SN{datetime.now().strftime('%Y%m%d%H%M%S')}",
            "category": "network",
            "company_id": company_id,
            "installation_date": datetime.now().isoformat(),
            "warranty_months": 24,
            "description": "Test network device"
        }
        
        success, data = self.make_request('POST', 'assets', asset_data, 200)
        if not success:
            self.log_result("Create Asset", False, f"Failed to create: {data}")
            return False
        
        asset_id = data['id']
        self.created_resources['assets'].append(asset_id)
        self.log_result("Create Asset", True)
        
        # Get asset
        success, data = self.make_request('GET', f'assets/{asset_id}')
        self.log_result("Get Asset", success,
                       "" if success else f"Failed to get asset: {data}")
        
        # List assets
        success, data = self.make_request('GET', 'assets')
        self.log_result("List Assets", success and isinstance(data, list),
                       "" if success else f"Failed to list assets: {data}")
        
        # Test warranty calculation
        if success and isinstance(data, list) and len(data) > 0:
            asset = next((a for a in data if a['id'] == asset_id), None)
            if asset and 'warranty_end_date' in asset:
                self.log_result("Warranty Calculation", True)
            else:
                self.log_result("Warranty Calculation", False, "Missing warranty_end_date")
        
        return asset_id

    def test_ticket_crud(self, company_id: str, asset_id: str = None):
        """Test ticket CRUD operations"""
        # Create ticket
        ticket_data = {
            "title": f"Test Service Request {datetime.now().strftime('%H%M%S')}",
            "description": "Test ticket for network issue",
            "company_id": company_id,
            "priority": "medium"
        }
        
        if asset_id:
            ticket_data["asset_id"] = asset_id
        
        success, data = self.make_request('POST', 'tickets', ticket_data, 200)
        if not success:
            self.log_result("Create Ticket", False, f"Failed to create: {data}")
            return False
        
        ticket_id = data['id']
        self.created_resources['tickets'].append(ticket_id)
        self.log_result("Create Ticket", True)
        
        # Get ticket
        success, data = self.make_request('GET', f'tickets/{ticket_id}')
        self.log_result("Get Ticket", success,
                       "" if success else f"Failed to get ticket: {data}")
        
        # List tickets
        success, data = self.make_request('GET', 'tickets')
        self.log_result("List Tickets", success and isinstance(data, list),
                       "" if success else f"Failed to list tickets: {data}")
        
        # Update ticket status
        update_data = {"status": "assigned", "assigned_to": self.user_id}
        success, data = self.make_request('PUT', f'tickets/{ticket_id}', update_data)
        self.log_result("Update Ticket", success,
                       "" if success else f"Failed to update: {data}")
        
        return ticket_id

    def test_proposal_crud(self, company_id: str):
        """Test proposal CRUD operations"""
        # Create proposal
        proposal_data = {
            "title": f"Test Proposal {datetime.now().strftime('%H%M%S')}",
            "company_id": company_id,
            "line_items": [
                {
                    "description": "Network Setup Service",
                    "quantity": 1,
                    "unit_price": 5000.0,
                    "item_type": "service"
                },
                {
                    "description": "Cisco Switch",
                    "quantity": 2,
                    "unit_price": 1500.0,
                    "item_type": "product"
                }
            ],
            "discount_percent": 10.0,
            "tax_percent": 20.0,
            "notes": "Test proposal for network infrastructure"
        }
        
        success, data = self.make_request('POST', 'proposals', proposal_data, 200)
        if not success:
            self.log_result("Create Proposal", False, f"Failed to create: {data}")
            return False
        
        proposal_id = data['id']
        self.created_resources['proposals'].append(proposal_id)
        
        # Verify calculations
        expected_subtotal = 8000.0  # 5000 + (2 * 1500)
        expected_discount = 800.0   # 10% of 8000
        expected_tax = 1440.0       # 20% of (8000 - 800)
        expected_total = 8640.0     # 8000 - 800 + 1440
        
        calculations_correct = (
            abs(data.get('subtotal', 0) - expected_subtotal) < 0.01 and
            abs(data.get('total', 0) - expected_total) < 0.01
        )
        
        self.log_result("Create Proposal", True)
        self.log_result("Proposal Calculations", calculations_correct,
                       "" if calculations_correct else f"Calculation error: {data}")
        
        # Get proposal
        success, data = self.make_request('GET', f'proposals/{proposal_id}')
        self.log_result("Get Proposal", success,
                       "" if success else f"Failed to get proposal: {data}")
        
        # List proposals
        success, data = self.make_request('GET', 'proposals')
        self.log_result("List Proposals", success and isinstance(data, list),
                       "" if success else f"Failed to list proposals: {data}")
        
        # Update proposal status
        update_data = {"status": "sent"}
        success, data = self.make_request('PUT', f'proposals/{proposal_id}', update_data)
        self.log_result("Update Proposal", success,
                       "" if success else f"Failed to update: {data}")
        
        return proposal_id

    def test_service_forms(self, ticket_id: str):
        """Test service form operations"""
        # Create service form
        form_data = {
            "ticket_id": ticket_id,
            "work_description": "Replaced network switch and configured VLAN",
            "parts_used": [
                {"name": "Network Cable", "quantity": 2, "part_number": "CAT6-001"},
                {"name": "Switch Port", "quantity": 1, "part_number": "SW-PORT-24"}
            ],
            "labor_hours": 4.5,
            "technician_notes": "Work completed successfully"
        }
        
        success, data = self.make_request('POST', 'service-forms', form_data, 200)
        if success:
            self.log_result("Create Service Form", True)
            
            # List service forms
            success, data = self.make_request('GET', 'service-forms')
            self.log_result("List Service Forms", success and isinstance(data, list),
                           "" if success else f"Failed to list forms: {data}")
        else:
            self.log_result("Create Service Form", False, f"Failed to create: {data}")

    def test_notifications(self):
        """Test notification operations"""
        success, data = self.make_request('GET', 'notifications')
        self.log_result("Get Notifications", success and isinstance(data, list),
                       "" if success else f"Failed to get notifications: {data}")
        
        if success and len(data) > 0:
            # Mark first notification as read
            notification_id = data[0]['id']
            success, _ = self.make_request('PUT', f'notifications/{notification_id}/read')
            self.log_result("Mark Notification Read", success)

    def test_user_management(self):
        """Test user management operations (admin only)"""
        # List users
        success, data = self.make_request('GET', 'users')
        self.log_result("List Users", success and isinstance(data, list),
                       "" if success else f"Failed to list users: {data}")
        
        # List technicians
        success, data = self.make_request('GET', 'users/technicians')
        self.log_result("List Technicians", success and isinstance(data, list),
                       "" if success else f"Failed to list technicians: {data}")

    def test_filtering_and_search(self, company_id: str):
        """Test filtering and search functionality"""
        # Test ticket filtering
        success, data = self.make_request('GET', 'tickets?status=pending')
        self.log_result("Filter Tickets by Status", success and isinstance(data, list),
                       "" if success else f"Failed to filter tickets: {data}")
        
        # Test asset filtering
        success, data = self.make_request('GET', 'assets?category=network')
        self.log_result("Filter Assets by Category", success and isinstance(data, list),
                       "" if success else f"Failed to filter assets: {data}")
        
        # Test company filtering
        success, data = self.make_request('GET', f'tickets?company_id={company_id}')
        self.log_result("Filter by Company", success and isinstance(data, list),
                       "" if success else f"Failed to filter by company: {data}")

    def cleanup_test_data(self):
        """Clean up created test data"""
        print("\n🧹 Cleaning up test data...")
        
        # Delete in reverse order of dependencies
        for proposal_id in self.created_resources['proposals']:
            self.make_request('DELETE', f'proposals/{proposal_id}', expected_status=200)
        
        for ticket_id in self.created_resources['tickets']:
            self.make_request('DELETE', f'tickets/{ticket_id}', expected_status=200)
        
        for asset_id in self.created_resources['assets']:
            self.make_request('DELETE', f'assets/{asset_id}', expected_status=200)
        
        for company_id in self.created_resources['companies']:
            self.make_request('DELETE', f'companies/{company_id}', expected_status=200)
        
        for user_id in self.created_resources['users']:
            self.make_request('DELETE', f'users/{user_id}', expected_status=200)

    def run_all_tests(self):
        """Run complete test suite"""
        print("🚀 Starting Orwion Teknoloji API Test Suite")
        print(f"📡 Testing against: {self.base_url}")
        print("=" * 60)
        
        # Basic connectivity
        if not self.test_health_check():
            print("❌ Health check failed - stopping tests")
            return False
        
        # Authentication tests
        if not self.test_user_login():
            print("❌ Login failed - stopping tests")
            return False
        
        self.test_get_current_user()
        
        # Dashboard and stats
        self.test_dashboard_stats()
        
        # Core business logic tests
        company_id = self.test_company_crud()
        if not company_id:
            print("❌ Company creation failed - stopping dependent tests")
            return False
        
        asset_id = self.test_asset_crud(company_id)
        ticket_id = self.test_ticket_crud(company_id, asset_id)
        proposal_id = self.test_proposal_crud(company_id)
        
        # Additional features
        if ticket_id:
            self.test_service_forms(ticket_id)
        
        self.test_notifications()
        self.test_user_management()
        self.test_filtering_and_search(company_id)
        
        # User registration (test last to avoid token conflicts)
        self.test_user_registration()
        
        # Cleanup
        self.cleanup_test_data()
        
        # Results
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        print(f"✨ Success Rate: {success_rate:.1f}%")
        
        if success_rate < 80:
            print("⚠️  Warning: Success rate below 80%")
            return False
        
        return success_rate >= 90

def main():
    """Main test execution"""
    tester = OrwionAPITester()
    
    try:
        success = tester.run_all_tests()
        return 0 if success else 1
    except KeyboardInterrupt:
        print("\n⏹️  Tests interrupted by user")
        return 1
    except Exception as e:
        print(f"\n💥 Unexpected error: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())