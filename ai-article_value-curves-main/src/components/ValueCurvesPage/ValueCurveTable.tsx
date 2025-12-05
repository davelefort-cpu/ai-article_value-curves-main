import React, { useRef, useEffect } from 'react';


export interface RatingEntry {
  attribute: string;
  self: string | number;
  comp1: string | number;
  comp2: string | number;
}

export interface ValueCurveTableProps {
  ratings: RatingEntry[];
  comp1Name: string;
  comp2Name: string;
  /** show <input> fields instead of plain numbers */
  editable?: boolean;
  /** callback fired when user edits a cell (idx = row index) */
  onChange?: (
    idx: number,
    field: 'self' | 'comp1' | 'comp2',
    value: string
  ) => void;
  addedAttributes?: string[];
  removedAttributes?: string[];
}


const ValueCurveTable: React.FC<ValueCurveTableProps> = ({
  ratings,
  comp1Name,
  comp2Name,
  editable = false,
  onChange,
  addedAttributes = [],
  removedAttributes = [],
}) => {
  /* ref + effect belong here, _inside_ the component */
  const firstInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (editable && firstInputRef.current) {
      firstInputRef.current.focus();
      firstInputRef.current.select();      // optional highlight
    }
  }, [editable]);

  if (!ratings || ratings.length === 0) return null;

  return (
    <div className="value-curve-table-wrapper">
      <table className="value-curve-table">
        <thead>
          <tr>
            <th>Attribute</th>
            <th>You</th>
            <th>{comp1Name}</th>
            <th>{comp2Name}</th>
          </tr>
        </thead>
        <tbody>
          {ratings.map((row, idx) => {
  const isAdded   = addedAttributes.includes(row.attribute);
  const isRemoved = removedAttributes.includes(row.attribute);
  return (
    <tr
      key={row.attribute}
      className={
        isAdded   ? 'row-added'
      : isRemoved ? 'row-removed'
      : ''}
    >
      <td className="attrNames">{row.attribute}</td>
      {(['self','comp1','comp2'] as const).map(field => {
        const value = String((row as any)[field]).trim();
        const isInvalid = value !== '' && !/^[1-5]$/.test(value);
        return (
          <td
            key={field}
            className={
              isAdded   ? 'cell-added'
            : isRemoved ? 'cell-removed'
            : ''}
          >
            {editable ? (
              <input
                ref={idx === 0 && field === 'self' ? firstInputRef : undefined}
                className={`rating-input${isInvalid ? ' invalid' : ''}`}
                type="number"
                min={1}
                max={5}
                value={value}
                onChange={e => onChange?.(idx, field, e.target.value)}
              />
            ) : (
              value
            )}
          </td>
        );
      })}
    </tr>
  );
})}

        </tbody>
      </table>
    </div>
  );
}; 

export default ValueCurveTable;
