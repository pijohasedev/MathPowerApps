export function StackedFrac({ num, den, prefix = '', suffix = '' }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center' }}>
      {prefix && <span>{prefix}</span>}
      <span
        className="math-frac"
        style={{
          display: 'inline-flex',
          flexDirection: 'column',
          alignItems: 'center',
          verticalAlign: 'middle',
          lineHeight: 1.05,
          margin: '0 0.14em',
        }}
      >
        <span
          className="math-frac-num"
          style={{
            display: 'block',
            width: '100%',
            textAlign: 'center',
            padding: '0 0.28em 0.12em',
            borderBottom: '2px solid currentColor',
            fontSize: '0.78em',
          }}
        >
          {num}
        </span>
        <span
          className="math-frac-den"
          style={{
            display: 'block',
            width: '100%',
            textAlign: 'center',
            padding: '0.12em 0.28em 0',
            fontSize: '0.78em',
          }}
        >
          {den}
        </span>
      </span>
      {suffix && <span>{suffix}</span>}
    </span>
  );
}

export function SignedFrac({ num, den, suffix = '' }) {
  if (den === 1) {
    return (
      <span>
        {num < 0 ? `−${Math.abs(num)}` : num}
        {suffix}
      </span>
    );
  }
  return (
    <StackedFrac
      prefix={num < 0 ? '−' : ''}
      num={Math.abs(num)}
      den={den}
      suffix={suffix}
    />
  );
}
