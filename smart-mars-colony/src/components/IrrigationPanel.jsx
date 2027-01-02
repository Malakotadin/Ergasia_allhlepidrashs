import { useState } from 'react';
import { useSubsystem } from '../hooks/useSubsystemB';
import { limits, irrigationError } from '../models/SubsystemB';
import check from '../assets/ui/check-green.png';
import cross from '../assets/ui/x-green.png';
import {useRoles} from '../hooks/useRoles';
import './IrrigationPanel.css';

const ZONES = { A: 'Α', B: 'Β', C: 'Γ' };

export default function IrrigationPanel() {
  const { state, values, actions } = useSubsystem();
  const [zone, setZone] = useState(null); // null: οθόνη επιλογής ζώνης
  const [time, setTime] = useState('00:05'); // ώρες:λεπτά από τώρα
  const [liters, setLiters] = useState('50');
  const [confirming, setConfirming] = useState(false);
  const {canControl} = useRoles();
  const locked = !canControl('B');
  const pending = state.irrigation && (
    <p>
      Εκκρεμεί: ζώνη {ZONES[state.irrigation.zone]},
      {' '}{state.irrigation.liters} L,
      στο λεπτό {state.irrigation.at}{' '}
      <button className="irr-cancel" disabled={locked} onClick={() => actions.cancel('irrigation')}>
        Ακύρωση άρδευσης
      </button>
    </p>
  );
  if (!zone) {
    return (
      <div className="irr">
        <h3>Επιλέξτε Ζώνη:</h3>
        <div className="irr-zones">
          {Object.entries(ZONES).map(([key, name]) => (
            <button key={key} className="irr-zone" onClick={() => setZone(key)}>ΖΩΝΗ<br />{name}</button>
          ))}
        </div>
        {state.waterMessage && <p role="status">{state.waterMessage}</p>}
        {pending}
      </div>
    );
  }

  const [h, m] = time.split(':').map(Number);
  const delay = time ? h * 60 + m : NaN;
  const amount = Number(liters);
  const error = state.irrigation
    ? 'Υπάρχει ήδη προγραμματισμένη άρδευση.'
    : irrigationError(amount, delay, state.tankL, values.waterNet);
  const tankAfter = Math.round(state.tankL + (values.waterNet * delay) / 60 - amount);
  const noWater = error === 'Δεν υπάρχει αρκετό νερό';
  const hideActions = state.irrigation || noWater;

  const edit = (set) => (e) => { set(e.target.value); setConfirming(false); };

  const back = () => { setConfirming(false); setZone(null); };

  const accept = () => {
    if (!confirming) return setConfirming(true);
    actions.irrigate(zone, amount, delay);
    back();
  };

  return (
    <div className="irr">
      <div className="irr-detail">
        <div className="irr-zone">ΖΩΝΗ<br />{ZONES[zone]}</div>
        <div className="irr-fields">
          <p>Υγρασία: {state.zones[zone].toFixed(0)}%</p>
          <p>Διαθέσιμο νερό: {Math.max(0, Math.round(state.tankL - limits.tankReserveL))} L</p>
          <label>Έναρξη σε (ωω:λλ)
            <input type="time" value={time} onChange={edit(setTime)} />
          </label>
          <label>Ποσότητα (L)
            <input type="number" min="1" max={limits.maxIrrigationL} value={liters} onChange={edit(setLiters)} />
          </label>
        </div>
      </div>
      {pending}
      {error && <p role="alert">{error}</p>}
      {noWater && (
        <button className="irr-cancel" disabled={locked} onClick={actions.refillTank}>
          Ανεφοδιασμός νερού
        </button>
      )}
      {!error && confirming && (
        <p role="status">{amount} L σε {delay} λεπτά. Δεξαμενή μετά: {tankAfter} L. Πατήστε ξανά ✓.</p>
      )}

      {!hideActions && (
        <div className="irr-actions">
          <button aria-label={confirming ? 'Πίσω' : 'Ακύρωση'} onClick={() => (confirming ? setConfirming(false) : setZone(null))}>
            <img src={cross} alt="" />
          </button>
          <button aria-label={confirming ? 'Επιβεβαίωση' : 'Προεπισκόπηση'} disabled={!!error || locked} onClick={accept}>
            <img src={check} alt="" />
          </button>
        </div>
      )}
      {hideActions && (
        <button className="irr-cancel" onClick={back}>Πίσω στις ζώνες</button>
      )}
    </div>
  );
}