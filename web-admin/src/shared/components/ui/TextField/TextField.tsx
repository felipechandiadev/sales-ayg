'use client';

import React from 'react';
import { TextField as KaiTextField } from '@felipechandiadev/ui';

type KaiTextFieldProps = React.ComponentProps<typeof KaiTextField>;

/**
 * Adaptador de sales sobre el TextField de @felipechandiadev/ui.
 * Conserva `startIcon`/`endIcon` (nombres de Material Symbols), que usan 12 formularios.
 * Kai recibe esos iconos como `startAdornment`/`endAdornment`.
 */
export interface TextFieldProps
  extends Omit<KaiTextFieldProps, 'startSymbol' | 'endSymbol' | 'startAdornment' | 'endAdornment'> {
  startIcon?: string;
  endIcon?: string;
  startAdornment?: React.ReactNode;
  endAdornment?: React.ReactNode;
}

function MaterialIcon({ name }: { name: string }) {
  return (
    <span
      className="material-symbols-outlined"
      style={{ fontSize: 20, width: 20, height: 20, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
    >
      {name}
    </span>
  );
}

export const TextField: React.FC<TextFieldProps> = ({
  startIcon,
  endIcon,
  startAdornment,
  endAdornment,
  ...rest
}) => (
  <KaiTextField
    {...rest}
    startAdornment={startIcon ? <MaterialIcon name={startIcon} /> : startAdornment}
    endAdornment={endIcon ? <MaterialIcon name={endIcon} /> : endAdornment}
  />
);

export default TextField;
