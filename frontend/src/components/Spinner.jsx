export default function Spinner({ full = false }) {
  return (
    <div className={full ? 'spinner-wrap full' : 'spinner-wrap'}>
      <div className="spinner" role="status" aria-label="Loading" />
    </div>
  );
}
