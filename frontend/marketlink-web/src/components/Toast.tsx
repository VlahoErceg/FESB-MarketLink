export function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  return <div className="toast" role="status">{message}<button aria-label="Zatvori obavijest" onClick={onClose}>×</button></div>
}
