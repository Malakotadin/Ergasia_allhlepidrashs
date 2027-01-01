import { useState } from 'react';
import { useRoles, roles, mainRole } from '../hooks/useRoles';
import './ControlSwitch.css';

//χρήση: <ControlSwitch sub="A" />, "B" ή "C"
export default function ControlSwitch({ sub }) {
    const { role, owner, canControl, canTransfer, transfer } = useRoles();
    // θυμάται ποιος ζήτησε την αλλαγή, ώστε να ακυρώνεται αν αλλάξει ο ρόλος
    const [askedBy, setAskedBy] = useState(null);

    const to = owner[sub] === 'coordinator' ? mainRole[sub] : 'coordinator';
    // ο υπεύθυνος δεν μπορεί να πάρει πίσω τον έλεγχο μόνος του
    const allowed = canTransfer(sub, to);

    let action = 'Δώσε τον έλεγχο στον συντονιστή';
    if (role === 'coordinator') {
        action = to === 'coordinator' ? 'Ανάληψη ελέγχου' : `Επιστροφή ελέγχου: ${roles[to]}`;
    }

    const confirm = () => {
        transfer(sub, to);
        setAskedBy(null);
    };

    return (
        <section className="control-switch" aria-label="Έλεγχος υποσυστήματος">
            <p role="status">
                {canControl(sub)
                    ? 'Έχετε τον έλεγχο.'
                    : `Μόνο προβολή. Έλεγχος: ${roles[owner[sub]]}.`}
            </p>

            {allowed && askedBy !== role && (
                <button type="button" onClick={() => setAskedBy(role)}>{action}</button>
            )}

            {allowed && askedBy === role && (
                <>
                    <p>
                        Ο έλεγχος θα περάσει στον ρόλο «{roles[to]}».
                        Οι προγραμματισμένες εντολές παραμένουν.
                    </p>
                    <button type="button" onClick={() => setAskedBy(null)}>Ακύρωση</button>
                    <button type="button" onClick={confirm}>Επιβεβαίωση</button>
                </>
            )}
        </section>
    );
}