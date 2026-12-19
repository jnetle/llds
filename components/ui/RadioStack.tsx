import { color, text } from '@/lib/tokens';

export type RadioStackProps = {
  name: string;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  hasError?: boolean;
};

export function RadioStack({ name, options, value, onChange, hasError }: RadioStackProps) {
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {options.map(opt => (
        <label key={opt} style={{ ...text.label, display: 'flex', alignItems: 'flex-start', gap: 14, cursor: 'pointer' }}>
          <input
            type="radio"
            name={name}
            value={opt}
            checked={value === opt}
            onChange={() => onChange(opt)}
            style={{ width: 18, height: 18, flexShrink: 0, marginTop: 3, accentColor: hasError ? color.error : color.ink }}
          />
          <span>{opt}</span>
        </label>
      ))}
    </div>
  );
}
