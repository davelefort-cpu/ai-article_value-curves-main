/* 👇 Put this *above* your ChatBot component, or in its own file -------------- */
interface AttributeRankingTableProps {
  attributes: string[];
  ranks: number[];
  onChange: (index: number, value: number) => void;
}

const AttributeRankingTable: React.FC<AttributeRankingTableProps> = ({
  attributes,
  ranks,
  onChange,
}) => {
  // helper: build a map → duplicates quick‑lookup
  const dupes = ranks.reduce<Record<number, number[]>>((acc, n, i) => {
    if (!n) return acc;
    acc[n] ? acc[n].push(i) : (acc[n] = [i]);
    return acc;
  }, {});

  return (
    <table className="attr-rank-table">
      <tbody>
        {attributes.map((attr, i) => {
          const val = ranks[i] ?? "";
          // out‑of‑range OR duplicated?
          const isError =
            !(val >= 1 && val <= 7) || (val && dupes[val]?.length > 1);

          return (
            <tr key={i}>
              {/* number input — left column */}
              <td className="rank-input-cell">
                <input
                  type="number"
                  min={1}
                  max={7}
                  value={val}
                  className={`rank-input ${isError ? "invalid" : ""}`}
                  onChange={(e) =>
                    onChange(i, Number(e.target.value) || undefined)
                  }
                />
              </td>

              {/* attribute label — right column */}
              <td className="attr-label">{attr}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};
/* --------------------------------------------------------------------------- */
