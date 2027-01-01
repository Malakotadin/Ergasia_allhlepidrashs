import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSubsystem } from '../hooks/useSubsystemB';
import { useRoles, roles } from '../hooks/useRoles';
import { limits } from '../models/SubsystemB';
import buttonA from '../assets/ui/subsystem-A-button.png';
import buttonB from '../assets/ui/subsystem-B-button.png';
import buttonC from '../assets/ui/subsystem-C-button.png';
import './Home.css';

const SUBSYSTEMS = [
  { id: 'A', path: '/subsysA', name: 'Υποστήριξη ζωής', image: buttonA },
  { id: 'B', path: '/subsysB', name: 'Νερό και ενέργεια', image: buttonB },
  { id: 'C', path: '/subsysC', name: 'Κίνδυνοι και rover', image: buttonC },
];

export default function Home() {
  const { state, values } = useSubsystem();
  const { role, setRole, owner } = useRoles();
  const [help, setHelp] = useState(false);

  const alerts = [
    state.storm && 'Καταιγίδα σκόνης',
    state.leak && 'Διαρροή νερού',
    state.sensorLost && 'Απώλεια αισθητήρα',
    state.tankL <= limits.tankReserveL && 'Το νερό έφτασε στο απόθεμα ασφαλείας',
    state.batteryKWh === 0 && 'Η μπαταρία εξαντλήθηκε',
  ].filter(Boolean);

  return (
    <main className="home">
      <h1>Smart Mars Colony</h1>

      <button
        className="home-help"
        onClick={() => setHelp(!help)}
        aria-label="Βοήθεια"
        aria-expanded={help}
      >
        ?
      </button>

      {help && (
        <div>
          <h2>Βοήθεια</h2>
          <p>Διαλέξτε ρόλο και πατήστε ένα υποσύστημα.</p>
          <p>
            Ο αντίστοιχος ρόλος και ο συντονιστής μπορούν να εκτελέσουν εντολές. Οι υπόλοιποι έχουν την δυνατότητα προβολής των μετρήσεων.
          </p>
        </div>
      )}

      <label>
        Ενεργός ρόλος:{' '}
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          {Object.entries(roles).map(([key, name]) => (
            <option key={key} value={key}>{name}</option>
          ))}
        </select>
      </label>

      <p className="home-stats">
        <span>Μπαταρία: {state.batteryKWh.toFixed(0)} kWh</span>
        <span>Νερό: {Math.round(state.tankL)} L</span>
        <span>
          Αυτονομία:{' '}
          {values.autonomyH === null ? 'χωρίς έλλειμμα' : `${values.autonomyH.toFixed(1)} ώρες`}
        </span>
      </p>

      <div className={alerts.length ? 'home-alerts active' : 'home-alerts'} role="status">
        {alerts.length
          ? alerts.map((a) => <p key={a}>{a}</p>)
          : <p>Κανένας συναγερμός στο Υποσύστημα Β</p>}
      </div>

      <div className="home-grid">
        {SUBSYSTEMS.map(({ id, path, name, image }) => (
          <section key={id}>
            <Link to={path} className="home-button">
              <img src={image} alt="" />
              <span>{name}</span>
            </Link>

            <p>
              {id !== 'B'
                ? 'Υπό κατασκευή'
                : alerts.length ? 'Προσοχή' : 'Ολα λειτουργούν σωστά'}
            </p>

            <p>Πρόσβαση: {roles[owner[id]]} και Συντονιστής</p>
          </section>
        ))}
      </div>
    </main>
  );
}