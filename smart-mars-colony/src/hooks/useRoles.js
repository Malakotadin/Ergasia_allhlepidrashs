import {
    createContext,
    createElement,
    useContext,
    useState,
} from 'react';

export const roles = {
    life: 'Υπεύθυνος υποστήριξη ζωής',
    resources: 'Υπεύθυνος πόρων',
    missions: 'Υπεύθυνος αποστολών',
    coordinator: 'Συντονιστής αποικίας',
};
const mainRole = { A: 'life', B: 'resources', C: 'missions' };
const Context = createContext(null);
export function RoleProvider({ children }) {
    const [role, setRole] = useState('resources');
    const [owner, setOwner] = useState({
        A: 'life',
        B: 'resources',
        C: 'missions'
    });
    const canControl = (sub) =>
        role === 'coordinator' || role === mainRole[sub] || owner[sub] === role;
    const transfer = (sub, to) => {
        if (canControl(sub) || role === 'coordinator') {
            setOwner((o) => ({...o, [sub]: to }));
        }
    };

    const value = { role, setRole, owner, canControl, transfer };
    return createElement(Context.Provider, { value }, children);
}

export const useRoles = () => useContext(Context);