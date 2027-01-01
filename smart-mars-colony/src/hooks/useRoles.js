import {
    createContext,
    createElement,
    useContext,
    useState,
} from 'react';

export const roles = {
    life: 'Υπεύθυνος υποστήριξης ζωής',
    resources: 'Υπεύθυνος πόρων',
    missions: 'Υπεύθυνος αποστολών',
    coordinator: 'Συντονιστής αποικίας',
};
export const mainRole = { A: 'life', B: 'resources', C: 'missions' };
const Context = createContext(null);
export function RoleProvider({ children }) {
    const [role, setRole] = useState('resources');
    const [owner, setOwner] = useState({
        A: 'life',
        B: 'resources',
        C: 'missions'
    });


    const canControl = (sub) => owner[sub] === role;

    const canTransfer = (sub, to) => {
        if (to !== 'coordinator' && to !== mainRole[sub]) return false;
        if (to === owner[sub]) return false;
        return role === "coordinator" || (role === mainRole[sub] && owner[sub] === role);
    }
    const transfer = (sub, to) => {
        if (canTransfer(sub, to)) {
            setOwner((o) => ({...o, [sub]: to }));
        }
    };

    const value = { role, setRole, owner, canControl, canTransfer, transfer };
    return createElement(Context.Provider, { value }, children);
}

export const useRoles = () => useContext(Context);