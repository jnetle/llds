import { Chip } from './Chip';

export type RadioPillsProps = {
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  hasError?: boolean;
};

export function RadioPills({ options, value, onChange, hasError }: RadioPillsProps) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
      {options.map(opt => (
        <Chip key={opt} label={opt} active={value === opt} onClick={() => onChange(opt)} hasError={hasError} />
      ))}
    </div>
  );
}
