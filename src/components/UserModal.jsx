import { useState, useEffect } from 'react';
import { FaTimes } from 'react-icons/fa';
import axios from 'axios';
import './UserModal.css';

const UserModal = ({ user, departments, onClose, onSave, apiBaseUrl }) => {
  const [formData, setFormData] = useState({
    user_id: '',
    user_name: '',
    department: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setFormData({
        user_id: user.user_id || '',
        user_name: user.user_name || '',
        department: user.department || ''
      });
    } else {
      // Generate next user ID for new users
      generateNextUserId();
    }
  }, [user]);

  const generateNextUserId = async () => {
    try {
      const response = await axios.get(`${apiBaseUrl}/users`);
      const users = response.data;
      
      if (users.length === 0) {
        setFormData(prev => ({ ...prev, user_id: 'U-001' }));
        return;
      }
      
      // Find the highest user ID number
      const userNumbers = users
        .map(u => {
          const match = u.user_id.match(/U-(\d+)/);
          return match ? parseInt(match[1]) : 0;
        })
        .filter(num => !isNaN(num));
      
      const maxNumber = Math.max(...userNumbers);
      const nextNumber = maxNumber + 1;
      const nextUserId = `U-${nextNumber.toString().padStart(3, '0')}`;
      
      setFormData(prev => ({ ...prev, user_id: nextUserId }));
    } catch (err) {
      console.error('Error generating user ID:', err);
      setFormData(prev => ({ ...prev, user_id: 'U-001' }));
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.user_id.trim() || !formData.user_name.trim() || !formData.department.trim()) {
      setError('All fields are required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      if (user) {
        // Update existing user
        await axios.put(`${apiBaseUrl}/users/${user.id}`, formData);
        onSave(true); // true indicates edit operation
      } else {
        // Create new user
        await axios.post(`${apiBaseUrl}/users`, formData);
        onSave(false); // false indicates add operation
      }
    } catch (err) {
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError('An error occurred while saving the user');
      }
      console.error('Error saving user:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{user ? 'EDIT USER' : 'ADD USER'}</h2>
          <button className="close-btn" onClick={onClose}>
            <FaTimes />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="modal-body">
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}
          
          {/* User ID is hidden but still part of the form data */}
          <input
            type="hidden"
            id="user_id"
            name="user_id"
            value={formData.user_id}
          />
          
          <div className="form-group">
            <label htmlFor="user_name">User Name *</label>
            <input
              type="text"
              id="user_name"
              name="user_name"
              value={formData.user_name}
              onChange={handleInputChange}
              placeholder="Enter User Name"
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="department">Department *</label>
            <select
              id="department"
              name="department"
              value={formData.department}
              onChange={handleInputChange}
              required
            >
              <option value="">Select Department</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.department_name}>
                  {dept.department_name}
                </option>
              ))}
            </select>
          </div>
          
          <div className="modal-footer">
            <button 
              type="button" 
              className="btn btn-secondary" 
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? 'Saving...' : (user ? 'Update User' : 'Add User')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserModal;
