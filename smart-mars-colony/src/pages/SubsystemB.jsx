import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSubsystem, applyLoad } from '../hooks/useSubsystemB';
import { limits, deferrable, criticalKW } from '../models/SubsystemB';
import IrrigationPanel from '../components/IrrigationPanel';
import ControlSwitch from '../components/ControlSwitch';
import title from '../assets/ui/subsystem-B-button.png';
import home from '../assets/ui/home-green.png';
import back from '../assets/ui/back-green.png';
import drop from '../assets/ui/drop.png';
import bolt from '../assets/ui/thunderbolt-green.png';
import warning from '../assets/ui/warning-green.png';
import check from '../assets/ui/check-green.png';
import cross from '../assets/ui/x-green.png';
import {useRoles} from '../hooks/useRoles';
import './SubsystemB.css';

const Icon = ({ src, label, ...props }) => (
  <button className="icon" aria-label={label} title={label} {...props}>
    <img src={src} alt="" />
  </button>
);

function FixButton({ label, pending, disabled, onConfirm }) {
  const [ask, setAsk] = useState(false);
  if (pending) return <span> Επισκευή σε εξέλιξη…</span>;
  return (
    <>
      {' '}
      <button disabled={disabled} onClick={() => { if (ask) onConfirm(); setAsk(!ask); }}>
        {ask ? 'Επιβεβαίωση;' : label}
      </button>
      {ask && <button onClick={() => setAsk(false)}>Ακύρωση</button>}
    </>
  );
}

export default function SubsystemB() {
  const { state, values, actions, preview: previewLoads } = useSubsystem();

  const {canControl} = useRoles();
  const locked = !canControl('B');

  const [screen, setScreen] = useState('menu');

  const [controlHelp, setControlHelp] = useState(false);

  // Load selection and scheduling
  const [pick, setPick] = useState(null); // { key, on }
  const [delay, setDelay] = useState('5');

  // Irrigation form values and preview are managed by IrrigationPanel.

  // Validate load delay
  const wait = delay === '' ? NaN : Number(delay);
  const waitOk = Number.isInteger(wait) && wait >= 0;

  // Values as they would be after changing the selected load
  const after = pick
    ? previewLoads(applyLoad(state.loads, pick.key, pick.on))
    : null;

  // Format remaining autonomy
  const hours = (h) => (
    h === null ? 'χωρίς έλλειμμα' : `περίπου ${h.toFixed(1)} ώρες`
  );

  const loadName = (key) => (
    key === 'all' ? 'όλα τα αναβλητά φορτία' : deferrable[key].name
  );

  // Navigate between screens and reset pending previews
  const go = (name) => {
    setScreen(name);
    setPick(null);
    setDelay('5');
  };


  return (
    <main className="subB">

      <header>
        {screen === 'menu' || screen === 'help'
          ? (
            <Link to="/" aria-label="Αρχική">
              <img src={home} alt="" />
            </Link>
          )
          : (
            <Icon src={back} label="Πίσω" onClick={() => go('menu')} />
          )}
        <h2>
          <img className="title" src={title} alt="Υποσύστημα Β" />
        </h2>

        <button
          onClick={() => go(screen === 'help' ? 'menu' : 'help')}
          aria-label="Βοήθεια"
          aria-expanded={screen === 'help'}
        >
          ?
        </button>
      </header>

      {screen !== 'help' && <ControlSwitch sub="B" />}

      {screen === 'menu' && (
        <div className = "menu-center">
          <h3 className="menu-title">ΚΕΝΤΡΟ ΕΛΕΓΧΟΥ</h3>
          <div className="row menu-options"></div>
        <div className="row menu-options">

          <div className="menu-item">
            <Icon
              src={drop}
              label="Νερό"
              onClick={() => go('water')}
            />
            <p>ΝΕΡΟ</p>
          </div>

          <div className="menu-item">
            <Icon
              src={bolt}
              label="Ενέργεια"
              onClick={() => go('energy')}
            />
            <p>ΕΝΕΡΓΕΙΑ</p>
          </div>

          <div className="menu-item">
            <Icon
              src={warning}
              label="Προσομοίωση"
              onClick={() => go('sim')}
            />
            <p>ΠΡΟΣΟΜΟΙΩΣΗ</p>
          </div>

        </div>
      </div>  
      )}
      {screen === 'water' && (
         <>
          <h3>ΑΡΔΕΥΣΗ</h3>

          <IrrigationPanel />
          <div className="water-soil-container">

          <section className="water-section">
            <h3>ΝΕΡΟ</h3>

            <p>
              Θερμοκήπιο: {values.ghTemp} °C,
              υγρασία αέρα {values.ghHum}%
            </p>

            <p>
              Δεξαμενή: {Math.round(state.tankL)} L
              (Reserve {limits.tankReserveL} L)
            </p>

            <p>
              Ροές (L/h):
              εισροή {values.flows.inflow},
              ανακύκλωση {values.flows.recycled},
              κατανάλωση {values.flows.consumption},
              διαρροή {values.flows.leak}
            </p>

            <p>
              Χρόνος μέχρι το reserve:
              {' '}{hours(values.waterH)}
            </p>
          </section>

          <section className="soil-section">
            <h3>ΥΓΡΑΣΙΑ ΕΔΑΦΟΥΣ</h3>

            <p>Ζώνη Α: {state.zones.A.toFixed(0)}%</p>

            <p>Ζώνη Β: {state.zones.B.toFixed(0)}%</p>

            {state.zones.C !== undefined && (
              <p>Ζώνη Γ: {state.zones.C.toFixed(0)}%</p>
            )}
          </section>

        </div>
        </>
      )}
      {screen === 'energy' && (
        <>
          <h3>ΕΝΕΡΓΕΙΑ</h3>

          <p>
            Ακτινοβολία: {state.sensorLost
              ? 'μη διαθέσιμη'
              : `${values.G} W/m²`}
          </p>

          <p>
            Σκόνη στα πάνελ: {state.dust.toFixed(0)}%
          </p>

          <p>
            Παραγωγή από πάνελ: {state.sensorLost
              ? 'άγνωστη'
              : `${values.pvKW.toFixed(1)} kW`}
          </p>

    
          <p>
            Κατανάλωση: {values.loadKW.toFixed(1)} kW
            (θέρμανση {values.heatingKW.toFixed(1)} kW,
            κρίσιμα φορτία {criticalKW} kW)
          </p>

      
          <p>
            Ισοζύγιο ενέργειας:
            {' '}{values.forecastNetKW.toFixed(1)} kW
          </p>


          <p>
            Μπαταρία: {state.batteryKWh.toFixed(1)} kWh
          </p>

          <h3>ΑΥΤΟΝΟΜΙΑ</h3>

          <p role="status">
            {state.batteryKWh === 0 && values.forecastNetKW < 0
              ? 'Η μπαταρία εξαντλήθηκε.'
              : values.autonomyH === null
                ? 'Δεν υπάρχει έλλειμμα.'
                : `Έλλειμμα. Αυτονομία για περίπου ${values.autonomyH.toFixed(1)} ώρες.`}
          </p>

          <h3>ΑΝΑΒΛΗΤΑ ΦΟΡΤΙΑ</h3>

          <div className="row">
            {Object.entries(deferrable).map(([key, d]) => (
              <button
                key={key}
                className={state.loads[key] ? 'tile' : 'tile off'}
                disabled={!!state.loadJob || locked}
                onClick={() => {
                  setPick({
                    key,
                    on: !state.loads[key]
                  });
                }}
              >
                {d.name}
                <br />
                {state.loads[key] ? `${d.kW} kW` : 'σε παύση'}
              </button>
            ))}
            <button className="tile" disabled={!!state.loadJob || locked}
              onClick={() => setPick({ key: 'all', on: false })}>
              Παύση όλων
            </button>
          </div>
          {state.message && <p role="status">{state.message}</p>}

          {pick && after && (
            <>
              <h3>ΠΡΟΕΠΙΣΚΟΠΗΣΗ ΦΟΡΤΙΟΥ</h3>

              <p>
                {pick.on ? 'Επαναφορά' : 'Παύση'}:
                {' '}{loadName(pick.key)}
              </p>


              <p>
                Κατανάλωση:
                {' '}{values.loadKW.toFixed(1)}
                {' → '}
                {after.loadKW.toFixed(1)} kW.
              </p>

              <p>
                Αυτονομία:
                {' '}{hours(values.autonomyH)}
                {' → '}
                {hours(after.autonomyH)}.
              </p>


              <p>
                Ισοζύγιο νερού:
                {' '}{values.waterNet}
                {' → '}
                {after.waterNet} L/h.
              </p>

              <label>
                ΕΝΑΡΞΗ ΣΕ (ΛΕΠΤΑ)
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={delay}
                  onChange={(e) => setDelay(e.target.value)}
                />
              </label>
              {!waitOk && (
                <p role="alert">
                  Η καθυστέρηση πρέπει να είναι μη αρνητικός ακέραιος.
                </p>
              )}
              {!waitOk && <button onClick={() => setDelay('5')}>Διόρθωση</button>}
              <div className="row">
                <Icon
                  src={cross}
                  label="Ακύρωση"
                  onClick={() => setPick(null)}
                />

                <Icon
                  src={check}
                  label="Επιβεβαίωση"
                  disabled={!waitOk || !!state.loadJob || locked}
                  onClick={() => {
                    actions.scheduleLoad(pick.key, pick.on, wait);
                    setPick(null);
                  }}
                />
              </div>
            </>
          )}

          {state.loadJob && (
            <p>
              Εκκρεμεί:
              {state.loadJob.on ? ' επαναφορά' : ' παύση'},
              {' '}{loadName(state.loadJob.key)},
              στο λεπτό {state.loadJob.at}{' '}

              <button disabled={locked} onClick={() => actions.cancel('loadJob')}>
                Ακύρωση εντολής
              </button>
            </p>
          )}
        </>
      )}

      {screen === 'sim' && (
        <>
          <h3>ΠΡΟΣΟΜΟΙΩΣΗ ΒΛΑΒΩΝ</h3>

          <p>
            Ενεργοποιήστε ή απενεργοποιήστε ένα σενάριο.
          </p>

          <div className="row">
            {[
              ['storm', 'Καταιγίδα'],
              ['leak', 'Διαρροή'],
              ['sensorLost', 'Αισθητήρας']
            ].map(([key, name]) => (
              <button
                key={key}
                className={state[key] ? 'tile danger' : 'tile'}
                aria-pressed={state[key]}
                onClick={() => actions.toggle(key)}
              >
                {name}
                <br />
                {state[key] ? '(ΕΝΕΡΓΗ ΒΛΑΒΗ)' : '(ΑΝΕΝΕΡΓΗ ΒΛΑΒΗ)'}
              </button>
            ))}
          </div>
        </>
      )}

      {screen === 'help' && (
        <>
          <h3>ΒΟΗΘΕΙΑ</h3>

          <div>
            <p
              className="subB-help-toggle"
              onClick={() => setControlHelp(!controlHelp)}
              aria-expanded={controlHelp}
              role="button"
              tabIndex={0}
            >
              Καθορισμός του ποιος έχει τη δυνατότητα εκτέλεσης εντολών στο υποσύστημα.
              <span>{controlHelp ? ' ⮝' : ' ⮟'}</span>
            </p>

            {controlHelp && (
              <>
                <p>
                  Όταν έχετε τον έλεγχο, εμφανίζεται η επιλογή «Δώσε τον έλεγχο στον συντονιστή», ώστε να μεταβιβάσετε τον έλεγχο.
                </p>

                <p>
                  Όταν δεν έχετε τον έλεγχο, εμφανίζεται η ένδειξη «Μόνο προβολή» και αναφέρεται ποιος έχει τον έλεγχο.
                </p>

                <p>
                  Ο συντονιστής μπορεί να επιλέξει «Ανάληψη ελέγχου» για να αναλάβει τον έλεγχο του υποσυστήματος.
                </p>

                <p>
                  Όταν ο συντονιστής έχει ήδη τον έλεγχο, μπορεί να επιλέξει «Επιστροφή ελέγχου» για να τον επιστρέψει στον υπεύθυνο πόρων.
                </p>
              </>
            )}
          </div>
                    <p>
            Σταγόνα: διαχείριση νερού και άρδευση.
          </p>

          <p>
            Κεραυνός: διαχείριση ενέργειας και φορτίων.
          </p>

          <p>
            Θαυμαστικό: προσομοίωση βλαβών.
          </p>

          <p>
            Κάθε αλλαγή απαιτεί προεπισκόπηση και επιβεβαίωση.
            Οι εκκρεμείς εντολές μπορούν να ακυρωθούν.
          </p>

          <p>
            1 δευτερόλεπτο = 1 λεπτό προσομοίωσης.
          </p>
        </>
      )}
      {screen !== 'help' && (
      <div className="warnings">
        {state.storm && (
          <p role="alert">
            Καταιγίδα σκόνης:
            {state.sensorLost
              ? ' η ακτινοβολία και η παραγωγή είναι άγνωστες.'
              : ` ακτινοβολία ${values.G} W/m², παραγωγή ${values.pvKW.toFixed(1)} kW.`}
            {' '}Θέρμανση: {values.heatingKW.toFixed(1)} kW.
            Εξετάστε την παύση αναβλητών φορτίων.
            {' '}
            {Object.values(state.loads).some(Boolean) ? (
                <>
                  {' '}Με παύση: {hours(previewLoads(applyLoad(state.loads, 'all', false)).autonomyH)}.
                  <br/>
                  <FixButton label="Παύση αναβλητών"
                    disabled={locked || !!state.loadJob}
                    onConfirm={() => actions.scheduleLoad('all', false, 0)} />
                </>

              ) : <><br />Τα αναβλητά φορτία είναι σε παύση.</>}
          </p>
        )}
        {state.tankL === 0 ? (
          <p role="alert">
            Critical: Η δεξαμενή άδειασε. Δεν υπάρχει νερό.
            Ελέγξτε την ανακύκλωση και τυχόν διαρροή.
            <FixButton label="Ανεφοδιασμός νερού" disabled={locked}
                onConfirm={actions.refillTank} />
          </p>
        ) : state.tankL <= limits.tankReserveL && (
          <p role="alert">
            Προσοχή: Το νερό έφτασε στο απόθεμα ασφαλείας
            ({Math.round(state.tankL)} L). Η άρδευση δεν είναι διαθέσιμη.
            <FixButton label="Ανεφοδιασμός νερού" disabled={locked}
                onConfirm={actions.refillTank} />
          </p>
        )}
        {state.sensorLost && (
          <p role="alert">
            Απώλεια του αισθητήρα.
            Η πρόβλεψη υποθέτει μηδενική παραγωγή.
            <FixButton label="Επανασύνδεση" pending={state.repairs.sensorLost}
            disabled={locked} onConfirm={() => actions.fix('sensorLost')} />
          </p>
        )}

        {state.leak && (
          <p role="alert">
            Διαρροή νερού: {values.flows.leak} L/h.
            <br/>
            <FixButton label="Επισκευή διαρροής" pending={state.repairs.leak}
            disabled={locked} onConfirm={() => actions.fix('leak')} />
          </p>
        )}

        {state.batteryKWh === 0 && values.forecastNetKW < 0 && (
          <p role="alert">
            Critical: Η μπαταρία εξαντλήθηκε. Η παραγωγή δεν καλύπτει
            την κατανάλωση.
            <FixButton label="Εφεδρική φόρτιση" disabled={locked}
              onConfirm={actions.chargeBattery} />
          </p>
        )}
        
      </div>
      )}
    </main>
  );
  
}