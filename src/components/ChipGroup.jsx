function ChipGroup({ value, set, items }) {
  return (
    <div className="chip-group">
      {items.map((item) => {
        const option = typeof item === 'string' ? { value: item, label: item } : item;
        return (
          <button type="button" key={option.value} data-on={value === option.value} onClick={() => set(option.value)}>
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export default ChipGroup;
