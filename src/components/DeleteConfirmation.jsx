import './DeleteConfirmation.css';

const DeleteConfirmation = ({ onCancel, onConfirm }) => {
  return (
    <div className="delete-modal-overlay">
      <div className="delete-modal">
        <div className="delete-modal-header">
          <h2>DELETE USER?</h2>
        </div>
        <div className="delete-modal-body">
          <p>Are you sure you want to delete this User?</p>
        </div>
        <div className="delete-modal-footer">
          <button className="btn btn-secondary" onClick={onCancel}>
            CANCEL
          </button>
          <button className="btn btn-primary" onClick={onConfirm}>
            CONFIRM
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmation;
