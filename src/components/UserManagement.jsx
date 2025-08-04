import { useState, useEffect } from 'react';
import { FaEdit, FaTrash, FaPlus, FaDownload, FaUpload, FaBars, FaSearch, FaAngleDoubleLeft, FaAngleDoubleRight, FaChevronUp, FaUser } from 'react-icons/fa';
import axios from 'axios';
import UserModal from './UserModal';
import NccLogo from './NccLogo';
import SuccessAlert from './SuccessAlert';
import DeleteConfirmation from './DeleteConfirmation';
import DuplicateIdModal from './DuplicateIdModal';
import './UserManagement.css';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [successAlert, setSuccessAlert] = useState({
    show: false,
    type: '', // 'add', 'edit', or 'delete'
    message: '',
    userId: ''
  });
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResults, setUploadResults] = useState(null);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [duplicateIds, setDuplicateIds] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(8);

  const API_BASE_URL = 'http://localhost:3001/api';

  useEffect(() => {
    fetchUsers();
    fetchDepartments();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE_URL}/users`);
      setUsers(response.data);
      setError('');
    } catch (err) {
      setError('Failed to fetch users. Make sure the server is running.');
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/departments`);
      setDepartments(response.data);
    } catch (err) {
      console.error('Error fetching departments:', err);
    }
  };

  const filterByDepartment = async (department) => {
    try {
      setLoading(true);
      let response;
      if (department === '' || department === 'All Departments') {
        response = await axios.get(`${API_BASE_URL}/users`);
      } else {
        response = await axios.get(`${API_BASE_URL}/users/department/${department}`);
      }
      setUsers(response.data);
      setSelectedDepartment(department);
    } catch (err) {
      setError('Failed to filter users by department');
      console.error('Error filtering users:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = () => {
    setEditingUser(null);
    setIsModalOpen(true);
  };

  const handleEditUser = (user) => {
    setEditingUser(user);
    setIsModalOpen(true);
  };

  const handleDeleteClick = (user) => {
    setUserToDelete(user);
    setShowDeleteConfirmation(true);
  };

  const handleDeleteCancel = () => {
    setShowDeleteConfirmation(false);
    setUserToDelete(null);
  };

  const handleDeleteConfirm = async () => {
    if (!userToDelete) return;
    
    try {
      await axios.delete(`${API_BASE_URL}/users/${userToDelete.id}`);
      fetchUsers();
      setSuccessAlert({
        show: true,
        type: 'delete',
        message: 'User successfully deleted.',
        userId: userToDelete.user_id
      });
      setShowDeleteConfirmation(false);
      setUserToDelete(null);
    } catch (err) {
      setError('Failed to delete user');
      console.error('Error deleting user:', err);
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingUser(null);
  };

  const handleUserSave = (isEdit) => {
    fetchUsers();
    handleModalClose();
    setCurrentPage(1); // Reset to first page after adding/editing
    setSuccessAlert({
      show: true,
      type: isEdit ? 'edit' : 'add',
      message: isEdit ? 'User successfully edited.' : 'User successfully added.'
    });
  };

  const downloadTemplate = () => {
    // Create CSV template with only headers
    const csvContent = "data:text/csv;charset=utf-8,USER ID,USER NAME,DEPARTMENT";
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "user_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToCSV = () => {
    if (users.length === 0) {
      alert('No data to export');
      return;
    }

    // Create CSV content with headers and all user data
    const headers = "USER ID,USER NAME,DEPARTMENT";
    const csvRows = users.map(user => 
      `${user.user_id},${user.user_name},${user.department}`
    );
    const csvContent = "data:text/csv;charset=utf-8," + headers + "\n" + csvRows.join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `users_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBulkUpload = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv';
    input.onchange = (event) => {
      const file = event.target.files[0];
      if (file) {
        uploadCSV(file);
      }
    };
    input.click();
  };

  const uploadCSV = async (file) => {
    setIsUploading(true);
    setUploadResults(null);
    
    try {
      const text = await file.text();
      const lines = text.split('\n').filter(line => line.trim());
      
      if (lines.length < 2) {
        throw new Error('CSV file must contain at least one data row');
      }
      
      // Check header format
      const headers = lines[0].split(',').map(h => h.trim());
      const expectedHeaders = ['USER ID', 'USER NAME', 'DEPARTMENT'];
      
      if (headers.length !== expectedHeaders.length || 
          !headers.every((header, index) => header === expectedHeaders[index])) {
        throw new Error('CSV headers must be: USER ID,USER NAME,DEPARTMENT');
      }
      
      // Parse data rows
      const users = [];
      const errors = [];
      
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim());
        
        if (values.length !== 3) {
          errors.push(`Row ${i + 1}: Invalid number of columns`);
          continue;
        }
        
        const [userId, userName, department] = values;
        
        if (!userId || !userName || !department) {
          errors.push(`Row ${i + 1}: All fields are required`);
          continue;
        }
        
        users.push({ userId, userName, department });
      }
      
      if (users.length === 0) {
        throw new Error('No valid users found in CSV file');
      }
      
      // Send to server
      const response = await axios.post(`${API_BASE_URL}/users/bulk`, { users });
      
      setUploadResults({
        success: true,
        message: `Successfully uploaded ${users.length} users`,
        details: response.data
      });
      
      // Refresh users list
      fetchUsers();
      setCurrentPage(1); // Reset to first page after bulk upload
      
    } catch (error) {
      // Check if it's a duplicate ID error
      if (error.response?.data?.duplicateIds) {
        setDuplicateIds(error.response.data.duplicateIds);
        setShowDuplicateModal(true);
      } else {
        setUploadResults({
          success: false,
          message: error.response?.data?.error || error.message || 'Upload failed'
        });
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleDuplicateModalClose = () => {
    setShowDuplicateModal(false);
    setDuplicateIds([]);
  };

  // Pagination functions
  const filteredUsers = users.filter(user => {
    if (!searchTerm) return true;
    return (
      user.user_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.user_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.department.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentUsers = filteredUsers.slice(startIndex, endIndex);

  const goToPage = (page) => {
    setCurrentPage(page);
  };

  const goToFirstPage = () => {
    setCurrentPage(1);
  };

  const goToLastPage = () => {
    setCurrentPage(totalPages);
  };

  const goToPreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  // Reset to first page when search changes
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  if (loading) {
    return (
      <div className="user-management">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="user-management">
      {/* Header */}
      <div className="header">
        <div className="header-left">
          <FaBars className="menu-icon" />
        </div>
        <div className="logo">
          <NccLogo />
        </div>
        <div className="header-right">
          <div className="user-avatar">
            <FaUser />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        <div className="content-header">
          <h1 className="page-title">USER <span>MANAGEMENT</span></h1>
          <div className="search-container">
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="search-input"
            />
            <button className="search-button">
              <FaSearch />
            </button>
          </div>
          <div className="action-buttons">
            <button className="btn btn-primary" onClick={handleAddUser}>
              <FaPlus /> ADD
            </button>
            <button className="btn btn-secondary" onClick={handleBulkUpload} disabled={isUploading}>
              <FaUpload /> {isUploading ? 'UPLOADING...' : 'BULK UPLOAD'}
            </button>
            <button className="btn btn-secondary" onClick={exportToCSV}>
              <FaDownload /> EXPORT
            </button>
          </div>
        </div>

        <div className="main-content-flex">
          {/* Filter Section */}
          <div className="filter-section">
            <div className="filter-item">
              <label>FILTER BY DEPARTMENT:</label>
              <div className="select-wrapper">
                <select 
                  value={selectedDepartment} 
                  onChange={(e) => filterByDepartment(e.target.value)}
                  className="department-select"
                >
                  <option value="">Select Department:</option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.department_name}>
                      {dept.department_name}
                    </option>
                  ))}
                </select>
                <button className="filter-button">
                  <FaChevronUp />
                </button>
              </div>
            </div>
          </div>

          <div className="table-section">
            {/* Error Message */}
            {error && (
              <div className="error-message">
                {error}
              </div>
            )}

            {/* Upload Results */}
            {uploadResults && (
              <div className={`upload-message ${uploadResults.success ? 'success' : 'error'}`}>
                {uploadResults.message}
                {uploadResults.success && (
                  <button 
                    className="close-btn" 
                    onClick={() => setUploadResults(null)}
                    style={{ marginLeft: '10px', background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}
                  >
                    ×
                  </button>
                )}
              </div>
            )}

            {/* Data Table */}
            <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>USER ID</th>
                <th>USER NAME</th>
                <th>DEPARTMENT</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {currentUsers.length === 0 ? (
                <tr>
                  <td colSpan="4" className="no-data">No users found</td>
                </tr>
              ) : (
                currentUsers.map((user) => (
                  <tr key={user.id}>
                    <td>{user.user_id}</td>
                    <td>{user.user_name}</td>
                    <td>{user.department}</td>
                    <td>
                      <div className="action-icons">
                        <button 
                          className="icon-btn edit-btn"
                          onClick={() => handleEditUser(user)}
                          title="Edit User"
                        >
                          <FaEdit />
                        </button>
                        <button 
                          className="icon-btn delete-btn"
                          onClick={() => handleDeleteClick(user)}
                          title="Delete User"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="pagination">
          <div className="pagination-controls">
            <button 
              className="pagination-btn first-page" 
              onClick={goToFirstPage}
              disabled={currentPage === 1}
            >
              <FaAngleDoubleLeft />
            </button>
            <button 
              className="pagination-btn" 
              onClick={goToPreviousPage}
              disabled={currentPage === 1}
            >
              ‹
            </button>
            
            {/* Dynamic page numbers */}
            {Array.from({ length: Math.min(5, totalPages) }, (_, index) => {
              let pageNum;
              if (totalPages <= 5) {
                pageNum = index + 1;
              } else if (currentPage <= 3) {
                pageNum = index + 1;
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + index;
              } else {
                pageNum = currentPage - 2 + index;
              }
              
              return (
                <button
                  key={pageNum}
                  className={`pagination-btn ${currentPage === pageNum ? 'active' : ''}`}
                  onClick={() => goToPage(pageNum)}
                >
                  {pageNum}
                </button>
              );
            })}
            
            {totalPages > 5 && currentPage < totalPages - 2 && (
              <>
                <button className="pagination-btn disabled">...</button>
                <button 
                  className="pagination-btn" 
                  onClick={() => goToPage(totalPages)}
                >
                  {totalPages}
                </button>
              </>
            )}
            
            <button 
              className="pagination-btn" 
              onClick={goToNextPage}
              disabled={currentPage === totalPages}
            >
              ›
            </button>
            <button 
              className="pagination-btn last-page" 
              onClick={goToLastPage}
              disabled={currentPage === totalPages}
            >
              <FaAngleDoubleRight />
            </button>
          </div>
          <div className="pagination-info">
            <span>Showing {startIndex + 1}-{Math.min(endIndex, filteredUsers.length)} of {filteredUsers.length} users</span>
          </div>
          <div className="pagination-download">
            <button className="btn btn-download" onClick={downloadTemplate}>
              <FaDownload /> DOWNLOAD TEMPLATE
            </button>
          </div>
        </div>
          </div>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <UserModal
          user={editingUser}
          departments={departments}
          onClose={handleModalClose}
          onSave={handleUserSave}
          apiBaseUrl={API_BASE_URL}
        />
      )}

      {/* Success Alert */}
      {successAlert.show && (
        <SuccessAlert
          type={successAlert.type}
          message={successAlert.message}
          userId={successAlert.userId}
          onClose={() => setSuccessAlert({ ...successAlert, show: false })}
        />
      )}

      {/* Delete Confirmation */}
      {showDeleteConfirmation && (
        <DeleteConfirmation
          onCancel={handleDeleteCancel}
          onConfirm={handleDeleteConfirm}
        />
      )}

      {/* Duplicate ID Modal */}
      {showDuplicateModal && (
        <DuplicateIdModal
          duplicateIds={duplicateIds}
          onClose={handleDuplicateModalClose}
        />
      )}
    </div>
  );
};

export default UserManagement;
