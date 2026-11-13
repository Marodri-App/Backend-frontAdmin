import "./Modal.css";

export default function Modal({
  isOpen,
  title,
  onClose,
  children,
}) {
  if (!isOpen) return null;

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="modal-overlay"
      onMouseDown={handleOverlayClick}
    >
      <div className="modal-box">
        <h3>{title}</h3>
        {children}
      </div>
    </div>
  );
}