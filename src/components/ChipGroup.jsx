function ChipGroup({ value, set, items }) {
  return (
    <div className="chip-group">
      {items.map((item) => <button type="button" key={item} data-on={value === item} onClick={() => set(item)}>{item}</button>)}
    </div>
  );
}

export default ChipGroup;
