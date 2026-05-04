function Stepper({ total, current }) {
  return <div className="wf-stepper">{Array.from({ length: total }).map((_, i) => <div key={i} className="wf-stepper__dot" data-active={i === current} data-complete={i < current} />)}</div>;
}

export default Stepper;
