import { color, text } from '@/lib/tokens';

export type ChipProps = {
  label: string;
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  hasError?: boolean;
};

export function Chip({ label, active, onClick, disabled, hasError }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className="pill"
      style={{
        ...text.label,
        fontSize: 15,
        display: 'inline-flex',
        alignItems: 'center',
        padding: '10px 20px',
        borderRadius: 100,
        border: '1px solid ' + (active ? color.ink : hasError ? color.error : color.controlLine),
        background: active ? color.ink : 'transparent',
        color: active ? color.bg : hasError ? color.error : color.ink,
        opacity: disabled && !active ? 0.35 : 1,
        cursor: disabled && !active ? 'not-allowed' : 'pointer',
        transition: 'all 0.25s'
      }}>
      {label}
    </button>
  );
}
