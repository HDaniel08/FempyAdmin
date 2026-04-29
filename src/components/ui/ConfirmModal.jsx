// src/components/ui/ConfirmModal.jsx

export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Megerősítés',
  cancelLabel = 'Mégse',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div className="modal-backdrop">
      <section className="modal-card confirm-card">
        <div className="modal-header">
          <div>
            <h2>{title}</h2>
            <p>{message}</p>
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onCancel}  disabled={loading}>
            {cancelLabel}
          </button>

          <button
            type="button"
            className={danger ? 'danger-button' : 'primary-button'}
            onClick={onConfirm}  disabled={loading}
          >
            {confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}