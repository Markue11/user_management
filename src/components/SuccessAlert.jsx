import { FaTimes } from 'react-icons/fa';
import './SuccessAlert.css';

const SuccessAlert = ({ type, message, onClose, userId }) => {
  return (
    <div className="success-alert-overlay" onClick={onClose}>
      <div className="success-alert" onClick={(e) => e.stopPropagation()}>
        <div className="success-alert-header">
          <h2>{type === 'add' ? 'ADD SUCCESFUL' : type === 'edit' ? 'EDIT SUCCESFUL' : 'DELETION SUCCESFUL'}</h2>
        </div>
        <div className="success-alert-body">
          <p>{type === 'delete' && userId ? `${userId} Succesfully Deleted` : message}</p>
        </div>
        <div className="success-alert-footer">
          <button className="btn btn-primary" onClick={onClose}>
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};

export default SuccessAlert;
