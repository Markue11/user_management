import './DuplicateIdModal.css';

const DuplicateIdModal = ({ duplicateIds, onClose }) => {
  return (
    <div className="modal-overlay">
      <div className="duplicate-modal">
        <div className="modal-header">
          <h3>Duplicate User IDs Found</h3>
        </div>
        <div className="modal-body">
          <p>One or more User IDs already exist in the database:</p>
          <div className="duplicate-ids-list">
            {duplicateIds.map((id, index) => (
              <span key={index} className="duplicate-id-badge">
                {id}
              </span>
            ))}
          </div>
          <p>Please remove or change these User IDs and try uploading again.</p>
        </div>
        <div className="modal-footer">
          <button className="btn btn-primary" onClick={onClose}>
            OK
          </button>
        </div>
      </div>
    </div>
  );
};

export default DuplicateIdModal;
